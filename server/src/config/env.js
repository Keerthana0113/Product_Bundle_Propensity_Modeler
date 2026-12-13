import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bundle_propensity_db",
  jwtSecret: process.env.JWT_SECRET || "pbpm_prod_secret_key_2026_secure",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  mlServiceUrl: process.env.ML_SERVICE_URL || "http://127.0.0.1:8000",
  adminEmail: process.env.ADMIN_EMAIL || "admin@propensity.ai",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin@12345",
};
