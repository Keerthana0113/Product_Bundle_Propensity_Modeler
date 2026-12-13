import json
import re
from typing import Dict, Tuple
import numpy as np
import pandas as pd

from app.config import (
    CLEANED_CSV,
    CLEANED_PARQUET,
    PROCESSED_DIR,
    PRODUCT_CATALOG_CSV,
    PRODUCT_CATALOG_JSON,
)

NON_PRODUCT_CODES = {
    "POST", "DOT", "M", "D", "S", "B", "CRUK", "BANK CHARGES",
    "AMAZONFEE", "ADJUST", "ADJUST2", "PADS", "C2", "C3", "GIFT_0001_10",
    "GIFT_0001_20", "GIFT_0001_30", "GIFT_0001_40", "GIFT_0001_50",
}

CATEGORY_RULES = [
    ("Home Decor & Lighting", ["LANTERN", "LIGHT", "CANDLE", "HOLDER", "LAMP", "HEART", "MIRROR", "FRAME", "CLOCK", "ORNAMENT", "SIGN", "PLAQUE", "BUNTING", "GARLAND"]),
    ("Kitchen & Dining", ["MUG", "CUP", "TEA", "COFFEE", "CAKE", "PLATE", "BOWL", "TEAPOT", "TIN", "JAR", "COASTER", "NAPKIN", "APRON", "CUTLERY", "JUG", "TRAY", "BOTTLE", "LUNCH"]),
    ("Bags & Accessories", ["BAG", "TOTE", "PURSE", "WALLET", "BACKPACK", "SHOPPER", "UMBRELLA", "SCARF", "POUCH", "LUGGAGE"]),
    ("Gifts & Seasonal", ["CHRISTMAS", "XMAS", "GIFT", "WRAP", "RIBBON", "CARD", "PARTY", "EASTER", "HALLOWEEN", "ADVENT", "TREE", "SANTA"]),
    ("Stationery & Craft", ["PEN", "PENCIL", "NOTEBOOK", "STICKER", "TAPE", "BOOK", "PAPER", "STAMP", "CRAFT", "ERASER", "CHALK"]),
    ("Garden & Outdoor", ["GARDEN", "PLANT", "POT", "BIRD", "FLOWER", "SEED", "WATERING", "DOORMAT"]),
    ("Storage & Organization", ["BOX", "BASKET", "DRAWER", "HANGER", "HOOK", "RACK", "CASE", "STORAGE", "CHEST"]),
    ("Toys & Novelty", ["TOY", "GAME", "DOLL", "PUZZLE", "TEDDY", "KID", "MINI", "BALLOON"]),
]


def _infer_category(description: str) -> str:
    upper = description.upper()
    for cat, keywords in CATEGORY_RULES:
        if any(kw in upper for kw in keywords):
            return cat
    return "General Merchandise"


def _clean_product_name(name: str) -> str:
    text = re.sub(r"\s+", " ", str(name).strip())
    return text.upper()


def _get_season(month: int) -> str:
    if month in (12, 1, 2):
        return "Winter"
    if month in (3, 4, 5):
        return "Spring"
    if month in (6, 7, 8):
        return "Summer"
    return "Autumn"


