import FormData from "form-data";
import fs from "fs";
import axios from "axios";
import { env } from "../config/env.js";
import { AssociationRule } from "../models/AssociationRule.js";
import { Dataset } from "../models/Dataset.js";
import { ModelTraining } from "../models/ModelTraining.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { Recommendation } from "../models/Recommendation.js";
import { User } from "../models/User.js";
import { mlClient } from "../services/mlClient.js";
import { syncCatalogAndMLToMongo } from "../services/seedService.js";

export async function getAdminOverview(_req, res) {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      totalRules,
      totalRecommendations,
      orders,
      latestDataset,
      latestTraining,
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      AssociationRule.countDocuments(),
      Recommendation.countDocuments(),
      Order.find({}, "totalAmount status createdAt").lean(),
      Dataset.findOne().sort({ createdAt: -1 }).lean(),
      ModelTraining.findOne().sort({ createdAt: -1 }).lean(),
    ]);

    const activeOrders = orders.filter((o) => o.status !== "Cancelled");
    const totalRevenue = Number(activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0).toFixed(2));
    const avgOrderValue = activeOrders.length > 0 ? Number((totalRevenue / activeOrders.length).toFixed(2)) : 0;

    const statusCounts = {};
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    res.json({
      kpis: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        totalRecommendations: Math.max(totalRecommendations, totalRules),
        totalAssociationRules: totalRules,
        avgOrderValue,
      },
      orderStatusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      latestDataset,
      latestTraining,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function uploadDataset(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Dataset CSV or Excel file is required." });
    }
    const form = new FormData();
    form.append("file", fs.createReadStream(req.file.path), req.file.originalname);
    if (req.body.column_mapping) {
      form.append("column_mapping", req.body.column_mapping);
    }

    const mlRes = await axios.post(`${env.mlServiceUrl}/api/ml-service/dataset/upload`, form, {
      headers: form.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 240000,
    });

    const data = mlRes.data;
    await Dataset.create({
      fileName: data.metadata?.file_name || req.file.originalname,
      fileFormat: data.metadata?.file_format || "unknown",
      rawRows: data.preprocessing?.raw_rows || data.metadata?.row_count || 0,
      cleanedRows: data.preprocessing?.cleaned_rows || 0,
      columnCount: data.metadata?.column_count || 0,
      uniqueProducts: data.preprocessing?.cleaned_summary?.unique_products || 0,
      uniqueTransactions: data.preprocessing?.cleaned_summary?.unique_transactions || 0,
      uniqueCustomers: data.preprocessing?.cleaned_summary?.unique_customers_excluding_guest || 0,
      columnMapping: data.metadata?.column_mapping || {},
      edaSummary: data.eda_summary || {},
      preprocessingSummary: data.preprocessing?.cleaned_summary || {},
      uploadedBy: req.user?._id || null,
    });

    // Re-sync catalog after new dataset
    const syncInfo = await syncCatalogAndMLToMongo(req.user?._id || null);

    res.json({ ...data, syncInfo });
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getDatasetSummary(_req, res) {
  try {
    const mlRes = await mlClient.get("/dataset/summary");
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getDatasetEda(_req, res) {
  try {
    const mlRes = await mlClient.get("/dataset/eda");
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

async function readErrorStream(stream) {
  if (!stream || typeof stream.on !== "function") return "";
  return new Promise((resolve) => {
    const chunks = [];
    let total = 0;
    stream.on("data", (chunk) => {
      if (total < 4096) {
        chunks.push(Buffer.from(chunk));
        total += chunk.length;
      }
    });
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    stream.on("error", () => resolve(""));
  });
}

export async function downloadCleanedDataset(req, res) {
  try {
    const mlRes = await axios.get(`${env.mlServiceUrl}/api/ml-service/dataset/download-cleaned`, {
      responseType: "stream",
      timeout: 300000,
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    const disposition =
      mlRes.headers["content-disposition"] || 'attachment; filename="cleaned_transactions.csv"';
    const contentType = mlRes.headers["content-type"] || "text/csv; charset=utf-8";

    res.setHeader("Content-Disposition", disposition);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");

    mlRes.data.on("error", (streamErr) => {
      console.error("downloadCleanedDataset stream error:", streamErr);
      if (!res.headersSent) {
        res.status(502).json({ message: "Upstream dataset stream interrupted." });
      } else {
        res.destroy(streamErr);
      }
    });

    req.on("close", () => {
      if (!res.writableEnded && mlRes.data && typeof mlRes.data.destroy === "function") {
        mlRes.data.destroy();
      }
    });

    mlRes.data.pipe(res);
  } catch (err) {
    let status = err.response?.status || 500;
    let detail = err.message;
    if (err.response?.data) {
      const raw = await readErrorStream(err.response.data);
      try {
        const parsed = JSON.parse(raw);
        detail = parsed.detail || parsed.message || detail;
      } catch {
        if (raw) detail = raw.slice(0, 200);
      }
    }
    if (status === 502 || err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT") {
      status = 502;
    }
    console.error("downloadCleanedDataset failed:", {
      status,
      code: err.code,
      message: err.message,
      detail,
      mlServiceUrl: env.mlServiceUrl,
    });
    if (!res.headersSent) {
      res.status(status).json({ message: detail || "Failed to download cleaned dataset." });
    }
  }
}

export async function runFpGrowth(req, res) {
  try {
    const mlRes = await mlClient.post("/fp-growth/run", req.body);
    const syncInfo = await syncCatalogAndMLToMongo(req.user?._id || null);
    res.json({ ...mlRes.data, syncInfo });
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getFrequentItemsets(req, res) {
  try {
    const { limit = 100, min_length = 2 } = req.query;
    const mlRes = await mlClient.get(`/fp-growth/itemsets?limit=${limit}&min_length=${min_length}`);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getAssociationRules(req, res) {
  try {
    const { limit = 100 } = req.query;
    const mlRes = await mlClient.get(`/fp-growth/rules?limit=${limit}`);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function trainMlModel(req, res) {
  try {
    const mlRes = await mlClient.post("/ml/train", req.body || {});
    const ev = mlRes.data;
    await ModelTraining.create({
      modelType: ev.model_type || "LinearRegression",
      targetVariable: ev.target_variable || "expected_bundle_revenue",
      status: "completed",
      mae: ev.mae || 0,
      mse: ev.mse || 0,
      rmse: ev.rmse || 0,
      r2Score: ev.r2_score || 0,
      trainSamples: ev.train_samples || 0,
      testSamples: ev.test_samples || 0,
      coefficients: ev.coefficients || [],
      trainedBy: req.user?._id || null,
    });
    await syncCatalogAndMLToMongo(req.user?._id || null);
    res.json(ev);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getMlMetrics(_req, res) {
  try {
    const mlRes = await mlClient.get("/ml/metrics");
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getMlPredictions(req, res) {
  try {
    const { limit = 100 } = req.query;
    const mlRes = await mlClient.get(`/ml/predictions?limit=${limit}`);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getRagStatus(_req, res) {
  try {
    const mlRes = await mlClient.get("/rag/status");
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function rebuildRagIndex(_req, res) {
  try {
    const mlRes = await mlClient.post("/rag/rebuild");
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function queryRag(req, res) {
  try {
    const mlRes = await mlClient.post("/rag/query", req.body);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function aiChat(req, res) {
  try {
    const mlRes = await mlClient.post("/ai/chat", req.body);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function syncCatalogHandler(req, res) {
  try {
    const result = await syncCatalogAndMLToMongo(req.user?._id || null);
    res.json({ message: "Catalog and ML rules synced to MongoDB.", ...result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
