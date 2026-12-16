# AAYKE (ಆಯ್ಕೆ) — Product Bundle Propensity Modeler
### Your Choice. Made Smarter. • AI-Powered E-Commerce & Smart Combination Platform

---

## 1. Project Introduction
**AAYKE (ಆಯ್ಕೆ — meaning Choice / Selection)** is a full-stack, AI-powered e-commerce recommendation platform that analyzes customer purchasing behavior from historical retail transactions, discovers frequently co-purchased product bundles using **FP-Growth**, predicts expected bundle revenue using **Linear Regression**, and explains recommendations with **FAISS Retrieval-Augmented Generation (RAG)** and the **AAYKE Assistant**.

## 2. Problem Statement
Traditional online stores either display static "related products" or black-box recommendations that lack commercial revenue prioritization and transparent explanations. Store owners and shoppers both need:
1. Data-driven bundle combinations mined from real transaction baskets.
2. Quantitative business performance forecasts for candidate bundles.
3. Explainable, evidence-backed reasoning showing *why* products belong together.

## 3. Objectives
- Ingest, profile (EDA), and clean multi-sheet retail transaction datasets without modifying raw source files.
- Mine frequent itemsets and association rules using MLxtend FP-Growth with configurable thresholds.
- Train a leak-free Linear Regression model to predict expected bundle order revenue and evaluate with MAE, MSE, RMSE, and R².
- Build a FAISS-backed RAG knowledge base and Generative AI shopping assistant with transparent local fallback.
- Deliver a responsive React storefront with customizable checkbox bundles, persistent MongoDB cart, checkout, 7-stage order tracking, and an Admin ML Operations Console.

## 4. Proposed Solution
The system decouples concerns across three integrated services:
- **React + Vite + Tailwind + Recharts Frontend** (`client/`) for customers and admins.
- **Node.js + Express + MongoDB Backend** (`server/`) managing authentication (JWT + bcrypt), 12 Mongoose schemas, carts, orders, and uploads.
- **Python FastAPI ML & RAG Microservice** (`ml_service/`) running data ingestion, EDA, preprocessing, FP-Growth, Linear Regression, and FAISS RAG.

## 5. Technologies Used
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, Multer, CORS
- **Database:** MongoDB 8.3
- **Data & ML:** Python 3.11, FastAPI, Uvicorn, Pandas, NumPy, Matplotlib, Seaborn, Scikit-learn, MLxtend, Joblib, OpenPyXL
- **AI & RAG:** FAISS (`faiss-cpu`), TF-IDF + TruncatedSVD dense embeddings, optional OpenAI / Gemini API integration with grounded local RAG fallback

## 6. System Architecture
See [docs/architecture.md](docs/architecture.md).

## 7. Data Exploration Methodology
Using `online_retail_II.xlsx` (sheets `Year 2009-2010` and `Year 2010-2011`), `ml_service/eda/eda_runner.py` inspected **1,067,371 raw rows** across 8 columns (`Invoice`, `StockCode`, `Description`, `Quantity`, `InvoiceDate`, `Price`, `Customer ID`, `Country`):
- Missing values, exact duplicates, cancelled invoices (`C*`), negative quantities, zero/negative prices, and IQR outliers were profiled.
- Generated CSVs (`summary_statistics.csv`, `missing_values_report.csv`, `duplicates_report.csv`), `eda_report.json`, `eda_report.md`, and 7 Matplotlib/Seaborn plots inside `ml_service/data/exploration/`.

## 8. Data Preparation Methodology
`ml_service/preprocessing/cleaner.py` processes raw transactions while keeping the original file intact:
- **Raw Rows:** 1,067,371 -> **Cleaned Rows:** 1,003,188 (**93.99% retained**)
- Removed: 34,335 duplicates, 19,110 cancelled/invalid invoices, 4,387 missing product descriptions/codes, 4,718 non-product administrative StockCodes (`POST`, `DOT`, `M`, `BANK CHARGES`, etc.), 652 non-positive quantities, 951 invalid prices, and 30 extreme bulk anomalies.
- Standardized **4,709 unique products** across **39,511 valid transactions** totaling **£19,348,677.23** historical revenue, and engineered `revenue`, `year`, `month`, `year_month`, `quarter`, `day_of_week`, `hour`, `is_weekend`, and `season`.

## 9. FP-Growth Algorithm Explanation
`ml_service/algorithms/fp_growth.py` converts cleaned transactions into a sparse one-hot encoded matrix (`39,511` transactions × `707` eligible columns at `min_support = 0.01`) and mines **1,355 frequent itemsets** (648 multi-itemsets) and **1,186 association rules** (`min_confidence = 0.25`, `max_len = 4`).

## 10. Association-Rule Metrics
Computed by `mlxtend.frequent_patterns.association_rules` (`ml_service/algorithms/association_rules.py`):
- **Support:** Fraction of all transactions containing the itemset (average: `0.01392`).
- **Confidence:** Conditional probability of buying consequent given antecedent (average: `0.4613`).
- **Lift:** Ratio of observed co-occurrence to random independence (average: `12.22x`, max: `51.44x`).
- **Leverage & Conviction:** Additional dependency and implication strength diagnostics.
- Rules are ranked by `rule_strength_score = 0.45 * lift_norm + 0.40 * confidence + 0.15 * support_norm`.

