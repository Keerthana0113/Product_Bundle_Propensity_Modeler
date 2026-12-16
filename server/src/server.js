import axios from "axios";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import adminMLRoutes from "./routes/adminMLRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import { ensureInitialSeed } from "./services/seedService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);

const devOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const allowedOrigins = new Set(
  env.nodeEnv === "production"
    ? env.corsOrigins.filter((o) => o !== "*")
    : [...env.corsOrigins, ...devOrigins]
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));

app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

// Proxy ML service static EDA & regression plots so frontend only needs VITE_API_URL
app.get("/ml-static/*", async (req, res) => {
  try {
    const targetUrl = `${env.mlServiceUrl}${req.originalUrl}`;
    const response = await axios.get(targetUrl, {
      responseType: "stream",
      timeout: 30000,
    });
    if (response.headers["content-type"]) {
      res.setHeader("Content-Type", response.headers["content-type"]);
    }
    response.data.pipe(res);
  } catch (err) {
    res.status(err.response?.status || 502).json({ message: "Unable to load ML static asset." });
  }
});

app.get("/api/health", (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    service: "AAYKE Product Bundle Propensity Modeler API",
    database: dbReady ? "connected" : "disconnected",
    environment: env.nodeEnv,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api", adminMLRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

async function start() {
  await connectDB();
  await ensureInitialSeed();
  app.listen(env.port, "0.0.0.0", () => {
    console.log(`Express API listening on 0.0.0.0:${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
