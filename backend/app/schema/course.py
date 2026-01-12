from typing import Optional

from pydantic import BaseModel

from app.schema.user import UserPublic


class CourseBase(BaseModel):
    name: str
    description: Optional[str] = None


class CourseCreate(CourseBase):
    professor_id: int
    semester: int


class CourseResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    professor: UserPublic
    semester: int

    class Config:
        from_attributes = True
