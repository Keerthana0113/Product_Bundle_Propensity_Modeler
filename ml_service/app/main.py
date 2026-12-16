import os
import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Ensure ml_service/ is on sys.path for clean modular imports
ML_ROOT = Path(__file__).resolve().parent.parent
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from app.config import EXPLORATION_DIR, REPORTS_DIR
from app.routes.ml_routes import router as ml_router


app = FastAPI(
    title="AAYKE - Product Bundle Propensity Modeler ML & RAG Service",
    version="1.0.0",
)

raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
origins = [o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()] or ["*"]
is_wildcard = origins == ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=not is_wildcard,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/ml-static/exploration",
    StaticFiles(directory=str(EXPLORATION_DIR)),
    name="ml_exploration",
)
app.mount(
    "/ml-static/reports",
    StaticFiles(directory=str(REPORTS_DIR)),
    name="ml_reports",
)

app.include_router(ml_router, prefix="/api/ml-service")
