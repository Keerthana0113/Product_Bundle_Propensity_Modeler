import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function normalizeOrigin(url) {
  let cleaned = String(url || "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .replace(/\/+$/, "");
  if (!cleaned) return "";
  if (!/^https?:\/\//i.test(cleaned) && cleaned !== "*") {
    const proto = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleaned) ? "http://" : "https://";
    cleaned = `${proto}${cleaned}`;
  }
  return cleaned;
}

const extraOrigins = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || "development";
const clientUrl = normalizeOrigin(process.env.CLIENT_URL || "http://localhost:5173");
const jwtSecret = process.env.JWT_SECRET || (nodeEnv === "production" ? "" : "pbpm_dev_secret_key_change_in_prod");

if (nodeEnv === "production" && !jwtSecret) {
  console.warn("WARNING: JWT_SECRET is not set in production environment.");
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  clientUrl,
  corsOrigins: [...new Set([clientUrl, ...extraOrigins].filter(Boolean))],
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bundle_propensity_db",
  jwtSecret: jwtSecret || "pbpm_fallback_secret_set_env",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  mlServiceUrl: normalizeOrigin(process.env.ML_SERVICE_URL || "http://127.0.0.1:8000"),
  adminEmail: process.env.ADMIN_EMAIL || "admin@propensity.ai",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin@12345",
};