## 11. Linear Regression Methodology
`ml_service/models/train_regression.py` trains a `StandardScaler + LinearRegression` pipeline to predict **Expected Bundle Order Revenue** without target leakage:
- Invoices are split chronologically (first 50% Historical Baseline Window for baseline prices, quantities, and popularities; second 50% Observation Window for actual monthly bundle cohort revenue).
- Features: `bundle_unit_price_sum`, `avg_item_price`, `bundle_size`, `avg_item_popularity`, `prior_avg_bundle_qty`, `prior_expected_revenue_proxy`, `rule_support`, `rule_confidence`, `rule_lift`, `month`, `is_peak_season`.
- Integrated bundle ranking: `combined_bundle_score = 0.65 * rule_strength_score + 0.35 * normalized_predicted_revenue`.

## 12. Model Evaluation
Actual out-of-sample evaluation on `274` test bundle-month cohorts (`1,093` training cohorts):
- **MAE:** `22.7621`
- **MSE:** `1040.015`
- **RMSE:** `32.2493`
- **R² Score:** `0.5862`
Diagnostic plots (`actual_vs_predicted.png`, `residuals_plot.png`, `feature_correlations.png`) and `bundle_predictions.csv` are saved in `ml_service/reports/` and `ml_service/predictions/`.

## 13. RAG Architecture
See [docs/rag_implementation.md](docs/rag_implementation.md). Indexed **2,689 documents** into FAISS `IndexFlatIP` (128-dim normalized dense vectors).

## 14. Generative AI Integration
Configured via `.env` (`LLM_PROVIDER`, `OPENAI_API_KEY`, `GEMINI_API_KEY`). If no external API key is supplied, the system runs `local_rag_fallback`, synthesizing answers strictly from FAISS-retrieved rules, product metadata, and regression predictions while honestly reporting `external_llm_used: false`.

## 15. Database Design
12 Mongoose models in `server/src/models/`:
`User`, `Category`, `Product`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Recommendation`, `Bundle`, `Dataset`, `ModelTraining`, `AssociationRule`.

## 16. API Documentation
See [docs/api_documentation.md](docs/api_documentation.md).

## 17. Installation Instructions
```powershell
# 1. Python ML Service dependencies
pip install -r ml_service/requirements.txt

# 2. Node.js Express Backend dependencies
cd server
npm install

# 3. React Frontend dependencies
cd ../client
npm install
```

## 18. Environment Configuration
Copy `.env.example` to `.env` in the project root (and `client/.env.example` to `client/.env` for standalone frontend builds) and configure:
- `MONGODB_URI` (local MongoDB or MongoDB Atlas `mongodb+srv://...`)
- `JWT_SECRET` (strong random secret in production)
- `ML_SERVICE_URL` (`http://127.0.0.1:8000` locally, Render ML service URL in production)
- `CLIENT_URL` / `CORS_ORIGINS` (Vercel production domain in production)
- `VITE_API_URL` (Render Node.js backend URL in Vercel)
- Optional `LLM_PROVIDER`, `OPENAI_API_KEY`, `GEMINI_API_KEY`

## 19. Execution & Cloud Deployment
### Local Execution
Start MongoDB (`mongod` on port 27017), then launch the three services in separate terminals:
```powershell
# Terminal 1: Python FastAPI ML Service
cd ml_service
$env:PYTHONPATH="."
uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2: Node.js Express API
cd server
npm start

# Terminal 3: React Vite Frontend
cd client
npm run dev
```

### Cloud Deployment (Vercel + Render + MongoDB Atlas)
- **Frontend (Vercel):** https://productbundlepropensitymodeler-clie.vercel.app
- **Node.js API (Render):** https://product-bundle-propensity-modeler-1.onrender.com (`GET /api/health`)
- **Python ML & RAG Service (Render):** https://product-bundle-propensity-modeler.onrender.com (`GET /api/ml-service/health`)
- **Database:** MongoDB Atlas (`bundle_propensity_db`)

See [docs/deployment_guide.md](docs/deployment_guide.md) and [docs/deployment_audit.md](docs/deployment_audit.md) for the complete cloud setup, environment variables, and troubleshooting guide.

## 20. Screenshots & Generated Visual Reports
Generated analytical plots are viewable in the Admin Dashboard under **Dataset & EDA** and **ML Regression**, and saved on disk at:
- `ml_service/data/exploration/plots/` (7 EDA charts)
- `ml_service/reports/` (`actual_vs_predicted.png`, `residuals_plot.png`, `feature_correlations.png`)

## 21. Future Enhancements
- User-level collaborative filtering & sequential RNN session modeling.
- Real-time Stripe/Razorpay webhook payment gateway integration.
- Automated scheduled retraining and drift monitoring on newly streamed orders.
