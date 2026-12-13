import json
from pathlib import Path
from typing import Dict
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

from app.config import EXPLORATION_DIR


PLOTS_DIR = EXPLORATION_DIR / "plots"
PLOTS_DIR.mkdir(parents=True, exist_ok=True)
sns.set_theme(style="whitegrid", palette="deep")


def _iqr_outliers(series: pd.Series) -> Dict:
    clean = pd.to_numeric(series, errors="coerce").dropna()
    if clean.empty:
        return {"q1": 0.0, "q3": 0.0, "iqr": 0.0, "lower_bound": 0.0, "upper_bound": 0.0, "outlier_count": 0}
    q1 = float(clean.quantile(0.25))
    q3 = float(clean.quantile(0.75))
    iqr = q3 - q1
    lower = q1 - 1.5 * iqr
    upper = q3 + 1.5 * iqr
    outliers = int(((clean < lower) | (clean > upper)).sum())
    return {
        "q1": round(q1, 4),
        "q3": round(q3, 4),
        "iqr": round(iqr, 4),
        "lower_bound": round(lower, 4),
        "upper_bound": round(upper, 4),
        "outlier_count": outliers,
        "outlier_pct": round(outliers / len(clean) * 100, 2),
    }


def _get_season(month: int) -> str:
    if month in (12, 1, 2):
        return "Winter"
    if month in (3, 4, 5):
        return "Spring"
    if month in (6, 7, 8):
        return "Summer"
    return "Autumn"


