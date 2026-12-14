from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from datetime import datetime

class CourseBase(BaseModel):
    title: str
    description: Optional[str] = None
    duration_minutes: Optional[int] = 60
    is_active: Optional[bool] = True

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None

class Course(CourseBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class SlideBase(BaseModel):
    slide_number: int
    title: str
    content: str
    timer_duration: Optional[int] = 60  # Duration in seconds

class SlideCreate(SlideBase):
    course_id: int

class SlideUpdate(BaseModel):
    slide_number: Optional[int] = None
    title: Optional[str] = None
    content: Optional[str] = None
    timer_duration: Optional[int] = None

class Slide(SlideBase):
    id: int
    course_id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class QuizBase(BaseModel):
    question: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_answer: str  # Should be 'a', 'b', 'c', or 'd'
    explanation: Optional[str] = None

class QuizCreate(QuizBase):
    slide_id: int

class QuizUpdate(BaseModel):
    question: Optional[str] = None
    option_a: Optional[str] = None
    option_b: Optional[str] = None
    option_c: Optional[str] = None
    option_d: Optional[str] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None

class Quiz(QuizBase):
    id: int
    slide_id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class SlideWithQuizzes(Slide):
    quizzes: List[Quiz] = []  # Optional, defaults to empty list

class CourseWithSlides(Course):
    slides: List[SlideWithQuizzes] = []  # Use SlideWithQuizzes to include quizzes
