import json
from typing import Dict, List
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from app.config import CLEANED_PARQUET, MODELS_DIR, PREDICTIONS_DIR, REPORTS_DIR
from algorithms.association_rules import load_fp_artifacts


REGRESSION_MODEL_PATH = MODELS_DIR / "regression_model.joblib"
FEATURE_CONFIG_PATH = MODELS_DIR / "feature_config.json"
EVALUATION_METRICS_PATH = REPORTS_DIR / "evaluation_metrics.json"
EVALUATION_REPORT_MD = REPORTS_DIR / "evaluation_report.md"
PREDICTIONS_CSV = PREDICTIONS_DIR / "bundle_predictions.csv"

FEATURE_COLUMNS: List[str] = [
    "bundle_unit_price_sum",
    "avg_item_price",
    "bundle_size",
    "avg_item_popularity",
    "prior_avg_bundle_qty",
    "prior_expected_revenue_proxy",
    "rule_support",
    "rule_confidence",
    "rule_lift",
    "month",
    "is_peak_season",
]


def _build_leak_free_bundle_dataset(df: pd.DataFrame, rules_df: pd.DataFrame) -> pd.DataFrame:
    """
    Construct a leak-free supervised dataset for predicting expected bundle revenue.
    - Historical Window (first 50% of invoices chronologically): computes baseline
      product prices, popularities, and mean item quantities.
    - Evaluation Window (second 50% of invoices chronologically): observes actual
      bundle revenue per (bundle, year_month) cohort.
    """
    work = df.copy()
    work["invoice_date"] = pd.to_datetime(work["invoice_date"])
    invoice_dates = work.groupby("invoice")["invoice_date"].min().sort_values()
    split_idx = int(len(invoice_dates) * 0.5)
    cutoff_date = invoice_dates.iloc[split_idx]

    hist_df = work[work["invoice_date"] <= cutoff_date]
    obs_df = work[work["invoice_date"] > cutoff_date]

    if hist_df.empty or obs_df.empty:
        hist_df = work
        obs_df = work

    # Baseline item stats strictly from Historical Window
    item_stats = (
        hist_df.groupby("stock_code")
        .agg(
            hist_median_price=("price", "median"),
            hist_mean_qty=("quantity", "mean"),
            hist_orders=("invoice", "nunique"),
        )
        .to_dict(orient="index")
    )

    # Deduplicate unordered bundle itemsets across top rules
    seen_bundles = set()
    bundle_defs = []
    for _, row in rules_df.head(250).iterrows():
        items = tuple(sorted(set(row["antecedent_list"] + row["consequent_list"])))
        if len(items) < 2 or items in seen_bundles:
            continue
        seen_bundles.add(items)
        bundle_defs.append({
            "bundle_key": " | ".join(items),
            "bundle_names": f"{row['antecedent_names']} + {row['consequent_names']}",
            "items": items,
            "rule_id": row["rule_id"],
            "rule_support": float(row["support"]),
            "rule_confidence": float(row["confidence"]),
            "rule_lift": float(row["lift"]),
        })

    if not bundle_defs:
        raise ValueError("No association rules available to build bundle regression dataset.")

    # Pre-index Observation Window invoices by stock_code for fast bundle lookup
    obs_invoice_items = obs_df.groupby("invoice")["stock_code"].apply(set).to_dict()
    obs_inv_month = obs_df.groupby("invoice")["month"].first().to_dict()
    obs_inv_ym = obs_df.groupby("invoice")["year_month"].first().to_dict()
    obs_inv_item_rev = (
        obs_df.groupby(["invoice", "stock_code"])["revenue"].sum().to_dict()
    )

    # Map stock_code -> set of invoices in Observation Window
    code_to_invs: Dict[str, set] = {}
    for inv, codes in obs_invoice_items.items():
        for c in codes:
            code_to_invs.setdefault(c, set()).add(inv)

    records = []
    for b in bundle_defs:
        items = b["items"]
        # Intersection of invoices containing every item in the bundle
        inv_sets = [code_to_invs.get(c, set()) for c in items]
        if not all(inv_sets):
            continue
        common_invs = set.intersection(*inv_sets)
        if not common_invs:
            continue

        # Compute purely historical features for this bundle
        prices = [item_stats.get(c, {}).get("hist_median_price", 2.5) for c in items]
        qtys = [item_stats.get(c, {}).get("hist_mean_qty", 4.0) for c in items]
        pops = [item_stats.get(c, {}).get("hist_orders", 10) for c in items]

        bundle_unit_price_sum = float(sum(prices))
        avg_item_price = float(np.mean(prices))
        avg_item_popularity = float(np.mean(pops))
        prior_avg_bundle_qty = float(sum(qtys))
        prior_expected_rev = float(sum(p * q for p, q in zip(prices, qtys)))

        # Group observed bundle revenue by year_month cohort (avg order bundle revenue per month)
        ym_revs: Dict[str, List[float]] = {}
        ym_month: Dict[str, int] = {}
        for inv in common_invs:
            rev = sum(obs_inv_item_rev.get((inv, c), 0.0) for c in items)
            if rev <= 0:
                continue
            ym = obs_inv_ym[inv]
            ym_revs.setdefault(ym, []).append(float(rev))
            ym_month[ym] = int(obs_inv_month[inv])

        for ym, revs in ym_revs.items():
            mean_rev = float(np.mean(revs))
            m = ym_month[ym]
            records.append({
                "bundle_key": b["bundle_key"],
                "bundle_names": b["bundle_names"],
                "rule_id": b["rule_id"],
                "year_month": ym,
                "observed_orders": len(revs),
                "bundle_unit_price_sum": round(bundle_unit_price_sum, 4),
                "avg_item_price": round(avg_item_price, 4),
                "bundle_size": len(items),
                "avg_item_popularity": round(avg_item_popularity, 2),
                "prior_avg_bundle_qty": round(prior_avg_bundle_qty, 4),
                "prior_expected_revenue_proxy": round(prior_expected_rev, 4),
                "rule_support": b["rule_support"],
                "rule_confidence": b["rule_confidence"],
                "rule_lift": b["rule_lift"],
                "month": m,
                "is_peak_season": 1 if m in (10, 11, 12) else 0,
                "actual_bundle_revenue": round(mean_rev, 4),
            })

    dataset = pd.DataFrame(records)
    if dataset.empty:
        raise ValueError("Insufficient bundle co-occurrences in observation window to train regression model.")

    # Trim extreme 98th percentile wholesale outlier cohorts for stable linear fit
    p98 = dataset["actual_bundle_revenue"].quantile(0.98)
    dataset = dataset[dataset["actual_bundle_revenue"] <= p98].reset_index(drop=True)
    return dataset


