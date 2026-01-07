from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings


# Create SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    echo=True,  # Set to False in production
    pool_pre_ping=True,  # Verify connections before using them
    pool_size=10,
    max_overflow=20
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for models
Base = declarative_base()




# Function to create all tables
def create_tables():
    """Create all tables in the database"""
    Base.metadata.create_all(bind=engine)


# Function to drop all tables (use with caution!)
def drop_tables():
    """Drop all tables in the database - USE WITH CAUTION!"""
    Base.metadata.drop_all(bind=engine)