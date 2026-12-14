from datetime import datetime

from sqlalchemy import Boolean, Column, Integer, String, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship

from app.database.database import Base


class TrainingSession(Base):
    __tablename__ = "training_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)

    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    is_completed = Column(Boolean, default=False)

    # Total time spent in minutes
    total_time_spent = Column(Float, default=0.0)

    # Relationships
    user = relationship(
        "User",
        back_populates="training_sessions",
    )

    course = relationship(
        "Course",
        back_populates="training_sessions",
    )

    slide_progress = relationship(
        "SlideProgress",
        back_populates="training_session",
        cascade="all, delete-orphan",
    )


class SlideProgress(Base):
    __tablename__ = "slide_progress"

    id = Column(Integer, primary_key=True, index=True)
    training_session_id = Column(Integer, ForeignKey("training_sessions.id"), nullable=False)
    slide_id = Column(Integer, ForeignKey("slides.id"), nullable=False)

    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    # Time spent on this slide in seconds
    time_spent = Column(Float, default=0.0)

    quiz_passed = Column(Boolean, default=False)
    quiz_attempts = Column(Integer, default=0)

    # Relationships
    training_session = relationship(
        "TrainingSession",
        back_populates="slide_progress",
    )

    slide = relationship("Slide")

    quiz_attempts_records = relationship(
        "QuizAttempt",
        back_populates="slide_progress",
        cascade="all, delete-orphan",
    )


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    slide_progress_id = Column(Integer, ForeignKey("slide_progress.id"), nullable=False)
    quiz_id = Column(Integer, ForeignKey("quizzes.id"), nullable=False)

    selected_answer = Column(String, nullable=False)  # 'a', 'b', 'c', or 'd'
    is_correct = Column(Boolean, default=False)
    attempted_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    slide_progress = relationship(
        "SlideProgress",
        back_populates="quiz_attempts_records",
    )

    quiz = relationship(
        "Quiz",
        back_populates="quiz_attempts",
    )
