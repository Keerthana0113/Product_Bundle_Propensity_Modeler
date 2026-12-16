# Production Deployment Guide — AAYKE / Product Bundle Propensity Modeler

## 1. Repository & Service Endpoints
- **GitHub Repository:** `https://github.com/Keerthana0113/Product_Bundle_Propensity_Modeler`
- **Frontend (Vercel):** `https://<your-vercel-app>.vercel.app`
- **Node.js Backend (Render):** `https://<your-backend-service>.onrender.com`
  - Health Check: `GET https://<your-backend-service>.onrender.com/api/health`
- **Python FastAPI ML Service (Render):** `https://<your-ml-service>.onrender.com`
  - Health Check: `GET https://<your-ml-service>.onrender.com/api/ml-service/health`
- **Database:** MongoDB Atlas (`bundle_propensity_db`)

---

## 2. MongoDB Atlas Setup (Phase 3)
1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a project (e.g., `AAYKE-Propensity`).
2. Click **Build a Database** -> select the **M0 Free** shared cluster tier and choose your region.
3. Under **Security -> Database Access**, create a database user with **Read and write to any database** permissions. Save the username and password securely.
4. Under **Security -> Network Access**, click **Add IP Address** and allow Render egress (for testing/initial Render free tier without static outbound IPs, add `0.0.0.0/0`; for stricter access, add Render's static outbound IP addresses).
5. Click **Connect -> Drivers (Node.js)** to copy your connection string and set the database name to `bundle_propensity_db`:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/bundle_propensity_db?retryWrites=true&w=majority
   ```
   *(URL-encode any special characters in `<password>`.)*

---

## 3. Deploy Python ML Service to Render (Phase 5)
Create a new **Web Service** on [Render](https://dashboard.render.com/) connected to `Keerthana0113/Product_Bundle_Propensity_Modeler` (`main` branch):
- **Name:** `aayke-ml-service`
- **Root Directory:** `ml_service`
- **Runtime:** `Python 3`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/ml-service/health`
- **Environment Variables:**
  - `PYTHON_VERSION` = `3.11.9`
  - `ALLOWED_ORIGINS` = `*` (or your Render Node backend URL)
  - `LLM_PROVIDER` = `fallback` *(or `openai` / `gemini` if providing an API key)*
  - `OPENAI_API_KEY` = *(optional)*
  - `GEMINI_API_KEY` = *(optional)*

Verify `GET https://<your-ml-service>.onrender.com/api/ml-service/health` returns `"status": "ok"` and all `artifacts` flags are `true`.

---

## 4. Deploy Node.js Backend to Render (Phase 6)
Create a second **Web Service** on Render connected to the same GitHub repository (`main` branch):
- **Name:** `aayke-backend`
- **Root Directory:** `server`
- **Runtime:** `Node`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `MONGODB_URI` = `mongodb+srv://<username>:<password>@<cluster-url>/bundle_propensity_db?retryWrites=true&w=majority`
  - `JWT_SECRET` = `<64-char-random-secret>`
  - `JWT_EXPIRES_IN` = `7d`
  - `ML_SERVICE_URL` = `https://<your-ml-service>.onrender.com`
  - `CLIENT_URL` = `https://<your-vercel-app>.vercel.app` *(update once Vercel URL is created)*
  - `CORS_ORIGINS` = `https://<your-vercel-app>.vercel.app`
  - `ADMIN_EMAIL` = `admin@propensity.ai` *(or your chosen admin email)*
  - `ADMIN_PASSWORD` = `<strong-admin-password>`

Verify `GET https://<your-backend-service>.onrender.com/api/health` returns `"status": "ok"` and `"database": "connected"`.

---

## 5. Deploy React Frontend to Vercel (Phase 7)
Import `Keerthana0113/Product_Bundle_Propensity_Modeler` into [Vercel](https://vercel.com/new):
- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL` = `https://<your-backend-service>.onrender.com`
- `client/vercel.json` handles SPA routing fallback (`/(.*) -> /index.html`).

After Vercel deploys, copy the exact Vercel domain (`https://<your-vercel-app>.vercel.app`) into `CLIENT_URL` and `CORS_ORIGINS` on your Render Node backend and trigger a redeploy.

---

## 6. Updating & Troubleshooting
- **Redeploying updates:** Push commits to `main` on GitHub; Render and Vercel auto-deploy connected branches.
- **CORS Errors:** Verify `CLIENT_URL` on Render matches the exact Vercel URL with `https://` and no trailing slash.
- **Cold Starts (Render Free Tier):** The first request after 15 minutes of inactivity may take 30–60s while Render wakes the container.
- **Security Precautions:** Never commit `.env` files, never embed `MONGODB_URI` or `JWT_SECRET` in `client/`, and rotate `ADMIN_PASSWORD` / `JWT_SECRET` before public sharing.
