from datetime import datetime
from typing import Dict, List
import joblib
import numpy as np
import pandas as pd

from app.config import MODELS_DIR, PREDICTIONS_DIR, REPORTS_DIR
from algorithms.association_rules import get_rules_for_product, load_fp_artifacts


REGRESSION_MODEL_PATH = MODELS_DIR / "regression_model.joblib"
PREDICTIONS_CSV = PREDICTIONS_DIR / "bundle_predictions.csv"


def load_regression_model() -> Dict:
    if not REGRESSION_MODEL_PATH.exists():
        raise FileNotFoundError("Trained Linear Regression model not found. Train the model first.")
    return joblib.load(REGRESSION_MODEL_PATH)


def _score_rule_row(
    items: List[str],
    support: float,
    confidence: float,
    lift: float,
    item_stats: Dict,
    code_to_meta: Dict,
    pipeline,
    feature_columns: List[str],
    target_month: int,
) -> float:
    prices = [
        item_stats.get(c, {}).get("median_price", code_to_meta.get(c, {}).get("median_price", 2.5))
        for c in items
    ]
    qtys = [item_stats.get(c, {}).get("mean_qty", 4.0) for c in items]
    pops = [
        item_stats.get(c, {}).get("orders", code_to_meta.get(c, {}).get("transaction_count", 20))
        for c in items
    ]
    row = pd.DataFrame([{
        "bundle_unit_price_sum": float(sum(prices)),
        "avg_item_price": float(np.mean(prices)),
        "bundle_size": len(items),
        "avg_item_popularity": float(np.mean(pops)),
        "prior_avg_bundle_qty": float(sum(qtys)),
        "prior_expected_revenue_proxy": float(sum(p * q for p, q in zip(prices, qtys))),
        "rule_support": float(support),
        "rule_confidence": float(confidence),
        "rule_lift": float(lift),
        "month": target_month,
        "is_peak_season": 1 if target_month in (10, 11, 12) else 0,
    }])[feature_columns]
    pred = float(pipeline.predict(row)[0])
    return round(max(0.0, pred), 2)


def generate_all_rule_predictions(save_csv: bool = True) -> pd.DataFrame:
    fp_artifacts = load_fp_artifacts()
    reg_artifacts = load_regression_model()
    rules_df: pd.DataFrame = fp_artifacts["rules_df"]
    code_to_meta: Dict = fp_artifacts.get("code_to_meta", {})
    item_stats: Dict = reg_artifacts.get("item_baseline_stats", {})
    pipeline = reg_artifacts["pipeline"]
    feature_columns: List[str] = reg_artifacts["feature_columns"]

    if rules_df.empty:
        return pd.DataFrame()

    current_month = datetime.now().month
    rows = []
    for _, r in rules_df.iterrows():
        items = list(dict.fromkeys(r["antecedent_list"] + r["consequent_list"]))
        pred_rev = _score_rule_row(
            items=items,
            support=float(r["support"]),
            confidence=float(r["confidence"]),
            lift=float(r["lift"]),
            item_stats=item_stats,
            code_to_meta=code_to_meta,
            pipeline=pipeline,
            feature_columns=feature_columns,
            target_month=current_month,
        )
        rows.append({
            "rule_id": r["rule_id"],
            "antecedent_codes": r["antecedent_codes"],
            "consequent_codes": r["consequent_codes"],
            "antecedent_names": r["antecedent_names"],
            "consequent_names": r["consequent_names"],
            "bundle_size": len(items),
            "support": float(r["support"]),
            "confidence": float(r["confidence"]),
            "lift": float(r["lift"]),
            "rule_strength_score": float(r["rule_strength_score"]),
            "predicted_bundle_revenue": pred_rev,
        })

    out = pd.DataFrame(rows)
    if not out.empty:
        max_rev = max(float(out["predicted_bundle_revenue"].max()), 1.0)
        rev_norm = (out["predicted_bundle_revenue"] / max_rev).clip(0, 1)
        out["combined_bundle_score"] = (0.65 * out["rule_strength_score"] + 0.35 * rev_norm).round(4)
        out = out.sort_values(["combined_bundle_score", "predicted_bundle_revenue"], ascending=False).reset_index(drop=True)

    if save_csv:
        out.to_csv(PREDICTIONS_CSV, index=False)
    return out


