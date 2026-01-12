import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models.course import Course
from app.models.user import User
from app.schema.course import CourseCreate, CourseResponse
from app.schema.user import UserPublic
from app.utils.deps import get_db

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/", response_model=List[CourseResponse])
def list_courses(
    skip: int = 0,
    limit: int = 100,
    professor_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    """List all courses; filter by professor if provided."""
    query = db.query(Course)

    if professor_id:
        query = query.filter(Course.professor_id == professor_id)

    courses = query.offset(skip).limit(limit).all()

    return [
        CourseResponse(
            id=c.id,
            name=c.name,
            description=c.description,
            professor=UserPublic.model_validate(c.professor),
            semester=c.semester,
        )
        for c in courses
    ]


@router.post(
    "/create", response_model=CourseResponse, status_code=status.HTTP_201_CREATED
)
def create_course(payload: CourseCreate, db: Session = Depends(get_db)):
    """Create a course led by the given professor. Requires professor role."""

    professor: Optional[User] = (
        db.query(User).filter(User.id == payload.professor_id).first()
    )

    if not professor:
        raise HTTPException(status_code=404, detail="Professor not found")
    if professor.role != "professor":
        raise HTTPException(status_code=403, detail="User is not a professor")

    course = Course(
        name=payload.name,
        description=payload.description,
        professor_id=professor.id,
        semester=payload.semester,
    )

    db.add(course)
    db.commit()
    db.refresh(course)

    return CourseResponse(
        id=course.id,
        name=course.name,
        description=course.description,
        professor=UserPublic.model_validate(professor),
        semester=course.semester,
    )
