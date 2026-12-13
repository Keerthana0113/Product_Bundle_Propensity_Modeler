import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import joblib
import numpy as np
import pandas as pd
from mlxtend.frequent_patterns import fpgrowth
from mlxtend.preprocessing import TransactionEncoder

from app.config import CLEANED_PARQUET, MODELS_DIR, PRODUCT_CATALOG_CSV, REPORTS_DIR


FP_ARTIFACTS_PATH = MODELS_DIR / "fp_growth_artifacts.joblib"
FREQUENT_ITEMSETS_CSV = REPORTS_DIR / "frequent_itemsets.csv"
FP_REPORT_JSON = REPORTS_DIR / "fp_growth_report.json"


def build_transaction_baskets(
    df: pd.DataFrame,
    min_support: float,
    max_items_for_matrix: int = 1200,
) -> Tuple[pd.DataFrame, int, int]:
    """
    Convert cleaned transactions into a one-hot encoded transaction-product matrix.
    Uses anti-monotonicity pre-filtering: any item appearing in fewer than
    `min_support * total_transactions` baskets cannot be part of any frequent itemset.
    """
    tx_items = df.groupby("invoice")["stock_code"].apply(lambda s: list(dict.fromkeys(s.astype(str))))
    total_transactions = int(len(tx_items))

    # Count item transaction frequency
    item_counts = df.groupby("stock_code")["invoice"].nunique()
    min_count = max(2, int(np.floor(min_support * total_transactions)))
    eligible_items = (
        item_counts[item_counts >= min_count]
        .sort_values(ascending=False)
        .head(max_items_for_matrix)
        .index.tolist()
    )

    if not eligible_items:
        # Fallback to top 200 items if threshold is very strict
        eligible_items = item_counts.sort_values(ascending=False).head(200).index.tolist()

    eligible_set = set(eligible_items)
    filtered_baskets: List[List[str]] = []
    for items in tx_items:
        kept = [i for i in items if i in eligible_set]
        if kept:
            filtered_baskets.append(kept)

    te = TransactionEncoder()
    te_ary = te.fit(filtered_baskets).transform(filtered_baskets, sparse=True)
    sparse_df = pd.DataFrame.sparse.from_spmatrix(te_ary, columns=te.columns_)

    # Convert to compact bool DataFrame only on the eligible columns for maximum mlxtend speed
    # Scale support relative to total_transactions so reported support is exact against all baskets
    return sparse_df, total_transactions, len(filtered_baskets)


def run_fpgrowth_pipeline(
    min_support: float = 0.01,
    min_confidence: float = 0.25,
    max_len: int = 4,
) -> Dict:
    """
    Execute FP-Growth frequent itemset mining and association rule extraction
    on cleaned transactions, saving CSVs, report JSON, and Joblib artifacts.
    """
    if not CLEANED_PARQUET.exists():
        raise FileNotFoundError("Cleaned dataset not found. Run preprocessing first.")

    df = pd.read_parquet(CLEANED_PARQUET)
    catalog = pd.read_csv(PRODUCT_CATALOG_CSV) if PRODUCT_CATALOG_CSV.exists() else pd.DataFrame()
    code_to_meta = {}
    if not catalog.empty:
        for _, row in catalog.iterrows():
            code_to_meta[str(row["stock_code"])] = {
                "description": str(row["description"]),
                "category": str(row.get("category", "General Merchandise")),
                "avg_price": float(row.get("avg_price", 0.0)),
                "median_price": float(row.get("median_price", 0.0)),
                "transaction_count": int(row.get("transaction_count", 0)),
            }

    basket_df, total_tx, non_empty_tx = build_transaction_baskets(df, min_support=min_support)
    # Adjust support threshold for the non-empty filtered subset so true global support >= min_support
    adjusted_support = min(0.99, max(0.001, min_support * (total_tx / max(non_empty_tx, 1))))

    freq_items = fpgrowth(
        basket_df,
        min_support=adjusted_support,
        use_colnames=True,
        max_len=max_len,
    )

    if freq_items.empty:
        # Relax slightly if user chose a very high support
        adjusted_support = max(0.003, adjusted_support * 0.5)
        freq_items = fpgrowth(
            basket_df,
            min_support=adjusted_support,
            use_colnames=True,
            max_len=max_len,
        )

    # Rescale support back to total_tx denominator
    freq_items = freq_items.copy()
    freq_items["support"] = (freq_items["support"] * (non_empty_tx / max(total_tx, 1))).round(6)
    freq_items["length"] = freq_items["itemsets"].apply(len)
    freq_items = freq_items.sort_values(["support", "length"], ascending=[False, False]).reset_index(drop=True)

    # Export readable frequent itemsets CSV
    readable_itemsets = pd.DataFrame({
        "itemset_codes": freq_items["itemsets"].apply(lambda s: " | ".join(sorted(list(s)))),
        "itemset_names": freq_items["itemsets"].apply(
            lambda s: " + ".join(code_to_meta.get(c, {}).get("description", c) for c in sorted(list(s)))
        ),
        "length": freq_items["length"],
        "support": freq_items["support"],
        "estimated_transactions": (freq_items["support"] * total_tx).round().astype(int),
    })
    readable_itemsets.to_csv(FREQUENT_ITEMSETS_CSV, index=False)

    from algorithms.association_rules import generate_and_save_rules
    rules_df, rules_summary = generate_and_save_rules(
        freq_items=freq_items,
        code_to_meta=code_to_meta,
        min_confidence=min_confidence,
        total_transactions=total_tx,
    )

    artifacts = {
        "min_support": float(min_support),
        "min_confidence": float(min_confidence),
        "max_len": int(max_len),
        "total_transactions": total_tx,
        "frequent_itemsets": freq_items,
        "rules_df": rules_df,
        "code_to_meta": code_to_meta,
    }
    joblib.dump(artifacts, FP_ARTIFACTS_PATH)

    report = {
        "min_support": float(min_support),
        "min_confidence": float(min_confidence),
        "max_len": int(max_len),
        "total_transactions": total_tx,
        "matrix_columns": int(basket_df.shape[1]),
        "frequent_itemsets_count": int(len(freq_items)),
        "multi_itemsets_count": int((freq_items["length"] >= 2).sum()),
        "association_rules_count": int(len(rules_df)),
        "rules_summary": rules_summary,
        "top_itemsets": readable_itemsets[readable_itemsets["length"] >= 2].head(15).to_dict(orient="records"),
    }
    FP_REPORT_JSON.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report
