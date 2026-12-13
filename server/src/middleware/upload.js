import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsRoot = path.resolve(__dirname, "../../uploads");
const productUploadsDir = path.join(uploadsRoot, "products");
const datasetUploadsDir = path.join(uploadsRoot, "datasets");

fs.mkdirSync(productUploadsDir, { recursive: true });
fs.mkdirSync(datasetUploadsDir, { recursive: true });

export const uploadProductImage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, productUploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".png";
      cb(null, `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadDatasetFile = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, datasetUploadsDir),
    filename: (_req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      cb(null, `${Date.now()}_${safeName}`);
    },
  }),
  limits: { fileSize: 150 * 1024 * 1024 },
});
