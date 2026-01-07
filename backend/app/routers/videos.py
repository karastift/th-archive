from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Request
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import logging
import uuid
import os
from pathlib import Path
import mimetypes
import aiofiles
import re
from botocore.exceptions import ClientError

from app.core.config import settings
from app.core.storage import s3_client, iter_s3_file
from app.utils.deps import get_db
from app.models.video import Video
from app.models.user import User
from app.schema.video import VideoCreate, VideoResponse, VideoUpdate, video_create_form
from app.schema.user import UserPublic

logger = logging.getLogger(__name__)

router = APIRouter()

# Local storage directory for videos — use repository-level `uploads/`
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
UPLOAD_DIR = os.path.join(REPO_ROOT, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# @router.post("/upload", response_model=VideoResponse, status_code=status.HTTP_201_CREATED)
# async def upload_video(
#     file: UploadFile = File(...),
#     preview: Optional[UploadFile] = File(None),
#     metadata: VideoCreate = Depends(video_create_form),
#     db: Session = Depends(get_db),
# ):
#     """Upload a video file"""

#     # Log incoming request details to help debug client errors (404/400)
#     logger.info(
#         f"Upload request: title={metadata.title!r} filename={getattr(file, 'filename', None)!r} "
#         f"content_type={getattr(file, 'content_type', None)!r} user_id={metadata.user_id}"
#     )

#     # Verify user exists; do not create implicitly
#     user = db.query(User).filter(User.id == metadata.user_id).first()

#     if not user:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="User not found"
#         )
    
#     # Validate file type
#     if not file.content_type or not file.content_type.startswith("video/"):
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail="File must be a video"
#         )
    
#     # Generate unique filename
#     original_name = file.filename or ""
#     file_extension = Path(original_name).suffix.lstrip(".")

#     if not file_extension:
#         raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Video file must have an extension")

#     unique_filename = f"{uuid.uuid4()}.{file_extension}"
#     file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
#     preview_path = None
#     preview_unique_filename = None
    
#     try:
#         # Save file locally in chunks to avoid high memory usage
#         async with aiofiles.open(file_path, 'wb') as f:
#             while True:
#                 chunk = await file.read(1024 * 1024)
#                 if not chunk:
#                     break
#                 await f.write(chunk)

#         # Save preview file locally (similar to video file)
#         if preview and getattr(preview, 'filename', None):
#             preview_extension = Path(preview.filename).suffix.lstrip(".")
#             preview_unique_filename = f"{uuid.uuid4()}.{preview_extension}"
#             preview_path = os.path.join(UPLOAD_DIR, preview_unique_filename)
#             async with aiofiles.open(preview_path, 'wb') as pf:
#                 while True:
#                     pchunk = await preview.read(256 * 1024)
#                     if not pchunk:
#                         break
#                     await pf.write(pchunk)

#         # Create video record
#         new_video = Video(
#             user_id=metadata.user_id,
#             title=metadata.title,
#             description=metadata.description,
#             filename=unique_filename,
#             thumbnail=preview_unique_filename,
#         )
#         db.add(new_video)
#         db.commit()
#         db.refresh(new_video)
        
#         logger.info(f"Video uploaded: {new_video.id} - {metadata.title}")

#         # Return response payload (embed author)
#         return VideoResponse(
#             id=new_video.id,
#             user_id=new_video.user_id,
#             title=new_video.title,
#             description=new_video.description,
#             filename=new_video.filename,
#             created_at=new_video.created_at,
#             views=new_video.views,
#             author=UserPublic(id=user.id, username=user.username),
#         )
        
#     except Exception as e:
#         logger.error(f"Error uploading video: {str(e)}")
#         # Clean up file if database operation fails
#         if os.path.exists(file_path):
#             os.remove(file_path)
#         if preview_path and os.path.exists(preview_path):
#             os.remove(preview_path)
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail="Failed to upload video"
#         )


@router.post("/upload", response_model=VideoResponse, status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(...),
    preview: Optional[UploadFile] = File(None),
    metadata: VideoCreate = Depends(video_create_form),
    db: Session = Depends(get_db),
):
    """Upload a video file to S3"""

    VIDEO_BUCKET = settings.MINIO_BUCKET_VIDEOS
    THUMBNAIL_BUCKET = settings.MINIO_BUCKET_THUMBNAILS

    logger.info(
        f"Upload request: title={metadata.title!r} filename={getattr(file, 'filename', None)!r} "
        f"content_type={getattr(file, 'content_type', None)!r} user_id={metadata.user_id}"
    )

    # Verify user exists
    user = db.query(User).filter(User.id == metadata.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Validate video file type
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be a video")

    # Generate unique filenames
    def generate_filename(upload_file: UploadFile) -> str:
        extension = Path(upload_file.filename or "").suffix.lstrip(".")
        if not extension:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must have an extension")
        return f"{uuid.uuid4()}.{extension}"

    video_key = generate_filename(file)
    preview_key = generate_filename(preview) if preview else None

    try:
        # Upload video to S3 in chunks
        s3_client.upload_fileobj(file.file, VIDEO_BUCKET, video_key)
        logger.info(f"Video uploaded to S3: {video_key}")

        # Upload preview if exists
        if preview and getattr(preview, "filename", None):
            s3_client.upload_fileobj(preview.file, THUMBNAIL_BUCKET, preview_key)
            logger.info(f"Preview uploaded to S3: {preview_key}")

        # Create video record in DB
        new_video = Video(
            user_id=metadata.user_id,
            title=metadata.title,
            description=metadata.description,
            filename=video_key,
            thumbnail=preview_key,
        )
        db.add(new_video)
        db.commit()
        db.refresh(new_video)

        logger.info(f"Video record created in DB: {new_video.id} - {metadata.title}")

        return VideoResponse(
            id=new_video.id,
            user_id=new_video.user_id,
            title=new_video.title,
            description=new_video.description,
            filename=new_video.filename,
            created_at=new_video.created_at,
            views=new_video.views,
            author=UserPublic(id=user.id, username=user.username),
        )

    except Exception as e:
        logger.error(f"Error uploading video to S3: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to upload video")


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
        VideoResponse(
            id=video.id,
            user_id=video.user_id,
            title=video.title,
            description=video.description,
            filename=video.filename,
            created_at=video.created_at,
            views=video.views,
            author=UserPublic(id=video.user.id, username=video.user.username),
        )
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

    return VideoResponse(
        id=video.id,
        user_id=video.user.id,
        title=video.title,
        description=video.description,
        filename=video.filename,
        created_at=video.created_at,
        views=video.views,
        author=UserPublic(id=video.user.id, username=video.user.username),
    )


# @router.get("/{video_id}/stream")
# async def stream_video(video_id: int, request: Request, db: Session = Depends(get_db)):
#     """Stream video content"""

#     video = db.query(Video).filter(Video.id == video_id).first()

#     if not video:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Video not found"
#         )
    
#     file_path = os.path.join(UPLOAD_DIR, video.filename)
    
#     if not os.path.exists(file_path):
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Video file not found"
#         )
    
#     # Increment view count for GET only (skip HEAD)
#     if request.method == "GET":
#         video.views += 1
#         db.commit()
    
#     # Try to guess the mime type from the filename; fall back to octet-stream
#     media_type = mimetypes.guess_type(file_path)[0] or "application/octet-stream"

#     range_header = request.headers.get("range")

#     if range_header:

#         file_size = os.path.getsize(file_path)
#         m = re.match(r"bytes=(\d+)-(\d*)", range_header)

#         if not m:
#             raise HTTPException(
#                 status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
#                 detail="Invalid Range header",
#             )

#         start = int(m.group(1))
#         end_str = m.group(2)
#         end = int(end_str) if end_str else file_size - 1

#         # Validate and normalize range
#         if start >= file_size or end < start:
#             raise HTTPException(
#                 status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
#                 detail="Requested range not satisfiable",
#             )

#         end = min(end, file_size - 1)
#         content_length = end - start + 1

#         def iter_file(path: str, start_pos: int, end_pos: int, chunk_size: int = 1024 * 1024):

#             with open(path, "rb") as f:

#                 f.seek(start_pos)
#                 bytes_remaining = end_pos - start_pos + 1

#                 while bytes_remaining > 0:

#                     read_size = min(chunk_size, bytes_remaining)
#                     data = f.read(read_size)

#                     if not data:
#                         break

#                     bytes_remaining -= len(data)

#                     yield data

#         headers = {
#             "Content-Range": f"bytes {start}-{end}/{file_size}",
#             "Accept-Ranges": "bytes",
#             "Content-Length": str(content_length),
#             "Content-Disposition": f'inline; filename="{video.filename}"',
#         }
#         return StreamingResponse(
#             iter_file(file_path, start, end),
#             media_type=media_type,
#             status_code=status.HTTP_206_PARTIAL_CONTENT,
#             headers=headers,
#         )
#     else:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail="Provide a range header"
#         )


@router.get("/{video_id}/stream")
async def stream_video_s3(video_id: int, request: Request, db: Session = Depends(get_db)):

    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    bucket = settings.MINIO_BUCKET_VIDEOS
    key = video.filename

    range_header = request.headers.get("range")
    if not range_header:
        raise HTTPException(status_code=400, detail="Provide a range header")

    # Get file size from S3 metadata
    try:
        obj_head = s3_client.head_object(Bucket=bucket, Key=key)
    except ClientError:
        raise HTTPException(status_code=404, detail="Video file not found")
    file_size = obj_head["ContentLength"]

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
        iter_s3_file(s3_client, bucket, key, start, end),
        media_type="video/mp4",  # or detect dynamically
        status_code=206,
        headers=headers,
    )



@router.get("/{video_id}/thumbnail")
async def get_video_thumbnail(video_id: int, db: Session = Depends(get_db)):

    video = db.query(Video).filter(Video.id == video_id).first()

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video not found",
        )

    if not video.thumbnail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Thumbnail not available",
        )

    # Ensure we only use the basename to avoid any path traversal
    thumb_name = os.path.basename(video.thumbnail)
    file_path = os.path.join(UPLOAD_DIR, thumb_name)

    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Thumbnail file not found",
        )

    media_type = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
    headers = {
        "Content-Disposition": f'inline; filename="{thumb_name}"',
        # Cache for 1 day; adjust or move to CDN in prod
        "Cache-Control": "public, max-age=86400, immutable",
    }
    return FileResponse(file_path, media_type=media_type, headers=headers)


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

    return VideoResponse(
        id=video.id,
        user_id=video.user.id,
        title=video.title,
        description=video.description,
        filename=video.filename,
        created_at=video.created_at,
        views=video.views,
        author=UserPublic(id=video.user.id, username=video.user.username),
    )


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

        # Delete thumbnail file if present
        if video.thumbnail:
            preview_path = os.path.join(UPLOAD_DIR, video.thumbnail)
            if os.path.exists(preview_path):
                os.remove(preview_path)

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