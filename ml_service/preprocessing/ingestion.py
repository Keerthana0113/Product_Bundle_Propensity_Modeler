import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Optional, Tuple
import pandas as pd

from app.config import DEFAULT_RAW_DATASET, RAW_DIR, RAW_SNAPSHOT_PARQUET
from preprocessing.schema_mapper import apply_column_mapping


METADATA_FILE = RAW_DIR / "dataset_metadata.json"


def _read_raw_file(file_path: Path) -> Tuple[pd.DataFrame, Dict]:
    suffix = file_path.suffix.lower()
    if suffix == ".csv":
        df = pd.read_csv(file_path, low_memory=False)
        sheets_info = [{"sheet": "csv", "rows": int(len(df)), "columns": int(df.shape[1])}]
    elif suffix in {".xlsx", ".xls"}:
        xl = pd.ExcelFile(file_path, engine="openpyxl" if suffix == ".xlsx" else None)
        frames = []
        sheets_info = []
        for sheet in xl.sheet_names:
            part = pd.read_excel(xl, sheet_name=sheet)
            part["_source_sheet"] = sheet
            sheets_info.append(
                {"sheet": sheet, "rows": int(len(part)), "columns": int(part.shape[1] - 1)}
            )
            frames.append(part)
        df = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame()
    else:
        raise ValueError(f"Unsupported file format: {suffix}. Only CSV and Excel (.xlsx/.xls) are supported.")
    return df, {"sheets": sheets_info, "file_format": suffix.lstrip(".")}


def ingest_dataset(
    file_path: Optional[Path] = None,
    custom_mapping: Optional[Dict[str, str]] = None,
    force_reload: bool = False,
) -> Tuple[pd.DataFrame, Dict]:
    """
    Load the original dataset without modifying the raw file, detect schema,
    and cache a lossless raw parquet snapshot for fast downstream pipelines.
    """
    target_path = Path(file_path) if file_path else DEFAULT_RAW_DATASET
    if not target_path.exists():
        raise FileNotFoundError(f"Dataset not found at {target_path}")

    # Fast path if raw snapshot matches current raw file size & mtime
    if (
        not force_reload
        and METADATA_FILE.exists()
        and RAW_SNAPSHOT_PARQUET.exists()
        and custom_mapping is None
    ):
        try:
            meta = json.loads(METADATA_FILE.read_text(encoding="utf-8"))
            stat = target_path.stat()
            if (
                meta.get("source_file") == str(target_path)
                and meta.get("file_size_bytes") == stat.st_size
                and meta.get("file_mtime") == stat.st_mtime
            ):
                df = pd.read_parquet(RAW_SNAPSHOT_PARQUET)
                return df, meta
        except Exception:
            pass

    raw_df, file_meta = _read_raw_file(target_path)
    original_columns = [c for c in raw_df.columns if c != "_source_sheet"]

    mapped_df, col_mapping = apply_column_mapping(
        raw_df[[c for c in raw_df.columns if c != "_source_sheet"]],
        custom_mapping=custom_mapping,
    )
    if "_source_sheet" in raw_df.columns:
        mapped_df["_source_sheet"] = raw_df["_source_sheet"]

    # Normalize object columns to string where mixed types exist so Parquet serializes safely
    parquet_df = mapped_df.copy()
    for col in parquet_df.columns:
        if parquet_df[col].dtype == object:
            parquet_df[col] = parquet_df[col].astype("string")

    parquet_df.to_parquet(RAW_SNAPSHOT_PARQUET, index=False)

    stat = target_path.stat()
    metadata = {
        "source_file": str(target_path),
        "file_name": target_path.name,
        "file_size_bytes": stat.st_size,
        "file_mtime": stat.st_mtime,
        "file_format": file_meta["file_format"],
        "sheets": file_meta["sheets"],
        "row_count": int(len(raw_df)),
        "column_count": int(len(original_columns)),
        "original_columns": original_columns,
        "column_mapping": col_mapping,
        "dtypes": {str(k): str(v) for k, v in raw_df[original_columns].dtypes.items()},
        "ingested_at": datetime.now(timezone.utc).isoformat(),
    }
    METADATA_FILE.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return parquet_df, metadata


def get_dataset_metadata() -> Optional[Dict]:
    if METADATA_FILE.exists():
        return json.loads(METADATA_FILE.read_text(encoding="utf-8"))
    return None
