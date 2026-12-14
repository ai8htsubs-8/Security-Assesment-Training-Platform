from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.course import Course, Quiz, Slide
from app.models.training_session import (
    TrainingSession as TrainingSessionModel,
    SlideProgress as SlideProgressModel,
    QuizAttempt as QuizAttemptModel
)
from app.schemas.training import (
    TrainingSessionCreate,
    TrainingSession,
    SlideProgressCreate,
    SlideProgress,
    QuizAttemptCreate,
    QuizAttempt,
    TrainingProgressResponse,
)

router = APIRouter(prefix="/training", tags=["training"])

@router.post("/sessions/", response_model=TrainingSession)
async def start_or_resume_training_session(
    session_data: TrainingSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Start a new training session or resume an existing one for the current user and course.
    """
    # Verify course exists
    db_course = db.query(Course).filter(Course.id == session_data.course_id).first()
    if not db_course:
        raise HTTPException(status_code=404, detail="Course not found")

    # Check if there's an existing active session for this user and course
    existing_session = (
        db.query(TrainingSessionModel)
        .filter(
            TrainingSessionModel.user_id == current_user.id,
            TrainingSessionModel.course_id == session_data.course_id,
            TrainingSessionModel.is_completed == False
        )
        .first()
    )

    if existing_session:
        return existing_session

    # Create a new training session
    new_session = TrainingSessionModel(
        user_id=current_user.id,
        course_id=session_data.course_id
    )

    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session

def check_and_update_session_completion(db: Session, session_id: int):
    """
    Check if a training session is complete and update its status.
    Completion requires all slides in the course to have a corresponding slide_progress record
    with quiz_passed=True (if quiz exists) or just viewed (if no quiz).
    """
    session = db.query(TrainingSessionModel).filter(TrainingSessionModel.id == session_id).first()
    if not session or session.is_completed:
        return

    # Get total slides in the course
    total_slides = db.query(Slide).filter(Slide.course_id == session.course_id).count()

    # Get count of completed slides for this session
    # A slide is considered 'completed' if it has a progress record AND quiz_passed is True
    completed_slides_count = db.query(SlideProgressModel).filter(
        SlideProgressModel.training_session_id == session_id,
        SlideProgressModel.quiz_passed == True
    ).count()

    # If all slides are completed
    if completed_slides_count >= total_slides and total_slides > 0:
        session.is_completed = True
        session.completed_at = datetime.utcnow()
        session.total_time_spent = sum([p.time_spent for p in session.slide_progress]) / 60.0 # Convert seconds to minutes
        db.commit()
        db.refresh(session)

@router.post("/sessions/{session_id}/progress", response_model=SlideProgress)
async def record_slide_progress(
    session_id: int,
    progress: SlideProgressCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Record progress for a slide in a training session"""
    # Verify training session exists
    db_session = db.query(TrainingSessionModel).filter(TrainingSessionModel.id == session_id).first()
    if db_session is None:
        raise HTTPException(status_code=404, detail="Training session not found")

    # Verify slide exists
    db_slide = db.query(Slide).filter(Slide.id == progress.slide_id).first()
    if db_slide is None:
        raise HTTPException(status_code=404, detail="Slide not found")

    if progress.training_session_id != session_id or db_slide.course_id != db_session.course_id:
        raise HTTPException(status_code=400, detail="Invalid slide or training session")

    # Validate that time_spent >= slide.timer_duration
    if progress.time_spent < db_slide.timer_duration:
        raise HTTPException(status_code=400, detail=f"Insufficient time spent. Minimum required: {db_slide.timer_duration} seconds")

    # Check if progress already exists for this slide in this session
    existing_progress = db.query(SlideProgressModel).filter(
        SlideProgressModel.training_session_id == session_id,
        SlideProgressModel.slide_id == progress.slide_id
    ).first()

    if existing_progress:
        # Update time spent if new time is greater
        if progress.time_spent > existing_progress.time_spent:
            existing_progress.time_spent = progress.time_spent
        # If slide has no quiz, mark as passed automatically
        quiz_count = db.query(Quiz).filter(Quiz.slide_id == db_slide.id).count()
        if quiz_count == 0 and not existing_progress.quiz_passed:
            existing_progress.quiz_passed = True
            existing_progress.completed_at = datetime.utcnow()
        db.commit()
        db.refresh(existing_progress)
        check_and_update_session_completion(db, session_id)
        return existing_progress

    # Create new slide progress record
    db_progress = SlideProgressModel(**progress.model_dump())

    # If slide has no quiz, automatically mark as passed
    quiz_count = db.query(Quiz).filter(Quiz.slide_id == db_slide.id).count()
    if quiz_count == 0:
        db_progress.quiz_passed = True
        db_progress.completed_at = datetime.utcnow()

    db.add(db_progress)
    db.commit()
    db.refresh(db_progress)

    # Check for course completion
    check_and_update_session_completion(db, session_id)

    return db_progress

@router.post("/sessions/{session_id}/quiz", response_model=QuizAttempt)
async def record_quiz_attempt(
    session_id: int,
    quiz_attempt: QuizAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Record a quiz attempt"""
    # Verify slide progress exists
    db_progress = db.query(SlideProgressModel).filter(
        SlideProgressModel.id == quiz_attempt.slide_progress_id,
        SlideProgressModel.training_session_id == session_id
    ).first()
    if db_progress is None:
        raise HTTPException(status_code=404, detail="Slide progress not found")

    # Verify quiz exists
    db_quiz = db.query(Quiz).filter(Quiz.id == quiz_attempt.quiz_id).first()
    if db_quiz is None or db_quiz.slide_id != db_progress.slide_id:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Create quiz attempt record
    db_quiz_attempt = QuizAttemptModel(**quiz_attempt.model_dump())

    # Check if answer is correct
    db_quiz_attempt.is_correct = quiz_attempt.selected_answer.lower() == db_quiz.correct_answer.lower()

    db.add(db_quiz_attempt)
    db.commit()
    db.refresh(db_quiz_attempt)

    # Update slide progress with quiz result
    if db_quiz_attempt.is_correct:
        db_progress.quiz_passed = True

    db_progress.quiz_attempts += 1
    db.commit()

    # Check for course completion
    check_and_update_session_completion(db, session_id)

    return db_quiz_attempt

@router.get("/sessions/{session_id}/progress", response_model=TrainingProgressResponse)
async def get_current_progress(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get current training progress for a session"""
    # Verify training session exists
    db_session = db.query(TrainingSessionModel).filter(TrainingSessionModel.id == session_id).first()
    if db_session is None:
        raise HTTPException(status_code=404, detail="Training session not found")

    # Get course information
    db_course = db.query(Course).filter(Course.id == db_session.course_id).first()
    if db_course is None:
        raise HTTPException(status_code=404, detail="Course not found")

    # Get total number of slides in course
    total_slides = db.query(Slide).filter(Slide.course_id == db_course.id).count()

    # Get all slides for the course
    slides = db.query(Slide).filter(Slide.course_id == db_course.id).order_by(Slide.slide_number).all()

    # Find the first slide that doesn't have progress or has incomplete progress
    current_slide = None
    current_slide_id = 0
    current_slide_number = 0

    for slide in slides:
        progress = db.query(SlideProgressModel).filter(
            SlideProgressModel.training_session_id == session_id,
            SlideProgressModel.slide_id == slide.id
        ).first()

        if not progress or not progress.quiz_passed:
            current_slide = slide
            current_slide_id = slide.id
            current_slide_number = slide.slide_number
            break

    # Check if user can proceed (timer completed and quiz passed)
    can_proceed = False
    quiz_passed = False
    time_remaining = 60  # Default timer duration

    if current_slide:
        # Check slide progress
        slide_progress = db.query(SlideProgressModel).filter(
            SlideProgressModel.training_session_id == session_id,
            SlideProgressModel.slide_id == current_slide_id
        ).first()

        if slide_progress:
            quiz_passed = slide_progress.quiz_passed
            time_remaining = max(0, current_slide.timer_duration - int(slide_progress.time_spent))

            # User can proceed if timer is complete and quiz is passed
            can_proceed = (time_remaining <= 0) and quiz_passed
        else:
            # No progress recorded yet, time remaining is full duration
            time_remaining = current_slide.timer_duration

    return TrainingProgressResponse(
        training_session_id=session_id,
        current_slide_id=current_slide_id,
        current_slide_number=current_slide_number,
        total_slides=total_slides,
        time_remaining=time_remaining,
        can_proceed=can_proceed,
        quiz_passed=quiz_passed
    )

@router.get("/my-courses")
async def get_my_courses_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get all courses with progress for the current user"""
    # Get all courses
    courses = db.query(Course).all()

    results = []
    for course in courses:
        # Get session for this course
        session = db.query(TrainingSessionModel).filter(
            TrainingSessionModel.user_id == current_user.id,
            TrainingSessionModel.course_id == course.id
        ).first()

        status = "not_started"
        progress = 0
        completed_slides = 0
        # Get total slides count directly
        total_slides = db.query(Slide).filter(Slide.course_id == course.id).count()

        if session:
            # Get completed slides count (quiz passed)
            completed_slides_count = db.query(SlideProgressModel).filter(
                SlideProgressModel.training_session_id == session.id,
                SlideProgressModel.quiz_passed == True
            ).count()

            # Fix #10: Integer-based completion logic
            if completed_slides_count >= total_slides and total_slides > 0:
                # All required units complete -> 100% and completed
                status = "completed"
                progress = 100
                completed_slides = total_slides

                # Ensure session is marked complete (idempotent)
                if not session.is_completed:
                    session.is_completed = True
                    if not session.completed_at:
                        session.completed_at = datetime.utcnow()
                    db.commit()
            elif session.is_completed:
                # Session marked complete -> always 100%
                status = "completed"
                progress = 100
                completed_slides = total_slides
            else:
                # In progress - never show 100 unless complete
                status = "in_progress"
                completed_slides = completed_slides_count

                if total_slides > 0:
                    # Calculate percentage, cap at 99 if not complete
                    calculated_progress = int((completed_slides_count / total_slides) * 100)
                    progress = min(calculated_progress, 99)
                else:
                    progress = 0

            # Count failed quiz attempts
            failed_attempts = db.query(QuizAttemptModel).join(SlideProgressModel).filter(
                SlideProgressModel.training_session_id == session.id,
                QuizAttemptModel.is_correct == False
            ).count()
        else:
            failed_attempts = 0

        results.append({
            "id": course.id,
            "title": course.title,
            "description": course.description,
            "durationMinutes": course.duration_minutes,
            "status": status,
            "progress": progress,
            "totalSlides": total_slides,
            "completedSlides": completed_slides,
            "failedAttempts": failed_attempts
        })

    return results
