"""Resolve the one local learner and restrict training to that learner's sessions."""
from fastapi import Depends, HTTPException, Request
from app.database.database import get_db
from app.models.user import User
from app.models.training_session import TrainingSession

LEARNER = dict(employee_id="DEMO002", email="employee@example.test", role="employee")


def get_current_active_user(request: Request, db=Depends(get_db)):
    user = db.query(User).filter_by(**LEARNER, is_active=True).one_or_none()
    if user is None:
        raise HTTPException(403, "Local learner unavailable")
    session_id = request.path_params.get("session_id")
    if session_id is not None:
        session = db.get(TrainingSession, session_id)
        if not session or session.user_id != user.id:
            raise HTTPException(404, "Training session not found")
    return user
