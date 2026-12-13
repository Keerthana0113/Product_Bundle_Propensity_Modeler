# Methodology — Data Engineering, FP-Growth, Regression & RAG

## 1. Data Ingestion & Automatic Schema Mapping
- Supports multi-sheet Excel (`.xlsx`, `.xls`) and CSV datasets without modifying the raw uploaded file.
- `schema_mapper.py` normalizes headers and maps synonyms to canonical columns (`invoice`, `stock_code`, `description`, `quantity`, `price`, `invoice_date`, `customer_id`, `country`, `category`) with optional custom JSON mapping override.

## 2. Exploratory Data Analysis (EDA)
- Computes dataset shape, missing values, exact duplicate counts, cancelled invoice counts, IQR outlier bounds, entity cardinalities, monthly & seasonal trends, top-10 purchased products, top-10 revenue products, and country revenue analysis.
- Outputs CSV reports, Markdown/JSON reports, and Matplotlib/Seaborn plots inside `ml_service/data/exploration/`.

## 3. Data Preparation & Cleaning
- Removes exact duplicates, cancelled/invalid invoices (`C*`, `A*`), missing descriptions/codes, non-product administrative StockCodes (`POST`, `DOT`, `M`, `BANK CHARGES`, etc.), negative/zero quantities and prices, and extreme bulk anomalies (>5,000).
- Standardizes each `stock_code` to a canonical product description, assigns categories, and engineers `revenue`, `year`, `month`, `year_month`, `quarter`, `day_of_week`, `hour`, `is_weekend`, and `season`.

## 4. FP-Growth & Association Rules
- Encodes cleaned invoice baskets using `TransactionEncoder(sparse=True)` and runs `mlxtend.frequent_patterns.fpgrowth`.
- Derives association rules with `Support`, `Confidence`, `Lift`, `Leverage`, and `Conviction`.
- Ranks rules via `rule_strength_score = 0.45 * lift_norm + 0.40 * confidence + 0.15 * support_norm`.

## 5. Leak-Free Linear Regression
- Splits cleaned invoices chronologically (first 50% Historical Baseline Window, second 50% Observation Window).
- Features (unit price sum, avg item price, bundle size, prior item popularity, prior avg bundle qty, prior expected revenue proxy, rule support/confidence/lift, month, peak-season indicator) are computed strictly from the Historical Window.
- Target (`actual_bundle_revenue`) is observed in the Observation Window per `(bundle, year_month)` cohort.
- Evaluated with `train_test_split(test_size=0.2, random_state=42)` using `StandardScaler + LinearRegression` and MAE, MSE, RMSE, R².
- Final bundle ranking combines `0.65 * rule_strength_score + 0.35 * predicted_revenue_norm`.

## 6. FAISS RAG & Generative AI
- Indexes product metadata, FP-Growth association rules, ML evaluation metrics, and EDA summaries into dense 128-dim L2-normalized vectors (`TfidfVectorizer` + `TruncatedSVD`) inside `faiss.IndexFlatIP`.
- Combines exact `StockCode` entity lookup with FAISS cosine similarity search.
- Feeds retrieved evidence to OpenAI/Gemini when configured, or uses a transparent evidence-grounded `local_rag_fallback` synthesizer that never fabricates metrics.
