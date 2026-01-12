from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class VideoReaction(Base):
    __tablename__ = "video_reactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    video_id = Column(Integer, ForeignKey("videos.id"), nullable=False)
    reaction = Column(Boolean, nullable=False)  # True=Like, False=Dislike
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="reactions")
    video = relationship("Video", back_populates="reactions")

    # Ensure unique reaction per user per video
    __table_args__ = (
        UniqueConstraint("user_id", "video_id", name="unique_user_video_reaction"),
    )

    def __repr__(self):
        reaction_type = "Like" if self.reaction else "Dislike"
        return f"<VideoReaction(user_id={self.user_id}, video_id={self.video_id}, reaction={reaction_type})>"