def recommend_bundles_for_product(stock_code: str, top_k: int = 5) -> Dict:
    """
    Combine FP-Growth association rules with Linear Regression revenue predictions
    to rank optimal complementary bundles for a selected product.
    Ranking formula:
      combined_bundle_score = 0.65 * rule_strength_score + 0.35 * normalized_predicted_revenue
    """
    fp_artifacts = load_fp_artifacts()
    code_to_meta: Dict = fp_artifacts.get("code_to_meta", {})
    rules = get_rules_for_product(stock_code, top_k=20)

    has_reg = REGRESSION_MODEL_PATH.exists()
    reg_artifacts = load_regression_model() if has_reg else None
    current_month = datetime.now().month

    target = str(stock_code).strip().upper()
    target_meta = code_to_meta.get(target, {"description": target, "avg_price": 0.0, "category": "General Merchandise"})

    if not rules:
        return {
            "selected_product": {"stock_code": target, **target_meta},
            "bundles": [],
            "ranking_methodology": "FP-Growth association strength (65%) + Linear Regression predicted revenue (35%).",
            "message": "No FP-Growth association rules met the current support/confidence threshold for this product.",
        }

    candidates = []
    seen_consequents = set()
    for r in rules:
        cons_tuple = tuple(sorted(r["consequent_codes"]))
        if cons_tuple in seen_consequents:
            continue
        seen_consequents.add(cons_tuple)

        full_items = list(dict.fromkeys([target] + r.get("required_co_antecedents", []) + r["consequent_codes"]))
        pred_rev = 0.0
        if reg_artifacts is not None:
            pred_rev = _score_rule_row(
                items=full_items,
                support=r["support"],
                confidence=r["confidence"],
                lift=r["lift"],
                item_stats=reg_artifacts.get("item_baseline_stats", {}),
                code_to_meta=code_to_meta,
                pipeline=reg_artifacts["pipeline"],
                feature_columns=reg_artifacts["feature_columns"],
                target_month=current_month,
            )

        consequent_items = []
        for c in r["consequent_codes"]:
            m = code_to_meta.get(c, {})
            consequent_items.append({
                "stock_code": c,
                "name": m.get("description", c),
                "category": m.get("category", "General Merchandise"),
                "price": float(m.get("avg_price", 0.0)),
                "transaction_count": int(m.get("transaction_count", 0)),
            })

        co_antecedent_items = []
        for c in r.get("required_co_antecedents", []):
            m = code_to_meta.get(c, {})
            co_antecedent_items.append({
                "stock_code": c,
                "name": m.get("description", c),
                "category": m.get("category", "General Merchandise"),
                "price": float(m.get("avg_price", 0.0)),
                "transaction_count": int(m.get("transaction_count", 0)),
            })

        individual_total = (
            float(target_meta.get("avg_price", 0.0))
            + sum(i["price"] for i in co_antecedent_items)
            + sum(i["price"] for i in consequent_items)
        )
        candidates.append({
            "rule_id": r["rule_id"],
            "selected_product_code": target,
            "is_single_antecedent": r.get("is_single_antecedent", True),
            "antecedent_codes": r.get("antecedent_codes", [target]),
            "antecedent_names": r.get("antecedent_names", target_meta.get("description", target)),
            "required_co_antecedents": co_antecedent_items,
            "recommended_items": consequent_items,
            "support": r["support"],
            "confidence": r["confidence"],
            "lift": r["lift"],
            "leverage": r["leverage"],
            "conviction": r["conviction"],
            "estimated_co_occurrences": r["estimated_co_occurrences"],
            "rule_strength_score": r["rule_strength_score"],
            "predicted_bundle_revenue": pred_rev,
            "individual_total_price": round(individual_total, 2),
        })

    max_pred = max((c["predicted_bundle_revenue"] for c in candidates), default=1.0) or 1.0
    for c in candidates:
        rev_norm = c["predicted_bundle_revenue"] / max_pred
        c["combined_bundle_score"] = round(0.65 * c["rule_strength_score"] + 0.35 * rev_norm, 4)

    candidates.sort(
        key=lambda x: (x["is_single_antecedent"], x["combined_bundle_score"], x["lift"], x["confidence"]),
        reverse=True,
    )
    return {
        "selected_product": {"stock_code": target, **target_meta},
        "bundles": candidates[:top_k],
        "ranking_methodology": "Combined Score = 65% FP-Growth Association Strength (Lift/Confidence/Support) + 35% Linear Regression Predicted Bundle Revenue.",
    }
