from sqlalchemy import (Column, DateTime, ForeignKey, Integer, String, Text,
                        func)
from sqlalchemy.orm import relationship

from app.core.database import Base


class Video(Base):
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    title = Column(String(255))
    description = Column(Text)
    filename = Column(String(255))
    thumbnail = Column(String(255), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    views = Column(Integer, default=0)
    duration = Column(String(255))

    # Relationships
    user = relationship("User", back_populates="videos")
    course = relationship("Course", back_populates="videos")
    reactions = relationship(
        "VideoReaction", back_populates="video", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Video(id={self.id}, title='{self.title}', views={self.views}, course_id={self.course_id})>"
