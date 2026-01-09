from typing import Optional

from app.schema.user import UserPublic
from pydantic import BaseModel


class CourseBase(BaseModel):
    name: str
    description: Optional[str] = None


class CourseCreate(CourseBase):
    professor_id: int


class CourseResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    professor: UserPublic

    class Config:
        from_attributes = True
