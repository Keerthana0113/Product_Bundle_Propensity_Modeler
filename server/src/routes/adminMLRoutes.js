import express from "express";
import {
  aiChat,
  downloadCleanedDataset,
  getAdminOverview,
  getAssociationRules,
  getDatasetEda,
  getDatasetSummary,
  getFrequentItemsets,
  getMlMetrics,
  getMlPredictions,
  getRagStatus,
  queryRag,
  rebuildRagIndex,
  runFpGrowth,
  syncCatalogHandler,
  trainMlModel,
  uploadDataset,
} from "../controllers/adminMLController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { uploadDatasetFile } from "../middleware/upload.js";

const router = express.Router();

// Admin overview & catalog sync
router.get("/admin/overview", requireAuth, requireAdmin, getAdminOverview);
router.post("/admin/sync-catalog", requireAuth, requireAdmin, syncCatalogHandler);

// Dataset endpoints
router.post("/dataset/upload", requireAuth, requireAdmin, uploadDatasetFile.single("file"), uploadDataset);
router.get("/dataset/summary", requireAuth, requireAdmin, getDatasetSummary);
router.get("/dataset/eda", requireAuth, requireAdmin, getDatasetEda);
router.get("/dataset/download-cleaned", requireAuth, requireAdmin, downloadCleanedDataset);

// FP-Growth endpoints
router.post("/fp-growth/run", requireAuth, requireAdmin, runFpGrowth);
router.get("/fp-growth/itemsets", getFrequentItemsets);
router.get("/fp-growth/rules", getAssociationRules);

// Linear Regression ML endpoints
router.post("/ml/train", requireAuth, requireAdmin, trainMlModel);
router.get("/ml/metrics", getMlMetrics);
router.get("/ml/predictions", getMlPredictions);

// RAG & Generative AI endpoints
router.get("/rag/status", getRagStatus);
router.post("/rag/rebuild", requireAuth, requireAdmin, rebuildRagIndex);
router.post("/rag/query", queryRag);
router.post("/ai/chat", aiChat);

export default router;
