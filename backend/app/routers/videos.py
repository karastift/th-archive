import logging
import math
import mimetypes
import os
import re
import tempfile
from typing import List, Optional

from botocore.exceptions import ClientError
from fastapi import (APIRouter, Depends, File, HTTPException, Request,
                     UploadFile, status)
from fastapi.responses import StreamingResponse
from moviepy import VideoFileClip
from prometheus_client import Counter
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.storage import (delete_from_bucket, generate_filename,
                              get_file_size, iter_s3_file, s3_client)
from app.exceptions.file_errors import (ObjectNotFoundException,
                                        UnsupportedFormatException)
from app.models.user import User
from app.models.video import Video
from app.schema.user import UserPublic
from app.schema.video import (VideoCreate, VideoResponse, VideoUpdate,
                              video_create_form)
from app.utils.deps import get_db

logger = logging.getLogger(__name__)

router = APIRouter()

VIDEO_BUCKET = settings.MINIO_BUCKET_VIDEOS
THUMBNAIL_BUCKET = settings.MINIO_BUCKET_VIDEOS

STREAM_REQUESTS = Counter(
    "stream_requests", "Number of requests to GET /api/videos/{video_id}/stream"
)


@router.post(
    "/upload", response_model=VideoResponse, status_code=status.HTTP_201_CREATED
)
async def upload_video(
    file: UploadFile = File(...),
    preview: Optional[UploadFile] = File(None),
    metadata: VideoCreate = Depends(video_create_form),
    db: Session = Depends(get_db),
):
    """Upload a video file to S3"""

    logger.info(
        f"Upload request: title={metadata.title!r} filename={getattr(file, 'filename', None)!r} "
        f"content_type={getattr(file, 'content_type', None)!r} user_id={metadata.user_id}"
    )

    # Verify user exists
    user = db.query(User).filter(User.id == metadata.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # Validate video file type
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="File must be a video"
        )

    try:
        video_key = generate_filename(file)
        preview_key = generate_filename(preview) if preview else None

    except UnsupportedFormatException:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must have an extension",
        )

    # Get Video duration
    with tempfile.NamedTemporaryFile(delete=True) as tmp:
        tmp.write(file.file.read())
        tmp.flush()

        clip = VideoFileClip(tmp.name)
        video_duration = clip.duration
        clip.close()

    # Reset file to successfully store to S3
    await file.seek(0)

    # Format Video duration
    total_seconds = int(math.floor(video_duration))

    hours, remainder = divmod(total_seconds, 3600)
    minutes, seconds = divmod(remainder, 60)

    if hours > 0:
        formatted_duration = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
    else:
        formatted_duration = f"{minutes:02d}:{seconds:02d}"

    try:
        # Upload video to S3 chunks
        # TODO: Can be blocking with large files, but since we are showcasing loadbalancing it should be aright
        s3_client.upload_fileobj(file.file, VIDEO_BUCKET, video_key)
        logger.info(f"Video uploaded to S3: {video_key}")

        # Upload preview if exists
        if preview and getattr(preview, "filename", None):
            s3_client.upload_fileobj(preview.file, THUMBNAIL_BUCKET, preview_key)
            logger.info(f"Preview uploaded to S3: {preview_key}")

        # Create video record in DB
        new_video = Video(
            user_id=metadata.user_id,
            course_id=metadata.course_id,
            title=metadata.title,
            description=metadata.description,
            filename=video_key,
            thumbnail=preview_key,
            duration=formatted_duration,
        )
        db.add(new_video)
        db.commit()
        db.refresh(new_video)

        logger.info(f"Video record created in DB: {new_video.id} - {metadata.title}")

        return VideoResponse(
            id=new_video.id,
            user_id=new_video.user_id,
            course_id=new_video.course_id,
            title=new_video.title,
            description=new_video.description,
            filename=new_video.filename,
            created_at=new_video.created_at,
            views=new_video.views,
            author=UserPublic.model_validate(user),
            duration=new_video.duration,
        )

    except Exception as e:
        logger.error(f"Error uploading video to S3: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload video",
        )