def run_eda(df: pd.DataFrame, metadata: Dict) -> Dict:
    """
    Generate comprehensive EDA metrics, CSV reports, Markdown report,
    and Matplotlib/Seaborn visualizations saved under data/exploration/.
    """
    work = df.copy()
    if "quantity" in work.columns:
        work["quantity"] = pd.to_numeric(work["quantity"], errors="coerce")
    if "price" in work.columns:
        work["price"] = pd.to_numeric(work["price"], errors="coerce")
    if "invoice_date" in work.columns:
        work["invoice_date"] = pd.to_datetime(work["invoice_date"], errors="coerce")
    if "quantity" in work.columns and "price" in work.columns:
        work["revenue"] = work["quantity"] * work["price"]

    # 1. Missing values report
    missing_df = pd.DataFrame({
        "column": work.columns,
        "dtype": [str(work[c].dtype) for c in work.columns],
        "missing_count": [int(work[c].isna().sum()) for c in work.columns],
        "missing_pct": [round(float(work[c].isna().mean() * 100), 3) for c in work.columns],
        "unique_count": [int(work[c].nunique(dropna=True)) for c in work.columns],
    })
    missing_df.to_csv(EXPLORATION_DIR / "missing_values_report.csv", index=False)

    # 2. Duplicates report
    exact_dupes = int(work.duplicated().sum())
    dup_by_sheet = {}
    if "_source_sheet" in work.columns:
        for sheet, grp in work.groupby("_source_sheet"):
            dup_by_sheet[str(sheet)] = int(grp.duplicated().sum())
    dup_report = pd.DataFrame([
        {"scope": "combined_dataset", "duplicate_rows": exact_dupes, "total_rows": len(work), "duplicate_pct": round(exact_dupes / max(len(work), 1) * 100, 3)},
        *[
            {"scope": f"sheet:{k}", "duplicate_rows": v, "total_rows": int((work["_source_sheet"] == k).sum()), "duplicate_pct": round(v / max(int((work["_source_sheet"] == k).sum()), 1) * 100, 3)}
            for k, v in dup_by_sheet.items()
        ],
    ])
    dup_report.to_csv(EXPLORATION_DIR / "duplicates_report.csv", index=False)

    # 3. Summary statistics CSV
    num_cols = [c for c in ["quantity", "price", "revenue"] if c in work.columns]
    summary_stats = work[num_cols].describe(percentiles=[0.05, 0.25, 0.5, 0.75, 0.95, 0.99]).T
    summary_stats.to_csv(EXPLORATION_DIR / "summary_statistics.csv")

    # 4. Core metrics & anomaly diagnostics
    neg_qty_count = int((work["quantity"] <= 0).sum()) if "quantity" in work.columns else 0
    invalid_price_count = int((work["price"] <= 0).sum()) if "price" in work.columns else 0
    cancelled_invoices = 0
    if "invoice" in work.columns:
        cancelled_invoices = int(work["invoice"].astype(str).str.upper().str.startswith("C").sum())

    # Valid positive subset for business trend EDA
    pos = work.copy()
    if "quantity" in pos.columns:
        pos = pos[pos["quantity"] > 0]
    if "price" in pos.columns:
        pos = pos[pos["price"] > 0]
    if "invoice" in pos.columns:
        pos = pos[~pos["invoice"].astype(str).str.upper().str.startswith("C")]
    if "description" in pos.columns:
        pos = pos[pos["description"].notna()]

    unique_products = int(work["stock_code"].nunique(dropna=True)) if "stock_code" in work.columns else int(work["description"].nunique(dropna=True))
    unique_descriptions = int(work["description"].nunique(dropna=True)) if "description" in work.columns else 0
    unique_transactions = int(work["invoice"].nunique(dropna=True)) if "invoice" in work.columns else 0
    unique_customers = int(work["customer_id"].nunique(dropna=True)) if "customer_id" in work.columns else 0

    # Top 10 purchased & revenue products
    top10_purchased = []
    top10_revenue = []
    if "description" in pos.columns and "quantity" in pos.columns:
        prod_agg = (
            pos.assign(clean_desc=pos["description"].astype(str).str.strip())
            .groupby("clean_desc", as_index=False)
            .agg(total_quantity=("quantity", "sum"), total_revenue=("revenue", "sum"), order_count=("invoice", "nunique"))
        )
        top_q = prod_agg.sort_values("total_quantity", ascending=False).head(10)
        top_r = prod_agg.sort_values("total_revenue", ascending=False).head(10)
        top10_purchased = [
            {"product": r["clean_desc"], "total_quantity": int(r["total_quantity"]), "total_revenue": round(float(r["total_revenue"]), 2), "order_count": int(r["order_count"])}
            for _, r in top_q.iterrows()
        ]
        top10_revenue = [
            {"product": r["clean_desc"], "total_quantity": int(r["total_quantity"]), "total_revenue": round(float(r["total_revenue"]), 2), "order_count": int(r["order_count"])}
            for _, r in top_r.iterrows()
        ]

    # Monthly & seasonal trends
    monthly_trends = []
    seasonal_trends = []
    if "invoice_date" in pos.columns and pos["invoice_date"].notna().any():
        pos_dates = pos.dropna(subset=["invoice_date"]).copy()
        pos_dates["year_month"] = pos_dates["invoice_date"].dt.to_period("M").astype(str)
        pos_dates["season"] = pos_dates["invoice_date"].dt.month.map(_get_season)
        m_agg = (
            pos_dates.groupby("year_month", as_index=False)
            .agg(revenue=("revenue", "sum"), orders=("invoice", "nunique"), units=("quantity", "sum"))
            .sort_values("year_month")
        )
        monthly_trends = [
            {"month": r["year_month"], "revenue": round(float(r["revenue"]), 2), "orders": int(r["orders"]), "units": int(r["units"])}
            for _, r in m_agg.iterrows()
        ]
        s_agg = (
            pos_dates.groupby("season", as_index=False)
            .agg(revenue=("revenue", "sum"), orders=("invoice", "nunique"), units=("quantity", "sum"))
        )
        seasonal_trends = [
            {"season": r["season"], "revenue": round(float(r["revenue"]), 2), "orders": int(r["orders"]), "units": int(r["units"])}
            for _, r in s_agg.iterrows()
        ]

    # Country analysis
    country_analysis = []
    if "country" in pos.columns:
        c_agg = (
            pos.groupby("country", as_index=False)
            .agg(revenue=("revenue", "sum"), orders=("invoice", "nunique"), customers=("customer_id", "nunique"))
            .sort_values("revenue", ascending=False)
            .head(12)
        )
        country_analysis = [
            {"country": str(r["country"]), "revenue": round(float(r["revenue"]), 2), "orders": int(r["orders"]), "customers": int(r["customers"])}
            for _, r in c_agg.iterrows()
        ]

    # Customer analysis
    customer_summary = {}
    if "customer_id" in pos.columns and pos["customer_id"].notna().any():
        cust_agg = pos.dropna(subset=["customer_id"]).groupby("customer_id").agg(
            orders=("invoice", "nunique"),
            total_spend=("revenue", "sum"),
            total_units=("quantity", "sum"),
        )
        customer_summary = {
            "active_customers": int(len(cust_agg)),
            "repeat_customers": int((cust_agg["orders"] > 1).sum()),
            "avg_orders_per_customer": round(float(cust_agg["orders"].mean()), 2),
            "avg_spend_per_customer": round(float(cust_agg["total_spend"].mean()), 2),
            "median_spend_per_customer": round(float(cust_agg["total_spend"].median()), 2),
        }

    # Generate Matplotlib / Seaborn plots
    plot_files = {}

    # Plot 1: Quantity Distribution (clipped at 98th percentile for readability)
    if "quantity" in pos.columns and not pos.empty:
        q98 = pos["quantity"].quantile(0.98)
        fig, ax = plt.subplots(figsize=(8, 4.5))
        sns.histplot(pos.loc[pos["quantity"] <= q98, "quantity"], bins=40, kde=True, color="#4f46e5", ax=ax)
        ax.set_title("Quantity Distribution (Valid Orders, <= 98th Percentile)")
        ax.set_xlabel("Quantity per Line Item")
        ax.set_ylabel("Frequency")
        plt.tight_layout()
        p1 = PLOTS_DIR / "quantity_distribution.png"
        fig.savefig(p1, dpi=140)
        plt.close(fig)
        plot_files["quantity_distribution"] = f"/ml-static/exploration/plots/{p1.name}"

    # Plot 2: Price Distribution
    if "price" in pos.columns and not pos.empty:
        p98 = pos["price"].quantile(0.98)
        fig, ax = plt.subplots(figsize=(8, 4.5))
        sns.histplot(pos.loc[pos["price"] <= p98, "price"], bins=40, kde=True, color="#0ea5e9", ax=ax)
        ax.set_title("Unit Price Distribution (<= 98th Percentile)")
        ax.set_xlabel("Unit Price")
        ax.set_ylabel("Frequency")
        plt.tight_layout()
        p2 = PLOTS_DIR / "price_distribution.png"
        fig.savefig(p2, dpi=140)
        plt.close(fig)
        plot_files["price_distribution"] = f"/ml-static/exploration/plots/{p2.name}"

    # Plot 3: Revenue Distribution
    if "revenue" in pos.columns and not pos.empty:
        r98 = pos["revenue"].quantile(0.98)
        fig, ax = plt.subplots(figsize=(8, 4.5))
        sns.histplot(pos.loc[pos["revenue"] <= r98, "revenue"], bins=40, kde=True, color="#8b5cf6", ax=ax)
        ax.set_title("Line-Item Revenue Distribution (<= 98th Percentile)")
        ax.set_xlabel("Revenue")
        ax.set_ylabel("Frequency")
        plt.tight_layout()
        p3 = PLOTS_DIR / "revenue_distribution.png"
        fig.savefig(p3, dpi=140)
        plt.close(fig)
        plot_files["revenue_distribution"] = f"/ml-static/exploration/plots/{p3.name}"

    # Plot 4: Monthly Sales Trend
    if monthly_trends:
        mdf = pd.DataFrame(monthly_trends)
        fig, ax = plt.subplots(figsize=(10, 4.5))
        ax.plot(mdf["month"], mdf["revenue"], marker="o", linewidth=2.2, color="#4f46e5")
        ax.fill_between(range(len(mdf)), mdf["revenue"], alpha=0.12, color="#4f46e5")
        ax.set_title("Monthly Revenue Trend")
        ax.set_xlabel("Month")
        ax.set_ylabel("Total Revenue")
        plt.xticks(rotation=45, ha="right", fontsize=8)
        plt.tight_layout()
        p4 = PLOTS_DIR / "monthly_sales_trend.png"
        fig.savefig(p4, dpi=140)
        plt.close(fig)
        plot_files["monthly_sales_trend"] = f"/ml-static/exploration/plots/{p4.name}"

    # Plot 5: Top 10 Purchased Products
    if top10_purchased:
        tdf = pd.DataFrame(top10_purchased).iloc[::-1]
        fig, ax = plt.subplots(figsize=(9, 5))
        sns.barplot(data=tdf, x="total_quantity", y="product", color="#4f46e5", ax=ax)
        ax.set_title("Top 10 Most Purchased Products (by Units)")
        ax.set_xlabel("Total Quantity Sold")
        ax.set_ylabel("Product")
        plt.tight_layout()
        p5 = PLOTS_DIR / "top10_purchased_products.png"
        fig.savefig(p5, dpi=140)
        plt.close(fig)
        plot_files["top10_purchased_products"] = f"/ml-static/exploration/plots/{p5.name}"

    # Plot 6: Top 10 Revenue Products
    if top10_revenue:
        rdf = pd.DataFrame(top10_revenue).iloc[::-1]
        fig, ax = plt.subplots(figsize=(9, 5))
        sns.barplot(data=rdf, x="total_revenue", y="product", color="#0f172a", ax=ax)
        ax.set_title("Top 10 Revenue-Generating Products")
        ax.set_xlabel("Total Revenue")
        ax.set_ylabel("Product")
        plt.tight_layout()
        p6 = PLOTS_DIR / "top10_revenue_products.png"
        fig.savefig(p6, dpi=140)
        plt.close(fig)
        plot_files["top10_revenue_products"] = f"/ml-static/exploration/plots/{p6.name}"

    # Plot 7: Country Revenue
    if country_analysis:
        cdf = pd.DataFrame(country_analysis).head(10).iloc[::-1]
        fig, ax = plt.subplots(figsize=(9, 4.8))
        sns.barplot(data=cdf, x="revenue", y="country", color="#6366f1", ax=ax)
        ax.set_title("Top 10 Countries by Revenue")
        ax.set_xlabel("Revenue")
        ax.set_ylabel("Country")
        plt.tight_layout()
        p7 = PLOTS_DIR / "country_revenue_analysis.png"
        fig.savefig(p7, dpi=140)
        plt.close(fig)
        plot_files["country_revenue_analysis"] = f"/ml-static/exploration/plots/{p7.name}"

    date_min = str(work["invoice_date"].min()) if "invoice_date" in work.columns and work["invoice_date"].notna().any() else None
    date_max = str(work["invoice_date"].max()) if "invoice_date" in work.columns and work["invoice_date"].notna().any() else None

    eda_report = {
        "file_name": metadata.get("file_name"),
        "file_format": metadata.get("file_format"),
        "sheets": metadata.get("sheets", []),
        "shape": {"rows": int(work.shape[0]), "columns": int(len(metadata.get("original_columns", [])))},
        "column_mapping": metadata.get("column_mapping", {}),
        "missing_values": missing_df.to_dict(orient="records"),
        "duplicates": {"total_duplicate_rows": exact_dupes, "by_sheet": dup_by_sheet},
        "anomalies": {
            "negative_or_zero_quantity_rows": neg_qty_count,
            "zero_or_negative_price_rows": invalid_price_count,
            "cancelled_invoice_rows": cancelled_invoices,
        },
        "outliers": {
            "quantity": _iqr_outliers(pos["quantity"]) if "quantity" in pos.columns else {},
            "price": _iqr_outliers(pos["price"]) if "price" in pos.columns else {},
            "revenue": _iqr_outliers(pos["revenue"]) if "revenue" in pos.columns else {},
        },
        "entities": {
            "unique_stock_codes": unique_products,
            "unique_descriptions": unique_descriptions,
            "unique_transactions": unique_transactions,
            "unique_customers": unique_customers,
            "date_range": {"start": date_min, "end": date_max},
        },
        "customer_analysis": customer_summary,
        "top10_purchased_products": top10_purchased,
        "top10_revenue_products": top10_revenue,
        "monthly_trends": monthly_trends,
        "seasonal_trends": seasonal_trends,
        "country_analysis": country_analysis,
        "plots": plot_files,
        "artifacts": {
            "summary_statistics_csv": str(EXPLORATION_DIR / "summary_statistics.csv"),
            "missing_values_csv": str(EXPLORATION_DIR / "missing_values_report.csv"),
            "duplicates_csv": str(EXPLORATION_DIR / "duplicates_report.csv"),
        },
    }

    (EXPLORATION_DIR / "eda_report.json").write_text(json.dumps(eda_report, indent=2), encoding="utf-8")

    md_lines = [
        f"# Exploratory Data Analysis Report: {metadata.get('file_name')}",
        "",
        f"- **Dataset Shape:** {eda_report['shape']['rows']:,} rows x {eda_report['shape']['columns']} columns",
        f"- **File Format:** {eda_report['file_format']}",
        f"- **Date Range:** {date_min} to {date_max}",
        f"- **Unique Stock Codes:** {unique_products:,}",
        f"- **Unique Descriptions:** {unique_descriptions:,}",
        f"- **Unique Transactions:** {unique_transactions:,}",
        f"- **Unique Customers:** {unique_customers:,}",
        f"- **Exact Duplicate Rows:** {exact_dupes:,}",
        f"- **Cancelled Invoice Rows:** {cancelled_invoices:,}",
        f"- **Quantity <= 0 Rows:** {neg_qty_count:,}",
        f"- **Price <= 0 Rows:** {invalid_price_count:,}",
        "",
        "## Top 10 Most Purchased Products",
        "| Product | Units Sold | Revenue | Orders |",
        "|---|---:|---:|---:|",
    ]
    for item in top10_purchased:
        md_lines.append(f"| {item['product']} | {item['total_quantity']:,} | {item['total_revenue']:,.2f} | {item['order_count']:,} |")
    md_lines.extend(["", "## Top 10 Revenue-Generating Products", "| Product | Revenue | Units Sold | Orders |", "|---|---:|---:|---:|"])
    for item in top10_revenue:
        md_lines.append(f"| {item['product']} | {item['total_revenue']:,.2f} | {item['total_quantity']:,} | {item['order_count']:,} |")
    (EXPLORATION_DIR / "eda_report.md").write_text("\n".join(md_lines), encoding="utf-8")

    return eda_report
