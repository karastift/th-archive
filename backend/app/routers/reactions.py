import logging
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from prometheus_client import Counter
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.reaction import VideoReaction
from app.models.user import User
from app.models.video import Video
from app.utils.deps import get_db

logger = logging.getLogger(__name__)

router = APIRouter()

REACTIONS = Counter("reactions", "Number of reactions to POST /api/reactions/")


# Pydantic schemas
class ReactionCreate(BaseModel):
    user_id: int
    video_id: int
    reaction: bool  # True=Like, False=Dislike


class ReactionResponse(BaseModel):
    id: int
    user_id: int
    video_id: int
    reaction: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ReactionStats(BaseModel):
    video_id: int
    likes: int
    dislikes: int
    total: int


@router.post("/", response_model=ReactionResponse, status_code=status.HTTP_201_CREATED)
def create_or_update_reaction(
    reaction_data: ReactionCreate, db: Session = Depends(get_db)
):
    """Create or update a reaction (like/dislike)"""
    # Verify user exists
    user = db.query(User).filter(User.id == reaction_data.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # Verify video exists
    video = db.query(Video).filter(Video.id == reaction_data.video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    # Check if reaction already exists
    existing_reaction = (
        db.query(VideoReaction)
        .filter(
            VideoReaction.user_id == reaction_data.user_id,
            VideoReaction.video_id == reaction_data.video_id,
        )
        .first()
    )

    if existing_reaction:
        # Update existing reaction
        existing_reaction.reaction = reaction_data.reaction
        db.commit()
        db.refresh(existing_reaction)
        logger.info(
            f"Reaction updated: user {reaction_data.user_id}, video {reaction_data.video_id}"
        )
        return existing_reaction
    else:
        # Create new reaction
        new_reaction = VideoReaction(
            user_id=reaction_data.user_id,
            video_id=reaction_data.video_id,
            reaction=reaction_data.reaction,
        )
        db.add(new_reaction)
        db.commit()
        db.refresh(new_reaction)
        logger.info(
            f"Reaction created: user {reaction_data.user_id}, video {reaction_data.video_id}"
        )
        REACTIONS.inc()
        return new_reaction


@router.get("/video/{video_id}", response_model=List[ReactionResponse])
def get_video_reactions(
    video_id: int, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)
):
    """Get all reactions for a specific video"""
    # Verify video exists
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    reactions = (
        db.query(VideoReaction)
        .filter(VideoReaction.video_id == video_id)
        .offset(skip)
        .limit(limit)
        .all()
    )

    return reactions


@router.get("/video/{video_id}/stats", response_model=ReactionStats)
def get_video_reaction_stats(video_id: int, db: Session = Depends(get_db)):
    """Get reaction statistics for a video"""
    # Verify video exists
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Video not found"
        )

    # Count likes and dislikes
    likes = (
        db.query(VideoReaction)
        .filter(VideoReaction.video_id == video_id, VideoReaction.reaction == True)
        .count()
    )

    dislikes = (
        db.query(VideoReaction)
        .filter(VideoReaction.video_id == video_id, VideoReaction.reaction == False)
        .count()
    )

    return ReactionStats(
        video_id=video_id, likes=likes, dislikes=dislikes, total=likes + dislikes
    )


@router.get("/user/{user_id}", response_model=List[ReactionResponse])
def get_user_reactions(
    user_id: int, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)
):
    """Get all reactions by a specific user"""
    # Verify user exists
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    reactions = (
        db.query(VideoReaction)
        .filter(VideoReaction.user_id == user_id)
        .offset(skip)
        .limit(limit)
        .all()
    )

    return reactions


@router.get(
    "/user/{user_id}/video/{video_id}", response_model=Optional[ReactionResponse]
)
def get_user_video_reaction(user_id: int, video_id: int, db: Session = Depends(get_db)):
    """Get a specific user's reaction to a video"""
    reaction = (
        db.query(VideoReaction)
        .filter(VideoReaction.user_id == user_id, VideoReaction.video_id == video_id)
        .first()
    )

    if not reaction:
        return None

    return reaction


@router.delete("/{reaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reaction(reaction_id: int, db: Session = Depends(get_db)):
    """Delete a reaction"""
    reaction = db.query(VideoReaction).filter(VideoReaction.id == reaction_id).first()
    if not reaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reaction not found"
        )

    db.delete(reaction)
    db.commit()
    logger.info(f"Reaction deleted: {reaction_id}")
    return None


@router.delete(
    "/user/{user_id}/video/{video_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_user_video_reaction(
    user_id: int, video_id: int, db: Session = Depends(get_db)
):
    """Delete a user's reaction to a video"""
    reaction = (
        db.query(VideoReaction)
        .filter(VideoReaction.user_id == user_id, VideoReaction.video_id == video_id)
        .first()
    )

    if not reaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reaction not found"
        )

    db.delete(reaction)
    db.commit()
    logger.info(f"Reaction deleted: user {user_id}, video {video_id}")
    return None
