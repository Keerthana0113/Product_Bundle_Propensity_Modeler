# Deployment Audit Report — AAYKE / BundleIQ

Generated during Phase 1 inspection before production deployment to GitHub, Render (Python ML Service + Node.js Backend), MongoDB Atlas, and Vercel (React Vite Frontend).

---

## 1. Repository & Tooling Inventory
- **Git Branch:** `master` (local repository only; no `origin` remote configured yet).
- **Target GitHub Repository:** `https://github.com/Keerthana0113/Product_Bundle_Propensity_Modeler`.
- **CLIs Detected:** `git`, `node`, `python` installed; `gh`, `vercel`, and `render` CLIs are not installed locally.
- **Database:** Currently defaults to local `mongodb://127.0.0.1:27017/bundle_propensity_db`.

---

## 2. Artifact Size & `.gitignore` Audit
| Artifact Path | Size (MB) | Needed in Production? | Current `.gitignore` Status | Recommended Handling |
|---|---:|---|---|---|
| `ml_service/data/processed/cleaned_transactions.csv` | 138.89 | Optional (can generate from `.parquet`) | Ignored | **Keep ignored** (exceeds GitHub 100 MB limit); generate CSV dynamically from `.parquet` if downloaded. |
| `ml_service/data/raw/online_retail_II.xlsx` | 43.51 | Optional at runtime (raw source) | Ignored | **Keep ignored** (large raw source file). |
| `ml_service/rag/store/embedder.joblib` | 8.12 | **Yes** | Ignored (`*.joblib`) | **Track in Git** (required for FAISS query embedding at runtime). |
| `ml_service/data/processed/cleaned_transactions.parquet` | 8.02 | **Yes** | Ignored (`*.parquet`) | **Track in Git** (required for ML retraining / FP-Growth / CSV export). |
| `ml_service/data/raw/raw_combined_snapshot.parquet` | 6.91 | Optional | Ignored | Keep ignored (only needed to re-run raw Excel ingestion). |
| `ml_service/rag/store/documents.json` | 2.21 | **Yes** | Ignored (`*.json`) | **Track in Git** (required for RAG retrieval). |
| `ml_service/rag/store/faiss_index.bin` | 1.31 | **Yes** | Ignored (`*.bin`) | **Track in Git** (required for FAISS vector search). |
| `ml_service/models/saved/fp_growth_artifacts.joblib` | 0.76 | **Yes** | Ignored (`*.joblib`) | **Track in Git** (required for `/recommendations/:stockCode`). |
| `ml_service/models/saved/regression_model.joblib` | 0.18 | **Yes** | Ignored (`*.joblib`) | **Track in Git** (required for predicted bundle revenue). |

---

## 3. Identified Deployment Blockers

1. **Critical — `.gitignore` Excludes Required Runtime ML & RAG Artifacts**
   - `.gitignore` currently ignores `ml_service/models/saved/*.joblib`, `ml_service/rag/store/*`, and `ml_service/data/processed/*.parquet`. Deploying `ml_service/` to Render without these files will cause `FileNotFoundError` on recommendations, ML metrics, and RAG queries.
2. **Critical — Cross-Service Filesystem Coupling in `server/src/services/seedService.js`**
   - `seedService.js` resolves `ML_DIR = path.resolve(__dirname, "../../../ml_service")` and reads `product_catalog.json` and `association_rules.csv` directly from disk.
   - When `server/` and `ml_service/` are deployed as separate Render Web Services (`Root Directory: server` vs `ml_service`), `../ml_service` will not exist on the Node server container, preventing initial seeding of MongoDB Atlas.
   - **Fix:** Fetch catalog, rules, predictions, EDA, and ML metrics from `ML_SERVICE_URL` via `mlClient` HTTP calls (keeping local filesystem as fallback).
3. **Critical — Frontend Relative `/api`, `/ml-static`, `/uploads` & Missing `VITE_API_URL` / `vercel.json`**
   - `client/src/services/api.js` hardcodes `baseURL: "/api"` (only works with Vite dev proxy).
   - `AdminDashboardPage.jsx` uses `<a href="/api/dataset/download-cleaned">` (fails cross-origin on Vercel AND lacks the admin `Authorization: Bearer` header).
   - `AdminDashboardPage.jsx` displays `eda.plots` and `mlMetrics.plots` via relative `/ml-static/...` paths, and uploaded product images use `/uploads/...`. On Vercel, these relative paths must resolve to the deployed Render backend/ML URL (or Express should proxy `/ml-static` to `ML_SERVICE_URL` while frontend prefixes `/api`, `/ml-static`, and `/uploads` with `VITE_API_URL`).
   - Missing `client/vercel.json` SPA fallback rewrite (`/(.*) -> /index.html`), so refreshing deep routes like `/products/:id` or `/admin` on Vercel would return 404.
4. **High — Express Server Port Binding & Production CORS (`server/src/server.js`)**
   - `app.listen(env.port)` should bind `"0.0.0.0"` explicitly for Render.
   - CORS currently uses `[env.clientUrl, "http://localhost:5173", "http://127.0.0.1:5173"]`; it should normalize trailing slashes, support comma-separated `CORS_ORIGINS` / `CLIENT_URL`, and never allow wildcard `*` with `credentials: true` in production.
   - `server/src/config/env.js` uses a hardcoded fallback `JWT_SECRET`; production should warn/enforce env-provided `JWT_SECRET`.
5. **High — FastAPI ML Service Startup & Missing `cleaned_transactions.csv` Fallback**
   - `ml_service/app/routes/ml_routes.py` `/dataset/download-cleaned` relies on `cleaned_transactions.csv` (138.89 MB, excluded from Git). It should fall back to streaming CSV generated from `cleaned_transactions.parquet` (8.02 MB).
   - `ml_service/app/main.py` sets `allow_origins=["*"]` with `allow_credentials=True`; update `allow_credentials=False` when wildcard or use configured `ALLOWED_ORIGINS`.
   - `ml_service/app/config.py` has `BASE_DIR = Path(__file__).resolve().parent.parent` (clean relative paths), while cached JSON metadata (`dataset_metadata.json`, `preprocessing_report.json`) contains local Windows paths (`C:\Users\mohan\...`) purely as informational strings (not used for runtime loading).
6. **Moderate — Uncommitted Redesign Changes & Branch Naming**
   - Current working tree has uncommitted changes from the orange-brown/AAYKE redesign on branch `master`.
   - Phase 4 targets the `main` branch on `https://github.com/Keerthana0113/Product_Bundle_Propensity_Modeler`.
