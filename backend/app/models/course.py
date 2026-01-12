from sqlalchemy import Column, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.core.database import Base


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(String(255), nullable=True)
    professor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    semester = Column(Integer, nullable=False)

    # Relationships
    professor = relationship("User", back_populates="led_courses")
    videos = relationship(
        "Video", back_populates="course", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Course(id={self.id}, name='{self.name}', professor_id={self.professor_id}, semester={self.semester})>"
