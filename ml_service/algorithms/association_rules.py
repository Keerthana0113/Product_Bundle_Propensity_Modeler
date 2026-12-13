from typing import Dict, List, Tuple
import joblib
import numpy as np
import pandas as pd
from mlxtend.frequent_patterns import association_rules

from app.config import MODELS_DIR, REPORTS_DIR


ASSOCIATION_RULES_CSV = REPORTS_DIR / "association_rules.csv"
FP_ARTIFACTS_PATH = MODELS_DIR / "fp_growth_artifacts.joblib"


def generate_and_save_rules(
    freq_items: pd.DataFrame,
    code_to_meta: Dict[str, Dict],
    min_confidence: float = 0.25,
    total_transactions: int = 1,
) -> Tuple[pd.DataFrame, Dict]:
    """
    Generate, enrich, and rank association rules from FP-Growth frequent itemsets.
    Computes Support, Confidence, Lift, Leverage, and Conviction.
    """
    multi_exists = (freq_items["length"] >= 2).any() if not freq_items.empty else False
    if freq_items.empty or not multi_exists:
        empty_cols = [
            "rule_id", "antecedent_codes", "consequent_codes",
            "antecedent_names", "consequent_names", "support",
            "confidence", "lift", "leverage", "conviction",
            "rule_strength_score", "estimated_co_occurrences",
        ]
        empty_df = pd.DataFrame(columns=empty_cols)
        empty_df.to_csv(ASSOCIATION_RULES_CSV, index=False)
        return empty_df, {"avg_confidence": 0.0, "avg_lift": 0.0, "max_lift": 0.0}

    rules = association_rules(freq_items, metric="confidence", min_threshold=min_confidence)
    if rules.empty:
        # Relax confidence if too strict so caller gets meaningful rules
        rules = association_rules(freq_items, metric="confidence", min_threshold=max(0.1, min_confidence * 0.5))

    if rules.empty:
        empty_df = pd.DataFrame(columns=[
            "rule_id", "antecedent_codes", "consequent_codes",
            "antecedent_names", "consequent_names", "support",
            "confidence", "lift", "leverage", "conviction",
            "rule_strength_score", "estimated_co_occurrences",
        ])
        empty_df.to_csv(ASSOCIATION_RULES_CSV, index=False)
        return empty_df, {"avg_confidence": 0.0, "avg_lift": 0.0, "max_lift": 0.0}

    rules = rules.copy()
    rules["antecedent_list"] = rules["antecedents"].apply(lambda s: sorted(list(s)))
    rules["consequent_list"] = rules["consequents"].apply(lambda s: sorted(list(s)))
    rules["antecedent_codes"] = rules["antecedent_list"].apply(lambda l: " | ".join(l))
    rules["consequent_codes"] = rules["consequent_list"].apply(lambda l: " | ".join(l))
    rules["antecedent_names"] = rules["antecedent_list"].apply(
        lambda l: " + ".join(code_to_meta.get(c, {}).get("description", c) for c in l)
    )
    rules["consequent_names"] = rules["consequent_list"].apply(
        lambda l: " + ".join(code_to_meta.get(c, {}).get("description", c) for c in l)
    )

    # Clean infinite conviction values for JSON/CSV serialization
    rules["conviction"] = rules["conviction"].replace([np.inf, -np.inf], 999.0).fillna(1.0)
    for col in ["support", "confidence", "lift", "leverage", "conviction"]:
        rules[col] = rules[col].astype(float).round(6)

    # Composite association strength score (normalized lift + confidence + support)
    lift_norm = (rules["lift"] / max(float(rules["lift"].max()), 1.0)).clip(0, 1)
    conf_norm = rules["confidence"].clip(0, 1)
    supp_norm = (rules["support"] / max(float(rules["support"].max()), 1e-6)).clip(0, 1)
    rules["rule_strength_score"] = (0.45 * lift_norm + 0.40 * conf_norm + 0.15 * supp_norm).round(4)
    rules["estimated_co_occurrences"] = (rules["support"] * total_transactions).round().astype(int)

    rules = rules.sort_values(["rule_strength_score", "lift", "confidence"], ascending=False).reset_index(drop=True)
    rules["rule_id"] = [f"RULE_{i+1:04d}" for i in range(len(rules))]

    export_cols = [
        "rule_id", "antecedent_codes", "consequent_codes",
        "antecedent_names", "consequent_names", "support",
        "confidence", "lift", "leverage", "conviction",
        "rule_strength_score", "estimated_co_occurrences",
    ]
    rules[export_cols].to_csv(ASSOCIATION_RULES_CSV, index=False)

    summary = {
        "avg_support": round(float(rules["support"].mean()), 5),
        "avg_confidence": round(float(rules["confidence"].mean()), 4),
        "avg_lift": round(float(rules["lift"].mean()), 4),
        "max_lift": round(float(rules["lift"].max()), 4),
    }
    return rules[export_cols + ["antecedent_list", "consequent_list"]], summary


def load_fp_artifacts() -> Dict:
    if not FP_ARTIFACTS_PATH.exists():
        raise FileNotFoundError("FP-Growth artifacts not found. Run FP-Growth first.")
    return joblib.load(FP_ARTIFACTS_PATH)


def get_rules_for_product(stock_code: str, top_k: int = 10) -> List[Dict]:
    """
    Find association rules where the selected product appears in the antecedent,
    prioritizing single-antecedent rules triggered by this product alone, and clearly
    marking any multi-antecedent rules with `required_co_antecedents` so the UI
    never presents an (A + B -> C) rule as triggered by A alone.
    """
    artifacts = load_fp_artifacts()
    rules_df: pd.DataFrame = artifacts["rules_df"]
    if rules_df.empty:
        return []

    target = str(stock_code).strip().upper()
    matched = rules_df[rules_df["antecedent_list"].apply(lambda lst: target in lst)].copy()
    if matched.empty:
        return []

    matched["is_single_antecedent"] = matched["antecedent_list"].apply(lambda lst: len(lst) == 1)
    matched = matched.sort_values(
        ["is_single_antecedent", "rule_strength_score", "lift", "confidence"],
        ascending=[False, False, False, False],
    )

    results = []
    for _, row in matched.head(top_k * 2).iterrows():
        consequent_codes = [c for c in row["consequent_list"] if c != target]
        if not consequent_codes:
            continue
        co_antecedents = [c for c in row["antecedent_list"] if c != target]
        results.append({
            "rule_id": row["rule_id"],
            "antecedent_codes": row["antecedent_list"],
            "consequent_codes": consequent_codes,
            "required_co_antecedents": co_antecedents,
            "is_single_antecedent": len(co_antecedents) == 0,
            "antecedent_names": row["antecedent_names"],
            "consequent_names": row["consequent_names"],
            "support": float(row["support"]),
            "confidence": float(row["confidence"]),
            "lift": float(row["lift"]),
            "leverage": float(row["leverage"]),
            "conviction": float(row["conviction"]),
            "rule_strength_score": float(row["rule_strength_score"]),
            "estimated_co_occurrences": int(row["estimated_co_occurrences"]),
        })
        if len(results) >= top_k:
            break
    return results