@router.get("/", response_model=List[VideoResponse])
def get_videos(
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[int] = None,
    course_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    """Get list of videos, optionally filtered by user"""
    query = db.query(Video)
    if user_id:
        query = query.filter(Video.user_id == user_id)
    if course_id:
        query = query.filter(Video.course_id == course_id)
    videos = query.order_by(Video.created_at.desc()).offset(skip).limit(limit).all()

    return [
        VideoResponse(
            id=video.id,
            user_id=video.user_id,
            course_id=video.course_id,
            title=video.title,
            description=video.description,
            filename=video.filename,
            created_at=video.created_at,
            views=video.views,
            author=UserPublic.model_validate(video.user),
            duration=video.duration,
        )
        for video in videos
    ]


@router.get("/{video_id}", response_model=VideoResponse)
def get_video(video_id: int, db: Session = Depends(get_db)):
    """Get video by ID"""
    video = db.query(Video).filter(Video.id == video_id).first()

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    return VideoResponse(
        id=video.id,
        user_id=video.user.id,
        title=video.title,
        course_id=video.course_id,
        description=video.description,
        filename=video.filename,
        created_at=video.created_at,
        views=video.views,
        author=UserPublic.model_validate(video.user),
        duration=video.duration,
    )


@router.post("/{video_id}")
def increment_video_views(video_id: int, db: Session = Depends(get_db)):
    "Increment video views"
    video = db.query(Video).filter(Video.id == video_id).first()

    try:
        video.views = (video.views or 0) + 1
        db.commit()
        db.refresh(video)
    except Exception as e:
        logger.warning(f"Failed to increment view count for video {video_id}: {e}")

    return None


@router.get("/{video_id}/stream")
async def stream_video_s3(
    video_id: int, request: Request, db: Session = Depends(get_db)
):
    STREAM_REQUESTS.inc()
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    key = video.filename

    range_header = request.headers.get("range")

    if not range_header:
        raise HTTPException(status_code=400, detail="Provide a range header")

    # Get file size from S3
    try:
        file_size = get_file_size(VIDEO_BUCKET, key)
    except ClientError:
        raise HTTPException(status_code=404, detail="Video file not found")

    m = re.match(r"bytes=(\d+)-(\d*)", range_header)
    if not m:
        raise HTTPException(status_code=416, detail="Invalid Range header")

    start = int(m.group(1))
    end_str = m.group(2)
    end = int(end_str) if end_str else file_size - 1
    end = min(end, file_size - 1)
    content_length = end - start + 1

    headers = {
        "Content-Range": f"bytes {start}-{end}/{file_size}",
        "Accept-Ranges": "bytes",
        "Content-Length": str(content_length),
        "Content-Disposition": f'inline; filename="{video.filename}"',
    }

    return StreamingResponse(
        iter_s3_file(VIDEO_BUCKET, key, start, end),
        media_type="video/mp4",  # or detect dynamically
        status_code=206,
        headers=headers,
    )


@router.get("/{video_id}/thumbnail")
async def get_video_thumbnail(video_id: int, db: Session = Depends(get_db)):
    """Stream video thumbnail from S3"""

    # Fetch video from DB
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    if not video.thumbnail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Thumbnail not available"
        )

    # Ensure we only use basename (S3 key should already be safe)
    thumb_key = os.path.basename(video.thumbnail)

    try:
        obj = s3_client.get_object(Bucket=THUMBNAIL_BUCKET, Key=thumb_key)
        media_type = mimetypes.guess_type(thumb_key)[0] or "application/octet-stream"

        # Stream the file directly to the client instead of saving it on disk first
        return StreamingResponse(
            obj["Body"],
            media_type=media_type,
            headers={"Content-Disposition": f'inline; filename="{thumb_key}"'},
        )

    except ClientError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Thumbnail file not found"
        )


@router.patch("/{video_id}", response_model=VideoResponse)
def update_video(video_id: int, video_data: VideoUpdate, db: Session = Depends(get_db)):
    """Update video metadata"""

    video = db.query(Video).filter(Video.id == video_id).first()

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    if video_data.title is not None:
        video.title = video_data.title
    if video_data.description is not None:
        video.description = video_data.description

    db.commit()
    db.refresh(video)

    logger.info(f"Video updated: {video_id}")

    return VideoResponse(
        id=video.id,
        user_id=video.user.id,
        title=video.title,
        description=video.description,
        filename=video.filename,
        created_at=video.created_at,
        views=video.views,
        author=UserPublic.model_validate(video.user),
        duration=video.duration,
    )


@router.delete("/{video_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_video(video_id: int, db: Session = Depends(get_db)):
    """Delete video from S3 and database"""

    # Fetch video record
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    try:
        # Delete main video file from S3
        delete_from_bucket(VIDEO_BUCKET, video.filename)

        logger.info(f"Deleted video from S3: {video.filename}")

        # Delete thumbnail from S3 if it exists
        delete_from_bucket(THUMBNAIL_BUCKET, video.thumbnail)
        logger.info(f"Deleted thumbnail from S3: {video.thumbnail}")

        # Delete DB record
        db.delete(video)
        db.commit()
        logger.info(f"Video record deleted from DB: {video_id}")

        return None

    except ObjectNotFoundException as e:
        logger.error(e.message + " Although video record was found and deleted in db.")
        return None

    except Exception as e:

        logger.error(f"Error deleting video from S3: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete video.",
        )
