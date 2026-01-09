from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    role = Column(String(20), nullable=False)  # 'student' or 'professor'
    description = Column(String(255), nullable=False)

    # Relationships
    videos = relationship("Video", back_populates="user", cascade="all, delete-orphan")
    reactions = relationship(
        "VideoReaction", back_populates="user", cascade="all, delete-orphan"
    )
    led_courses = relationship(
        "Course", back_populates="professor", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<User(id={self.id}, username='{self.username}', role='{self.role}', description='{self.description}')>"
