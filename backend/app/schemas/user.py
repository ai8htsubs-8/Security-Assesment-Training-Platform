from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    employee_id: str
    username: str
    email: str
    full_name: str
    department: str
    role: str
    ip_address: Optional[str] = None
    mac_address: Optional[str] = None

class UserSelfUpdate(BaseModel):
    """Schema for users to update their own profile (self-service)"""
    full_name: Optional[str] = None
    department: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class User(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
