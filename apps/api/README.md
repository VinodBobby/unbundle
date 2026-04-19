# Unbundle API

FastAPI backend for the Unbundle app.

## Setup

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
```

## Run

```bash
uvicorn app.main:app --reload
```

## Test

```bash
pytest
```

## Migrations

```bash
alembic upgrade head        # apply all
alembic revision --autogenerate -m "description"  # create new
```