def preprocess_dataset(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame, Dict]:
    """
    Clean raw retail transactions into a reliable basket-ready dataset
    and build a standardized product catalog. Keeps raw file unmodified.
    """
    raw_rows = int(len(df))
    work = df.copy()

    # Drop source sheet helper before dedup if present
    if "_source_sheet" in work.columns:
        work = work.drop(columns=["_source_sheet"])

    # 1. Remove exact duplicate rows
    before_dedup = len(work)
    work = work.drop_duplicates()
    duplicates_removed = before_dedup - len(work)

    # 2. Validate Invoice / Transaction ID and drop cancelled invoices (C...)
    work["invoice"] = work["invoice"].astype(str).str.strip()
    before_inv = len(work)
    invalid_invoice_mask = (
        work["invoice"].isna()
        | (work["invoice"] == "")
        | (work["invoice"].str.lower() == "nan")
        | work["invoice"].str.upper().str.startswith("C")
        | work["invoice"].str.upper().str.startswith("A")
    )
    work = work[~invalid_invoice_mask]
    cancelled_or_invalid_invoices_removed = before_inv - len(work)

    # 3. Missing description / stock_code handling
    before_desc = len(work)
    work = work[work["description"].notna() & work["stock_code"].notna()]
    work["description"] = work["description"].astype(str).map(_clean_product_name)
    work["stock_code"] = work["stock_code"].astype(str).str.strip().str.upper()
    work = work[(work["description"] != "") & (work["description"] != "NAN") & (~work["description"].str.startswith("?"))]
    missing_product_rows_removed = before_desc - len(work)

    # 4. Remove non-product administrative StockCodes
    before_nonprod = len(work)
    non_prod_mask = (
        work["stock_code"].isin(NON_PRODUCT_CODES)
        | work["stock_code"].str.startswith("TEST")
        | work["stock_code"].str.startswith("BANK")
        | work["stock_code"].str.startswith("DCGS")
        | work["description"].isin({"MANUAL", "POSTAGE", "DOTCOM POSTAGE", "DISCOUNT", "SAMPLES", "ADJUST BAD DEBT"})
    )
    work = work[~non_prod_mask]
    non_product_rows_removed = before_nonprod - len(work)

    # 5. Quantity & Price validation and numeric conversion
    work["quantity"] = pd.to_numeric(work["quantity"], errors="coerce")
    work["price"] = pd.to_numeric(work["price"], errors="coerce")

    before_qty = len(work)
    work = work[work["quantity"].notna() & (work["quantity"] > 0)]
    negative_or_invalid_qty_removed = before_qty - len(work)

    before_price = len(work)
    work = work[work["price"].notna() & (work["price"] > 0)]
    invalid_price_removed = before_price - len(work)

    # Cap extreme anomalous single-line data-entry errors (> 99.95% qty if unrealistic like 80995 cancelled pairs)
    # Keep genuine bulk orders up to 5,000 units while removing outlier artifacts if present
    before_outlier = len(work)
    work = work[(work["quantity"] <= 5000) & (work["price"] <= 5000)]
    extreme_outlier_removed = before_outlier - len(work)

    # 6. Date standardization
    work["invoice_date"] = pd.to_datetime(work["invoice_date"], errors="coerce")
    before_date = len(work)
    work = work[work["invoice_date"].notna()]
    invalid_date_removed = before_date - len(work)

    # 7. Customer ID handling (preserve guest transactions cleanly for basket analysis)
    if "customer_id" in work.columns:
        work["customer_id"] = work["customer_id"].apply(
            lambda x: str(int(float(x))) if pd.notna(x) and str(x).strip() not in ("", "nan", "None") else "GUEST"
        )
    else:
        work["customer_id"] = "GUEST"

    if "country" in work.columns:
        work["country"] = work["country"].fillna("Unknown").astype(str).str.strip()
    else:
        work["country"] = "Unknown"

    # 8. Canonicalize StockCode -> single clean Description (most frequent description for that code)
    canonical_map = (
        work.groupby("stock_code")["description"]
        .agg(lambda s: s.value_counts().index[0])
        .to_dict()
    )
    work["description"] = work["stock_code"].map(canonical_map)

    # 9. Category assignment & Feature Engineering
    if "category" not in work.columns or work["category"].isna().all():
        desc_cat_map = {d: _infer_category(d) for d in work["description"].unique()}
        work["category"] = work["description"].map(desc_cat_map)
    else:
        work["category"] = work["category"].fillna("General Merchandise").astype(str)

    work["quantity"] = work["quantity"].astype(int)
    work["price"] = work["price"].astype(float).round(2)
    work["revenue"] = (work["quantity"] * work["price"]).round(2)
    work["year"] = work["invoice_date"].dt.year.astype(int)
    work["month"] = work["invoice_date"].dt.month.astype(int)
    work["year_month"] = work["invoice_date"].dt.to_period("M").astype(str)
    work["quarter"] = work["invoice_date"].dt.quarter.astype(int)
    work["day_of_week"] = work["invoice_date"].dt.dayofweek.astype(int)
    work["hour"] = work["invoice_date"].dt.hour.astype(int)
    work["is_weekend"] = work["day_of_week"].isin([5, 6]).astype(int)
    work["season"] = work["month"].map(_get_season)

    # Build standardized Product Catalog
    catalog = (
        work.groupby(["stock_code", "description", "category"], as_index=False)
        .agg(
            avg_price=("price", "mean"),
            median_price=("price", "median"),
            total_quantity=("quantity", "sum"),
            total_revenue=("revenue", "sum"),
            transaction_count=("invoice", "nunique"),
        )
        .sort_values("transaction_count", ascending=False)
        .reset_index(drop=True)
    )
    catalog["avg_price"] = catalog["avg_price"].round(2)
    catalog["median_price"] = catalog["median_price"].round(2)
    catalog["total_revenue"] = catalog["total_revenue"].round(2)
    catalog["popularity_rank"] = np.arange(1, len(catalog) + 1)

    # Save cleaned outputs
    work.to_parquet(CLEANED_PARQUET, index=False)
    work.to_csv(CLEANED_CSV, index=False)
    catalog.to_csv(PRODUCT_CATALOG_CSV, index=False)
    catalog.to_json(PRODUCT_CATALOG_JSON, orient="records", indent=2)

    report = {
        "raw_rows": raw_rows,
        "cleaned_rows": int(len(work)),
        "retention_pct": round(len(work) / max(raw_rows, 1) * 100, 2),
        "steps": {
            "duplicates_removed": int(duplicates_removed),
            "cancelled_or_invalid_invoices_removed": int(cancelled_or_invalid_invoices_removed),
            "missing_product_rows_removed": int(missing_product_rows_removed),
            "non_product_rows_removed": int(non_product_rows_removed),
            "negative_or_invalid_qty_removed": int(negative_or_invalid_qty_removed),
            "invalid_price_removed": int(invalid_price_removed),
            "extreme_outlier_removed": int(extreme_outlier_removed),
            "invalid_date_removed": int(invalid_date_removed),
        },
        "cleaned_summary": {
            "unique_transactions": int(work["invoice"].nunique()),
            "unique_products": int(catalog.shape[0]),
            "unique_customers_excluding_guest": int(work.loc[work["customer_id"] != "GUEST", "customer_id"].nunique()),
            "guest_rows": int((work["customer_id"] == "GUEST").sum()),
            "total_revenue": round(float(work["revenue"].sum()), 2),
            "total_units": int(work["quantity"].sum()),
            "avg_basket_size": round(float(work.groupby("invoice")["stock_code"].nunique().mean()), 2),
            "avg_order_value": round(float(work.groupby("invoice")["revenue"].sum().mean()), 2),
        },
        "files": {
            "cleaned_parquet": str(CLEANED_PARQUET),
            "cleaned_csv": str(CLEANED_CSV),
            "product_catalog_csv": str(PRODUCT_CATALOG_CSV),
            "product_catalog_json": str(PRODUCT_CATALOG_JSON),
        },
    }

    (PROCESSED_DIR / "preprocessing_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    md = [
        "# Data Preprocessing Report",
        "",
        f"- **Raw Rows:** {raw_rows:,}",
        f"- **Cleaned Rows:** {len(work):,} ({report['retention_pct']}% retained)",
        f"- **Duplicates Removed:** {duplicates_removed:,}",
        f"- **Cancelled/Invalid Invoices Removed:** {cancelled_or_invalid_invoices_removed:,}",
        f"- **Missing Descriptions/Codes Removed:** {missing_product_rows_removed:,}",
        f"- **Non-Product Codes Removed:** {non_product_rows_removed:,}",
        f"- **Negative/Zero Quantity Removed:** {negative_or_invalid_qty_removed:,}",
        f"- **Zero/Negative Price Removed:** {invalid_price_removed:,}",
        f"- **Extreme Outliers Removed:** {extreme_outlier_removed:,}",
        "",
        "## Cleaned Dataset Summary",
        f"- **Unique Transactions:** {report['cleaned_summary']['unique_transactions']:,}",
        f"- **Unique Standardized Products:** {report['cleaned_summary']['unique_products']:,}",
        f"- **Total Revenue:** {report['cleaned_summary']['total_revenue']:,.2f}",
        f"- **Average Basket Size (distinct items/order):** {report['cleaned_summary']['avg_basket_size']}",
        f"- **Average Order Value:** {report['cleaned_summary']['avg_order_value']:,.2f}",
    ]
    (PROCESSED_DIR / "preprocessing_report.md").write_text("\n".join(md), encoding="utf-8")

    return work, catalog, report
