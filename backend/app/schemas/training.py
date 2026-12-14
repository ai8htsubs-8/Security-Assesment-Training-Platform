from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime
class TrainingSessionBase(BaseModel):
    user_id: int
    course_id: int

class TrainingSessionCreate(TrainingSessionBase):
    user_id: Optional[int] = None

class TrainingSession(TrainingSessionBase):
    id: int
    started_at: datetime
    completed_at: Optional[datetime] = None
    is_completed: bool
    total_time_spent: float

    model_config = ConfigDict(from_attributes=True)

class SlideProgressBase(BaseModel):
    training_session_id: int
    slide_id: int
    time_spent: Optional[float] = 0.0
    quiz_passed: Optional[bool] = False
    quiz_attempts: Optional[int] = 0

class SlideProgressCreate(BaseModel):
    training_session_id: int
    slide_id: int
    time_spent: float

class SlideProgress(SlideProgressBase):
    id: int
    started_at: datetime
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class QuizAttemptBase(BaseModel):
    slide_progress_id: int
    quiz_id: int
    selected_answer: str  # 'a', 'b', 'c', or 'd'

class QuizAttemptCreate(QuizAttemptBase):
    pass

class QuizAttempt(QuizAttemptBase):
    id: int
    is_correct: bool
    attempted_at: datetime

    model_config = ConfigDict(from_attributes=True)

# Response schemas for API endpoints
class TrainingProgressResponse(BaseModel):
    training_session_id: int
    current_slide_id: int
    current_slide_number: int
    total_slides: int
    time_remaining: int  # seconds remaining on current slide timer
    can_proceed: bool  # Whether user can move to next slide
    quiz_passed: bool