def train_regression_pipeline(test_size: float = 0.2, random_state: int = 42) -> Dict:
    """
    Train Linear Regression on leak-free bundle features to predict expected bundle revenue.
    Saves model, feature config, evaluation metrics, plots, and prediction CSV.
    """
    if not CLEANED_PARQUET.exists():
        raise FileNotFoundError("Cleaned dataset not found. Run preprocessing first.")

    df = pd.read_parquet(CLEANED_PARQUET)
    fp_artifacts = load_fp_artifacts()
    rules_df: pd.DataFrame = fp_artifacts["rules_df"]

    dataset = _build_leak_free_bundle_dataset(df, rules_df)
    X = dataset[FEATURE_COLUMNS]
    y = dataset["actual_bundle_revenue"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )

    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("regressor", LinearRegression()),
    ])
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    # Business revenue prediction cannot be negative
    y_pred_clipped = np.maximum(0.0, y_pred)

    mae = float(mean_absolute_error(y_test, y_pred_clipped))
    mse = float(mean_squared_error(y_test, y_pred_clipped))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_test, y_pred_clipped))

    # Extract standardized coefficients
    reg: LinearRegression = pipeline.named_steps["regressor"]
    coef_list = [
        {"feature": col, "standardized_coef": round(float(c), 4)}
        for col, c in zip(FEATURE_COLUMNS, reg.coef_)
    ]
    coef_list.sort(key=lambda x: abs(x["standardized_coef"]), reverse=True)

    # Save plots
    sns.set_theme(style="whitegrid")
    plot_paths = {}

    # 1. Actual vs Predicted
    fig, ax = plt.subplots(figsize=(7.5, 5))
    ax.scatter(y_test, y_pred_clipped, alpha=0.55, color="#4f46e5", edgecolors="white", linewidth=0.5)
    max_val = max(float(y_test.max()), float(y_pred_clipped.max()))
    ax.plot([0, max_val], [0, max_val], "r--", linewidth=1.8, label="Ideal Fit (y = x)")
    ax.set_title(f"Linear Regression: Actual vs Predicted Bundle Revenue (R² = {r2:.3f})")
    ax.set_xlabel("Actual Bundle Order Revenue")
    ax.set_ylabel("Predicted Bundle Order Revenue")
    ax.legend()
    plt.tight_layout()
    p1 = REPORTS_DIR / "actual_vs_predicted.png"
    fig.savefig(p1, dpi=140)
    plt.close(fig)
    plot_paths["actual_vs_predicted"] = f"/ml-static/reports/{p1.name}"

    # 2. Residual Plot
    residuals = y_test.values - y_pred_clipped
    fig, ax = plt.subplots(figsize=(7.5, 4.8))
    ax.scatter(y_pred_clipped, residuals, alpha=0.55, color="#0ea5e9", edgecolors="white", linewidth=0.5)
    ax.axhline(0, color="#ef4444", linestyle="--", linewidth=1.6)
    ax.set_title("Residual Plot (Predicted vs Residuals)")
    ax.set_xlabel("Predicted Bundle Revenue")
    ax.set_ylabel("Residual (Actual - Predicted)")
    plt.tight_layout()
    p2 = REPORTS_DIR / "residuals_plot.png"
    fig.savefig(p2, dpi=140)
    plt.close(fig)
    plot_paths["residuals_plot"] = f"/ml-static/reports/{p2.name}"

    # 3. Feature Relationships / Correlations
    corr_cols = FEATURE_COLUMNS + ["actual_bundle_revenue"]
    corr_mat = dataset[corr_cols].corr()
    fig, ax = plt.subplots(figsize=(10, 7.5))
    sns.heatmap(corr_mat, annot=True, fmt=".2f", cmap="coolwarm", center=0, ax=ax, annot_kws={"size": 7.5})
    ax.set_title("Feature Correlation Matrix with Bundle Revenue")
    plt.tight_layout()
    p3 = REPORTS_DIR / "feature_correlations.png"
    fig.savefig(p3, dpi=140)
    plt.close(fig)
    plot_paths["feature_correlations"] = f"/ml-static/reports/{p3.name}"

    # Save test predictions sample for chart rendering in Recharts
    test_eval_df = dataset.loc[X_test.index, ["bundle_key", "bundle_names", "year_month", "actual_bundle_revenue"]].copy()
    test_eval_df["predicted_bundle_revenue"] = np.round(y_pred_clipped, 2)
    test_eval_df["residual"] = np.round(test_eval_df["actual_bundle_revenue"] - test_eval_df["predicted_bundle_revenue"], 2)

    # Save trained artifacts
    joblib.dump(
        {
            "pipeline": pipeline,
            "feature_columns": FEATURE_COLUMNS,
            "target": "actual_bundle_revenue",
            "item_baseline_stats": _compute_full_item_stats(df),
        },
        REGRESSION_MODEL_PATH,
    )

    feature_config = {
        "feature_columns": FEATURE_COLUMNS,
        "target": "expected_bundle_revenue",
        "test_size": test_size,
        "random_state": random_state,
        "training_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "total_bundle_cohorts": int(len(dataset)),
    }
    FEATURE_CONFIG_PATH.write_text(json.dumps(feature_config, indent=2), encoding="utf-8")

    # Generate predictions across all discovered FP-Growth rules
    from models.predict import generate_all_rule_predictions
    all_preds_df = generate_all_rule_predictions(save_csv=True)

    metrics = {
        "model_type": "LinearRegression (StandardScaler Pipeline)",
        "target_variable": "expected_bundle_revenue (per bundle order)",
        "mae": round(mae, 4),
        "mse": round(mse, 4),
        "rmse": round(rmse, 4),
        "r2_score": round(r2, 4),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "intercept": round(float(reg.intercept_), 4),
        "coefficients": coef_list,
        "plots": plot_paths,
        "test_scatter_sample": test_eval_df.head(120).to_dict(orient="records"),
        "top_predicted_bundles": all_preds_df.head(15).to_dict(orient="records") if not all_preds_df.empty else [],
    }
    EVALUATION_METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    md = [
        "# Linear Regression Model Evaluation Report",
        "",
        f"- **Model:** {metrics['model_type']}",
        f"- **Target:** {metrics['target_variable']}",
        f"- **Train / Test Split:** {metrics['train_samples']} / {metrics['test_samples']} bundle-month cohorts",
        f"- **MAE:** {metrics['mae']:.4f}",
        f"- **MSE:** {metrics['mse']:.4f}",
        f"- **RMSE:** {metrics['rmse']:.4f}",
        f"- **R² Score:** {metrics['r2_score']:.4f}",
        "",
        "## Standardized Feature Coefficients",
        "| Feature | Coefficient |",
        "|---|---:|",
    ]
    for c in coef_list:
        md.append(f"| {c['feature']} | {c['standardized_coef']:.4f} |")
    EVALUATION_REPORT_MD.write_text("\n".join(md), encoding="utf-8")

    return metrics


def _compute_full_item_stats(df: pd.DataFrame) -> Dict:
    stats = (
        df.groupby("stock_code")
        .agg(
            median_price=("price", "median"),
            mean_qty=("quantity", "mean"),
            orders=("invoice", "nunique"),
        )
        .to_dict(orient="index")
    )
    return stats
