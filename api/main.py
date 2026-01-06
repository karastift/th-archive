from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

# Import routers in a way that works whether this module is executed
# from the repo root or from the `api/` folder. This avoids import issues
# that can lead to routers not being registered and returning 404s.
try:
    from routers import videos, users, reactions
except Exception:
    from api.routers import videos, users, reactions


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle startup and shutdown events"""
    # Startup
    # logger.info("Starting up Video Player API...")
    yield
    # Shutdown
    # logger.info("Shutting down Video Player API...")


# Initialize FastAPI app
app = FastAPI(
    title="Video Player API",
    description="A simple video streaming platform with user management and reactions",
    version="1.0.0",
    lifespan=lifespan
)

# Configure logging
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
app.include_router(videos.router, prefix="/api/videos", tags=["Videos"])
app.include_router(reactions.router, prefix="/api/reactions", tags=["Reactions"])

# Log registered routes to help debugging missing endpoints (like /api/videos/upload)
for r in app.routes:
    try:
        logging.info(f"Route: {r.path}  methods={getattr(r, 'methods', None)} name={r.name}")
    except Exception:
        # Some routes may not expose `path`/`methods` in the same way; skip them
        continue


@app.get("/")
async def root():
    """Root endpoint - API health check"""
    return {
        "message": "Video Player API is running",
        "version": "1.0.0",
        "status": "healthy"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )