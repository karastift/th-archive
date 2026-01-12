from datetime import datetime
from typing import Optional

from fastapi import Form
from pydantic import BaseModel, ConfigDict

from app.schema.user import UserPublic


class VideoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    user_id: int
    course_id: int


def video_create_form(
    title: str = Form(...),
    description: Optional[str] = Form(None),
    user_id: int = Form(...),
    course_id: int = Form(...),
) -> "VideoCreate":
    return VideoCreate(
        title=title, description=description, user_id=user_id, course_id=course_id
    )


class VideoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class VideoResponse(BaseModel):
    id: int
    user_id: int
    course_id: Optional[int] = None
    title: str
    description: str = "Viel Spaß mit dem Video ;)"
    filename: str
    created_at: datetime
    views: int
    author: UserPublic
    duration: str

    model_config = ConfigDict(from_attributes=True)
