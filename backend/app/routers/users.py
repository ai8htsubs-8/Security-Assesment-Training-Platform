from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import User as UserModel
from app.core.deps import get_current_active_user
from app.schemas.user import User as UserSchema, UserSelfUpdate

router = APIRouter(
    prefix="/users",
    tags=["users"],
)


@router.get("/me", response_model=UserSchema)
def read_users_me(
    current_user: UserModel = Depends(get_current_active_user),
) -> UserSchema:
    return UserSchema.model_validate(current_user)


@router.put("/me", response_model=UserSchema)
def update_my_profile(
    user_update: UserSelfUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user),
) -> UserSchema:
    """Update current user's own profile (self-service). Only full_name and department are editable."""
    filtered_data = user_update.model_dump(exclude_none=True)
    if not filtered_data:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    # Apply updates
    for key, value in filtered_data.items():
        setattr(current_user, key, value)

    db.commit()
    db.refresh(current_user)

    return UserSchema.model_validate(current_user)
