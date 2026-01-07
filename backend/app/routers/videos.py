from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
import logging
import uuid
from datetime import datetime
import os
import aiofiles

from app.utils.deps import get_db
from app.models.video import Video
from app.models.user import User
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()

import mimetypes

# Local storage directory for videos — use repository-level `uploads/`
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
UPLOAD_DIR = os.path.join(REPO_ROOT, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


# Pydantic schemas
class VideoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    user_id: int


class UserResponse(BaseModel):
    id: int
    username: str

    class Config:
        from_attributes = True

class VideoResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: Optional[str]
    filename: str
    preview_filename: Optional[str] = None
    created_at: datetime
    views: int
    author: str

    class Config:
        from_attributes = True


class VideoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


@router.post("/upload", response_model=VideoResponse, status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(...),
    preview: Optional[UploadFile] = File(None),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    user_id: int = Form(...),
    db: Session = Depends(get_db)
):
    """Upload a video file"""
    # Log incoming request details to help debug client errors (404/400)
    try:
        logger.info(f"Upload request: title={title!r} filename={getattr(file, 'filename', None)!r} content_type={getattr(file, 'content_type', None)!r} user_id={user_id}")
    except Exception as e:
        logger.warning(f"Failed to log upload request details: {e}")
    # Verify user exists; if not, create a lightweight user record
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        try:
            new_username = f"user_{user_id}"
            user = User(id=user_id, username=new_username)
            db.add(user)
            db.commit()
            db.refresh(user)
            logger.info(f"Created new user {user.id} with username={user.username}")
        except IntegrityError as e:
            db.rollback()
            logger.error(f"Failed to create user for user_id={user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create user"
            )
    
    # Validate file type
    if not file.content_type.startswith("video/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a video"
        )
    
    # Generate unique filename
    file_extension = file.filename.split(".")[-1]
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    preview_path = None
    preview_unique_filename = None
    try:
        # Save file locally
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)

        # Save preview file locally (similar to video file)
        if preview and getattr(preview, 'filename', None):
            preview_extension = preview.filename.split(".")[-1]
            preview_unique_filename = f"{uuid.uuid4()}.{preview_extension}"
            preview_path = os.path.join(UPLOAD_DIR, preview_unique_filename)
            async with aiofiles.open(preview_path, 'wb') as pf:
                pcontent = await preview.read()
                await pf.write(pcontent)

        # Create video record
        new_video = Video(
            user_id=user_id,
            title=title,
            description=description,
            filename=unique_filename,
            preview_filename=preview_unique_filename
        )
        db.add(new_video)
        db.commit()
        db.refresh(new_video)
        
        logger.info(f"Video uploaded: {new_video.id} - {title}")
        # Return a dict so `author` and `preview_filename` are included
        return {
            "id": new_video.id,
            "user_id": new_video.user_id,
            "title": new_video.title,
            "description": new_video.description,
            "filename": new_video.filename,
            "preview_filename": new_video.preview_filename,
            "created_at": new_video.created_at,
            "views": new_video.views,
            "author": user.username
        }
        
    except Exception as e:
        logger.error(f"Error uploading video: {str(e)}")
        # Clean up file if database operation fails
        if os.path.exists(file_path):
            os.remove(file_path)
        if preview_path and os.path.exists(preview_path):
            os.remove(preview_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload video"
        )


@router.get("/", response_model=List[VideoResponse])
def get_videos(
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Get list of videos, optionally filtered by user"""
    query = db.query(Video)
    
    if user_id:
        query = query.filter(Video.user_id == user_id)
    
    videos = query.order_by(Video.created_at.desc()).offset(skip).limit(limit).all()

    # Map to the same format as get_video
    return [
        {
            "id": video.id,
            "user_id": video.user_id,
            "title": video.title,
            "description": video.description,
            "filename": video.filename,
            "preview_filename": video.preview_filename,
            "created_at": video.created_at,
            "views": video.views,
            "author": video.user.username
        }
        for video in videos
    ]



@router.get("/{video_id}", response_model=VideoResponse)
def get_video(video_id: int, db: Session = Depends(get_db)):
    """Get video by ID"""
    video = db.query(Video).filter(Video.id == video_id).first()

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video not found"
        )
    return {
        "id": video.id,
        "user_id": video.user.id,
        "title": video.title,
        "description": video.description,
        "filename": video.filename,
        "preview_filename": video.preview_filename,
        "created_at": video.created_at,
        "views": video.views,
        "author": video.user.username
    }


@router.get("/{video_id}/stream")
async def stream_video(video_id: int, db: Session = Depends(get_db)):
    """Stream video content"""
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video not found"
        )
    
    file_path = os.path.join(UPLOAD_DIR, video.filename)
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video file not found"
        )
    
    # Increment view count
    video.views += 1
    db.commit()
    
    # Try to guess the mime type from the filename; fall back to octet-stream
    media_type = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
    return FileResponse(
        file_path,
        media_type=media_type,
        filename=video.filename
    )


@router.patch("/{video_id}", response_model=VideoResponse)
def update_video(
    video_id: int,
    video_data: VideoUpdate,
    db: Session = Depends(get_db)
):
    """Update video metadata"""
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video not found"
        )
    
    if video_data.title is not None:
        video.title = video_data.title
    if video_data.description is not None:
        video.description = video_data.description
    
    db.commit()
    db.refresh(video)
    logger.info(f"Video updated: {video_id}")
    return video


@router.delete("/{video_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_video(video_id: int, db: Session = Depends(get_db)):
    """Delete video"""
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video not found"
        )
    
    try:
        # Delete file from local storage
        file_path = os.path.join(UPLOAD_DIR, video.filename)
        if os.path.exists(file_path):
            os.remove(file_path)
        
        # Delete from database
        db.delete(video)
        db.commit()
        logger.info(f"Video deleted: {video_id}")
        return None
        
    except Exception as e:
        logger.error(f"Error deleting video {video_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete video"
        )