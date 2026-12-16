# Production Deployment Guide — AAYKE / Product Bundle Propensity Modeler

## 1. Live Production URLs & Repository
- **GitHub Repository:** `https://github.com/Keerthana0113/Product_Bundle_Propensity_Modeler` (`main` branch)
- **Frontend (Vercel):** `https://productbundlepropensitymodeler-clie.vercel.app`
- **Node.js Backend (Render):** `https://product-bundle-propensity-modeler-1.onrender.com`
  - Health Check: `GET https://product-bundle-propensity-modeler-1.onrender.com/api/health`
- **Python FastAPI ML Service (Render):** `https://product-bundle-propensity-modeler.onrender.com`
  - Health Check: `GET https://product-bundle-propensity-modeler.onrender.com/api/ml-service/health`
- **Cloud Database:** MongoDB Atlas (`bundle_propensity_db`)

---

## 2. MongoDB Atlas Setup (Phase 3)
1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a project.
2. Click **Build a Database** -> select the **M0 Free** shared cluster tier.
3. Under **Security -> Database Access**, create a database user with **Read and write to any database** permissions.
4. Under **Security -> Network Access**, allow Render egress (`0.0.0.0/0` for dynamic free-tier IPs, or Render's static outbound IPs on paid tiers).
5. Use the driver connection string with database name `bundle_propensity_db`:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/bundle_propensity_db?retryWrites=true&w=majority
   ```
   *(URL-encode any special characters in `<password>`. Never commit credentials to Git.)*

---

## 3. Render Python ML Service Configuration (Phase 5)
- **Root Directory:** `ml_service`
- **Runtime:** `Python 3`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/ml-service/health`
- **Environment Variables:**
  - `PYTHON_VERSION` = `3.11.9`
  - `ALLOWED_ORIGINS` = `*` *(or the Render Node backend URL)*
  - `LLM_PROVIDER` = `fallback` *(or `openai` / `gemini` with corresponding API key)*
  - `OPENAI_API_KEY` = *(optional)*
  - `GEMINI_API_KEY` = *(optional)*

---

## 4. Render Node.js Backend Configuration (Phase 6)
- **Root Directory:** `server`
- **Runtime:** `Node`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `MONGODB_URI` = `mongodb+srv://<username>:<password>@<cluster-url>/bundle_propensity_db?retryWrites=true&w=majority`
  - `JWT_SECRET` = `<strong-random-64-char-secret>`
  - `JWT_EXPIRES_IN` = `7d`
  - `ML_SERVICE_URL` = `https://product-bundle-propensity-modeler.onrender.com`
  - `CLIENT_URL` = `https://productbundlepropensitymodeler-clie.vercel.app`
  - `CORS_ORIGINS` = `https://productbundlepropensitymodeler-clie.vercel.app`
  - `ADMIN_EMAIL` = `admin@propensity.ai`
  - `ADMIN_PASSWORD` = `<strong-admin-password>`

---

## 5. Vercel Frontend Configuration (Phase 7)
- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Configured in [client/vercel.json](../client/vercel.json) (`/(.*) -> /index.html`).
- **Environment Variable:**
  - `VITE_API_URL` = `https://product-bundle-propensity-modeler-1.onrender.com`

---

## 6. Updating, Troubleshooting & Security
- **Redeploying:** Push commits to `main` on GitHub; Render and Vercel automatically rebuild connected services. If ML artifacts are updated, run `POST /api/admin/sync-catalog` (or click **Rerun FP-Growth & Sync** / **Refresh Data** in the Admin Console) to refresh MongoDB Atlas.
- **CORS Issues:** Confirm `CLIENT_URL` and `CORS_ORIGINS` on Render match `https://productbundlepropensitymodeler-clie.vercel.app` without trailing slashes.
- **Cold Starts (Render Free Tier):** Idle Render services sleep after 15 minutes and take ~30–60 seconds to wake on the first request.
- **Security Precautions:**
  - Never commit `.env` files, `MONGODB_URI`, `JWT_SECRET`, or LLM API keys.
  - Rotate `ADMIN_PASSWORD`, `JWT_SECRET`, and MongoDB Atlas credentials regularly, and do not expose `MONGODB_URI` in any `VITE_*` frontend variable.
