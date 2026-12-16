import io
import json
import logging
from pathlib import Path
import shutil
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
import pandas as pd
import pyarrow.csv as pacsv
import pyarrow.parquet as pq

from algorithms.association_rules import ASSOCIATION_RULES_CSV, FP_ARTIFACTS_PATH, load_fp_artifacts
from algorithms.fp_growth import FP_REPORT_JSON, FREQUENT_ITEMSETS_CSV, run_fpgrowth_pipeline
from app.config import (
    CLEANED_CSV,
    CLEANED_PARQUET,
    DEFAULT_RAW_DATASET,
    EXPLORATION_DIR,
    PREDICTIONS_DIR,
    PROCESSED_DIR,
    PRODUCT_CATALOG_JSON,
    RAG_DIR,
    RAW_DIR,
    RAW_SNAPSHOT_PARQUET,
    REPORTS_DIR,
)
from app.schemas.requests import (
    AIChatRequest,
    DatasetProcessRequest,
    FPGrowthRequest,
    RAGQueryRequest,
    TrainRegressionRequest,
)
from eda.eda_runner import run_eda
from models.predict import PREDICTIONS_CSV, REGRESSION_MODEL_PATH, recommend_bundles_for_product
from models.train_regression import EVALUATION_METRICS_PATH, train_regression_pipeline
from preprocessing.cleaner import preprocess_dataset
from preprocessing.ingestion import get_dataset_metadata, ingest_dataset
from rag.embeddings import DOCS_PATH, FAISS_INDEX_PATH, build_rag_index, get_rag_status
from rag.generation import answer_shopping_assistant_query, explain_bundle_recommendation
from rag.retrieval import retrieve_relevant_context


logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "AAYKE Product Bundle Propensity Modeler ML Service",
        "artifacts": {
            "cleaned_parquet": CLEANED_PARQUET.exists(),
            "product_catalog": PRODUCT_CATALOG_JSON.exists(),
            "fp_growth_artifacts": FP_ARTIFACTS_PATH.exists(),
            "regression_model": REGRESSION_MODEL_PATH.exists(),
            "faiss_index": FAISS_INDEX_PATH.exists(),
            "rag_documents": DOCS_PATH.exists(),
        },
    }


@router.post("/dataset/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(default=None),
):
    suffix = Path(file.filename).suffix.lower()
    if suffix not in {".csv", ".xlsx", ".xls"}:
        raise HTTPException(status_code=400, detail="Only CSV and Excel (.xlsx/.xls) files are supported.")

    dest = RAW_DIR / file.filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    mapping_dict = json.loads(column_mapping) if column_mapping else None
    raw_df, meta = ingest_dataset(file_path=dest, custom_mapping=mapping_dict, force_reload=True)
    eda = run_eda(raw_df, meta)
    _, catalog, prep = preprocess_dataset(raw_df)
    return {
        "message": "Dataset uploaded, explored, and preprocessed successfully.",
        "metadata": meta,
        "eda_summary": {"shape": eda["shape"], "entities": eda["entities"]},
        "preprocessing": prep,
        "catalog_count": int(len(catalog)),
    }


@router.post("/dataset/process")
def process_existing_dataset(req: DatasetProcessRequest):
    path = Path(req.file_path) if req.file_path else DEFAULT_RAW_DATASET
    raw_df, meta = ingest_dataset(
        file_path=path,
        custom_mapping=req.column_mapping,
        force_reload=req.force_reload,
    )
    eda = run_eda(raw_df, meta)
    _, catalog, prep = preprocess_dataset(raw_df)
    return {
        "metadata": meta,
        "eda": eda,
        "preprocessing": prep,
        "catalog_count": int(len(catalog)),
    }


@router.get("/dataset/summary")
def dataset_summary():
    meta = get_dataset_metadata()
    prep_path = PROCESSED_DIR / "preprocessing_report.json"
    prep = json.loads(prep_path.read_text(encoding="utf-8")) if prep_path.exists() else None
    return {"metadata": meta, "preprocessing": prep}


@router.get("/dataset/eda")
def get_eda_report():
    eda_path = EXPLORATION_DIR / "eda_report.json"
    if not eda_path.exists():
        raise HTTPException(status_code=404, detail="EDA report not generated yet.")
    return json.loads(eda_path.read_text(encoding="utf-8"))


def _stream_parquet_as_csv(parquet_path: Path):
    """Yield UTF-8 CSV bytes in 25,000-row Arrow batches to avoid OOM on 512 MB containers."""
    pf = pq.ParquetFile(parquet_path)
    first = True
    for batch in pf.iter_batches(batch_size=25_000):
        buf = io.BytesIO()
        if first:
            buf.write(b"\xef\xbb\xbf")  # UTF-8 BOM for clean Excel opening
        pacsv.write_csv(
            batch,
            buf,
            write_options=pacsv.WriteOptions(include_header=first, quoting_style="needed"),
        )
        first = False
        yield buf.getvalue()


