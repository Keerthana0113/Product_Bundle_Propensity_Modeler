import json
from typing import Dict, List
import pandas as pd

from app.config import (
    EXPLORATION_DIR,
    PROCESSED_DIR,
    PRODUCT_CATALOG_CSV,
    REPORTS_DIR,
)


def build_knowledge_documents() -> List[Dict]:
    """
    Create structured, factual RAG knowledge base documents from:
    - Product catalog metadata
    - FP-Growth frequent itemsets & association rules
    - Linear Regression predictions & evaluation metrics
    - EDA & preprocessing reports
    """
    docs: List[Dict] = []

    # 1. Dataset & EDA Overview
    eda_path = EXPLORATION_DIR / "eda_report.json"
    if eda_path.exists():
        eda = json.loads(eda_path.read_text(encoding="utf-8"))
        ent = eda.get("entities", {})
        shape = eda.get("shape", {})
        docs.append({
            "doc_id": "dataset_eda_summary",
            "doc_type": "eda_summary",
            "stock_codes": [],
            "title": f"Dataset EDA Summary: {eda.get('file_name', 'Retail Dataset')}",
            "content": (
                f"Dataset {eda.get('file_name')} ({eda.get('file_format')}) contains "
                f"{shape.get('rows', 0):,} raw rows and {shape.get('columns', 0)} columns. "
                f"It spans {ent.get('date_range', {}).get('start')} to {ent.get('date_range', {}).get('end')}, "
                f"covering {ent.get('unique_stock_codes', 0):,} unique stock codes, "
                f"{ent.get('unique_transactions', 0):,} unique transactions, and "
                f"{ent.get('unique_customers', 0):,} unique customers."
            ),
            "metadata": {"rows": shape.get("rows", 0), "transactions": ent.get("unique_transactions", 0)},
        })

    # 2. Preprocessing summary
    prep_path = PROCESSED_DIR / "preprocessing_report.json"
    if prep_path.exists():
        prep = json.loads(prep_path.read_text(encoding="utf-8"))
        cs = prep.get("cleaned_summary", {})
        docs.append({
            "doc_id": "preprocessing_summary",
            "doc_type": "preprocessing_summary",
            "stock_codes": [],
            "title": "Data Cleaning & Preparation Summary",
            "content": (
                f"After removing duplicates, cancelled invoices, missing descriptions, non-product codes, "
                f"and invalid quantities/prices, {prep.get('cleaned_rows', 0):,} clean rows remain "
                f"({prep.get('retention_pct', 0)}% retained) across {cs.get('unique_transactions', 0):,} valid transactions "
                f"and {cs.get('unique_products', 0):,} standardized products. Total cleaned revenue is "
                f"{cs.get('total_revenue', 0):,.2f} with average order value {cs.get('avg_order_value', 0):,.2f} "
                f"and average basket size {cs.get('avg_basket_size', 0)} items."
            ),
            "metadata": cs,
        })

    # 3. ML Evaluation Summary
    eval_path = REPORTS_DIR / "evaluation_metrics.json"
    if eval_path.exists():
        ev = json.loads(eval_path.read_text(encoding="utf-8"))
        docs.append({
            "doc_id": "ml_regression_evaluation",
            "doc_type": "ml_evaluation",
            "stock_codes": [],
            "title": "Linear Regression Bundle Revenue Model Evaluation",
            "content": (
                f"The {ev.get('model_type')} predicts {ev.get('target_variable')}. "
                f"Evaluated on {ev.get('test_samples', 0)} out-of-sample bundle cohorts, it achieved "
                f"MAE = {ev.get('mae', 0):.4f}, MSE = {ev.get('mse', 0):.4f}, "
                f"RMSE = {ev.get('rmse', 0):.4f}, and R2 = {ev.get('r2_score', 0):.4f}."
            ),
            "metadata": {k: ev.get(k) for k in ["mae", "mse", "rmse", "r2_score", "train_samples", "test_samples"]},
        })

    # 4. Product Catalog Docs (top 1500 products by transaction count)
    if PRODUCT_CATALOG_CSV.exists():
        cat = pd.read_csv(PRODUCT_CATALOG_CSV).head(1500)
        for _, row in cat.iterrows():
            code = str(row["stock_code"])
            name = str(row["description"])
            category = str(row.get("category", "General Merchandise"))
            docs.append({
                "doc_id": f"prod_{code}",
                "doc_type": "product",
                "stock_codes": [code],
                "title": f"Product {name} ({code})",
                "content": (
                    f"Product {name} (StockCode {code}) belongs to category '{category}'. "
                    f"Average unit price is {row['avg_price']:.2f} (median {row['median_price']:.2f}). "
                    f"Purchased across {int(row['transaction_count']):,} transactions totaling "
                    f"{int(row['total_quantity']):,} units and {row['total_revenue']:,.2f} historical revenue "
                    f"(popularity rank #{int(row['popularity_rank'])})."
                ),
                "metadata": {
                    "stock_code": code,
                    "name": name,
                    "category": category,
                    "avg_price": float(row["avg_price"]),
                    "transaction_count": int(row["transaction_count"]),
                    "total_revenue": float(row["total_revenue"]),
                },
            })

    # 5. Association Rules + Predicted Revenue Docs
    rules_path = REPORTS_DIR / "association_rules.csv"
    preds_path = PROCESSED_DIR.parent / "predictions" / "bundle_predictions.csv"
    pred_map: Dict[str, float] = {}
    if preds_path.exists():
        pdf = pd.read_csv(preds_path)
        for _, pr in pdf.iterrows():
            pred_map[str(pr["rule_id"])] = float(pr["predicted_bundle_revenue"])

    if rules_path.exists():
        rdf = pd.read_csv(rules_path)
        for _, r in rdf.iterrows():
            rid = str(r["rule_id"])
            ant_codes = [c.strip() for c in str(r["antecedent_codes"]).split("|") if c.strip()]
            con_codes = [c.strip() for c in str(r["consequent_codes"]).split("|") if c.strip()]
            pred_rev = pred_map.get(rid)
            pred_str = f" ML predicted expected bundle revenue per order is {pred_rev:.2f}." if pred_rev is not None else ""
            docs.append({
                "doc_id": f"rule_{rid}",
                "doc_type": "association_rule",
                "stock_codes": list(dict.fromkeys(ant_codes + con_codes)),
                "title": f"Association Rule {rid}: {r['antecedent_names']} -> {r['consequent_names']}",
                "content": (
                    f"Customers buying {r['antecedent_names']} ({r['antecedent_codes']}) frequently also purchase "
                    f"{r['consequent_names']} ({r['consequent_codes']}). "
                    f"Observed in approximately {int(r['estimated_co_occurrences']):,} historical transactions. "
                    f"Support = {r['support']:.4f}, Confidence = {r['confidence']:.4f} ({r['confidence']*100:.1f}%), "
                    f"Lift = {r['lift']:.2f}x, Leverage = {r['leverage']:.5f}, Conviction = {r['conviction']:.2f}.{pred_str}"
                ),
                "metadata": {
                    "rule_id": rid,
                    "antecedent_codes": ant_codes,
                    "consequent_codes": con_codes,
                    "antecedent_names": str(r["antecedent_names"]),
                    "consequent_names": str(r["consequent_names"]),
                    "support": float(r["support"]),
                    "confidence": float(r["confidence"]),
                    "lift": float(r["lift"]),
                    "leverage": float(r["leverage"]),
                    "conviction": float(r["conviction"]),
                    "estimated_co_occurrences": int(r["estimated_co_occurrences"]),
                    "predicted_bundle_revenue": pred_rev,
                },
            })

    return docs
