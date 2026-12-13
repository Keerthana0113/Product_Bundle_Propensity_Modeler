from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent
load_dotenv(ROOT_DIR / ".env")

DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
EXPLORATION_DIR = DATA_DIR / "exploration"
MODELS_DIR = BASE_DIR / "models" / "saved"
REPORTS_DIR = BASE_DIR / "reports"
PREDICTIONS_DIR = BASE_DIR / "predictions"
RAG_DIR = BASE_DIR / "rag" / "store"

for d in [
    RAW_DIR,
    PROCESSED_DIR,
    EXPLORATION_DIR,
    MODELS_DIR,
    REPORTS_DIR,
    PREDICTIONS_DIR,
    RAG_DIR,
]:
    d.mkdir(parents=True, exist_ok=True)

DEFAULT_RAW_DATASET = RAW_DIR / "online_retail_II.xlsx"
RAW_SNAPSHOT_PARQUET = RAW_DIR / "raw_combined_snapshot.parquet"
CLEANED_PARQUET = PROCESSED_DIR / "cleaned_transactions.parquet"
CLEANED_CSV = PROCESSED_DIR / "cleaned_transactions.csv"
PRODUCT_CATALOG_CSV = PROCESSED_DIR / "product_catalog.csv"
PRODUCT_CATALOG_JSON = PROCESSED_DIR / "product_catalog.json"

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "fallback")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
ML_SERVICE_PORT = int(os.getenv("ML_SERVICE_PORT", "8000"))
