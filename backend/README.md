# Backend Setup & DB Guide

## Prerequisites
- `uv` (for dependency management): https://docs.astral.sh/uv/
- PostgreSQL 16+ (local or via Docker)

## Quick Setup
1. From the folder (backend) root:
   ```bash
   cd backend
   uv sync
   ```
2. Create a `.env` file in `backend/` with your DB URL:
   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DBNAME
   ```
   - Used by the API via [app/core/config.py](app/core/config.py) and Alembic via [alembic/env.py](alembic/env.py).

## Initialize the Database (Alembic)
- Apply existing migrations to create/update tables:
  ```bash
  uv run alembic upgrade head
  ```

## Run the API
- Dev server (auto-reload):
  ```bash
  make dev
  ```
- Or directly:
  ```bash
  uv run python -m uvicorn app.main:app --reload --port 8000
  ```

## Changing the DB Schema (via models)
1. Edit the SQLAlchemy models in [app/models/](app/models)
2. Generate a migration from model changes:
   ```bash
   uv run alembic revision --autogenerate -m "your change message"
   ```
   - Review the generated script in [alembic/versions/](alembic/versions) and adjust if needed.
3. Apply the migration:
   ```bash
   uv run alembic upgrade head
   ```