@router.get("/dataset/download-cleaned")
def download_cleaned_dataset():
    try:
        # Regenerate from raw dataset if neither cleaned artifact exists
        if not CLEANED_CSV.exists() and not CLEANED_PARQUET.exists():
            source_path = None
            if DEFAULT_RAW_DATASET.exists():
                source_path = DEFAULT_RAW_DATASET
            elif RAW_SNAPSHOT_PARQUET.exists():
                raw_df = pd.read_parquet(RAW_SNAPSHOT_PARQUET)
                cleaned_df, _, _ = preprocess_dataset(raw_df)
                if cleaned_df.empty:
                    raise HTTPException(status_code=422, detail="Regenerated cleaned dataset is empty.")
            else:
                raise HTTPException(
                    status_code=404,
                    detail="Cleaned dataset not found and no raw dataset is available for regeneration.",
                )

            if source_path is not None:
                raw_df, _ = ingest_dataset(file_path=source_path, force_reload=False)
                cleaned_df, _, _ = preprocess_dataset(raw_df)
                if cleaned_df.empty:
                    raise HTTPException(status_code=422, detail="Regenerated cleaned dataset is empty.")

        if CLEANED_PARQUET.exists() and CLEANED_PARQUET.stat().st_size > 0:
            # Verify Parquet file is readable before starting stream
            pf_check = pq.ParquetFile(CLEANED_PARQUET)
            if pf_check.metadata.num_rows == 0:
                raise HTTPException(status_code=422, detail="Cleaned dataset contains zero rows.")
            return StreamingResponse(
                _stream_parquet_as_csv(CLEANED_PARQUET),
                media_type="text/csv; charset=utf-8",
                headers={"Content-Disposition": 'attachment; filename="cleaned_transactions.csv"'},
            )

        if CLEANED_CSV.exists() and CLEANED_CSV.stat().st_size > 0:
            return FileResponse(
                CLEANED_CSV,
                media_type="text/csv; charset=utf-8",
                filename="cleaned_transactions.csv",
            )

        raise HTTPException(status_code=404, detail="Cleaned dataset file is missing or empty.")
    except HTTPException:
        raise
    except PermissionError as exc:
        logger.exception("Permission error serving cleaned dataset: %s", exc)
        raise HTTPException(status_code=403, detail="Permission denied reading cleaned dataset file.")
    except Exception as exc:
        logger.exception("Failed to serve cleaned dataset: %s", exc)
        raise HTTPException(status_code=500, detail=f"Failed to stream cleaned dataset: {exc}")


@router.get("/catalog")
def get_product_catalog(limit: int = Query(default=250, ge=1, le=5000)):
    if not PRODUCT_CATALOG_JSON.exists():
        raise HTTPException(status_code=404, detail="Product catalog not generated yet.")
    items = json.loads(PRODUCT_CATALOG_JSON.read_text(encoding="utf-8"))
    return {"total": len(items), "products": items[:limit]}


@router.post("/fp-growth/run")
def run_fp_growth(req: FPGrowthRequest):
    report = run_fpgrowth_pipeline(
        min_support=req.min_support,
        min_confidence=req.min_confidence,
        max_len=req.max_len,
    )
    return report


@router.get("/fp-growth/itemsets")
def get_frequent_itemsets(
    limit: int = Query(default=100, ge=1, le=2000),
    min_length: int = Query(default=1, ge=1, le=6),
):
    if not FREQUENT_ITEMSETS_CSV.exists():
        raise HTTPException(status_code=404, detail="Frequent itemsets not generated yet.")
    df = pd.read_csv(FREQUENT_ITEMSETS_CSV)
    df = df[df["length"] >= min_length]
    report = json.loads(FP_REPORT_JSON.read_text(encoding="utf-8")) if FP_REPORT_JSON.exists() else {}
    return {
        "total": int(len(df)),
        "config": {
            "min_support": report.get("min_support"),
            "min_confidence": report.get("min_confidence"),
        },
        "itemsets": df.head(limit).to_dict(orient="records"),
    }


@router.get("/fp-growth/rules")
def get_association_rules(limit: int = Query(default=100, ge=1, le=2000)):
    if not ASSOCIATION_RULES_CSV.exists():
        raise HTTPException(status_code=404, detail="Association rules not generated yet.")
    df = pd.read_csv(ASSOCIATION_RULES_CSV)
    report = json.loads(FP_REPORT_JSON.read_text(encoding="utf-8")) if FP_REPORT_JSON.exists() else {}
    return {
        "total": int(len(df)),
        "summary": report.get("rules_summary", {}),
        "rules": df.head(limit).to_dict(orient="records"),
    }


@router.post("/ml/train")
def train_ml_model(req: TrainRegressionRequest):
    metrics = train_regression_pipeline(test_size=req.test_size, random_state=req.random_state)
    return metrics


@router.get("/ml/metrics")
def get_ml_metrics():
    if not EVALUATION_METRICS_PATH.exists():
        raise HTTPException(status_code=404, detail="ML evaluation metrics not found. Train model first.")
    return json.loads(EVALUATION_METRICS_PATH.read_text(encoding="utf-8"))


@router.get("/ml/predictions")
def get_ml_predictions(limit: int = Query(default=100, ge=1, le=2000)):
    if not PREDICTIONS_CSV.exists():
        raise HTTPException(status_code=404, detail="Predictions not found. Train model first.")
    df = pd.read_csv(PREDICTIONS_CSV)
    return {"total": int(len(df)), "predictions": df.head(limit).to_dict(orient="records")}


@router.get("/recommendations/{stock_code}")
def get_product_recommendations(stock_code: str, top_k: int = Query(default=5, ge=1, le=15)):
    try:
        return recommend_bundles_for_product(stock_code=stock_code, top_k=top_k)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.get("/recommendations/{stock_code}/explanation")
def get_bundle_explanation(stock_code: str, rule_id: Optional[str] = Query(default=None)):
    return explain_bundle_recommendation(stock_code=stock_code, rule_id=rule_id)


@router.post("/rag/rebuild")
def rebuild_rag():
    return build_rag_index()


@router.get("/rag/status")
def rag_status():
    return get_rag_status()


@router.post("/rag/query")
def rag_query(req: RAGQueryRequest):
    docs = retrieve_relevant_context(query=req.query, stock_code=req.stock_code, top_k=req.top_k)
    return {"query": req.query, "count": len(docs), "results": docs}


@router.post("/ai/chat")
def ai_chat(req: AIChatRequest):
    return answer_shopping_assistant_query(message=req.message, stock_code=req.stock_code)
