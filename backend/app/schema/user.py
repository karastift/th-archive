from typing import Optional
from pydantic import BaseModel, ConfigDict


class UserPublic(BaseModel):
    id: int
    username: str

    model_config = ConfigDict(from_attributes=True)
