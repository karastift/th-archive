import logging
from contextlib import asynccontextmanager

import uvicorn
from app.core.config import settings
from app.core.storage import create_bucket_if_not_exists
from app.routers import courses, reactions, users, videos
from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter, generate_latest


@asynccontextmanager
async def lifespan(app: FastAPI):

    create_bucket_if_not_exists(settings.MINIO_BUCKET_VIDEOS)
    create_bucket_if_not_exists(settings.MINIO_BUCKET_THUMBNAILS)
    yield


# Initialize FastAPI app
app = FastAPI(
    title="TH Archiv API",
    description="TH Wildau Lecture Archive",
    version="1.0.0",
    lifespan=lifespan,
)

c = Counter("requests", "Requests Count")


@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type="text/plain")


# Basic logging
logging.basicConfig(level=logging.INFO)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(courses.router, prefix="/api/courses", tags=["Courses"])
app.include_router(videos.router, prefix="/api/videos", tags=["Videos"])
app.include_router(reactions.router, prefix="/api/reactions", tags=["Reactions"])

# Log registered routes to help debugging missing endpoints (like /api/videos/upload)
for r in app.routes:
    try:
        logging.info(
            f"Route: {r.path}  methods={getattr(r, 'methods', None)} name={r.name}"
        )
    except Exception:
        # Some routes may not expose `path`/`methods` in the same way; skip them
        continue


@app.get("/")
async def root():
    """Root endpoint - API health check"""
    return {
        "message": "Video Player API is running",
        "version": "1.0.0",
        "status": "healthy",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        port=8000,
        log_level="debug",
        reload=False,
    )
