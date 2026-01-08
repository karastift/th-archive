from typing import Optional
from pydantic import BaseModel, ConfigDict


class UserPublic(BaseModel):
    id: int
    username: str
    role: str
    description: str

    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    username: str
    role: str


class UserResponse(UserPublic):
    pass


class UserLogin(BaseModel):
    username: str