from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.course import Course as CourseModel
from app.schemas.course import Course, CourseWithSlides

from app.core.deps import get_current_active_user
from app.models.user import User as UserModel

router = APIRouter(
    prefix="/courses",
    tags=["courses"],
)

@router.get("", response_model=List[Course])
@router.get("/", response_model=List[Course])
def read_courses(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user),
):
    """
    Return a paginated list of courses.
    """
    courses = (
        db.query(CourseModel)
        .order_by(CourseModel.id)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return courses


@router.get("/{course_id}", response_model=CourseWithSlides)
def read_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user),
):
    """
    Get a single course by ID with its slides.
    Returns 404 if course is not found.
    """
    # Use options(joinedload) to eagerly load the slides relationship
    from sqlalchemy.orm import joinedload

    db_course = (
        db.query(CourseModel)
        .options(joinedload(CourseModel.slides))
        .filter(CourseModel.id == course_id)
        .first()
    )

    if db_course is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Course with ID {course_id} not found"
        )

    return db_course
