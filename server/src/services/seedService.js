import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "../config/env.js";
import { AssociationRule } from "../models/AssociationRule.js";
import { Category } from "../models/Category.js";
import { Dataset } from "../models/Dataset.js";
import { ModelTraining } from "../models/ModelTraining.js";
import { Product } from "../models/Product.js";
import { User } from "../models/User.js";
import { mlClient } from "./mlClient.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ML_DIR = path.resolve(__dirname, "../../../ml_service");

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function generateProductDescription(item) {
  const cat = item.category || "General Merchandise";
  return `${item.description} — curated ${cat.toLowerCase()} item from our verified retail catalog. Frequently purchased across ${item.transaction_count?.toLocaleString() || "multiple"} customer orders.`;
}

async function loadCatalogItems() {
  try {
    const res = await mlClient.get("/catalog?limit=5000");
    if (Array.isArray(res.data?.products) && res.data.products.length > 0) {
      return res.data.products;
    }
  } catch {
    // Fallback to local filesystem when running monorepo locally
  }
  const catalogPath = path.join(ML_DIR, "data", "processed", "product_catalog.json");
  if (fs.existsSync(catalogPath)) {
    return JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
  }
  return [];
}

export async function syncCatalogAndMLToMongo(userId = null) {
  const catalog = await loadCatalogItems();
  if (!catalog || catalog.length === 0) {
    console.log("Product catalog not available from ML service or disk; skipping catalog sync.");
    return { syncedProducts: 0, syncedRules: 0 };
  }

  // Collect all stock codes referenced in association rules so every recommendation links to a MongoDB Product
  const ruleCodes = new Set();
  let rulesData = [];
  try {
    const res = await mlClient.get("/fp-growth/rules?limit=1500");
    rulesData = res.data?.rules || [];
  } catch {
    const rulesCsvPath = path.join(ML_DIR, "reports", "association_rules.csv");
    if (fs.existsSync(rulesCsvPath)) {
      const lines = fs.readFileSync(rulesCsvPath, "utf-8").split(/\r?\n/).filter(Boolean);
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",");
        if (cols.length >= 3) {
          cols[1].split("|").forEach((c) => ruleCodes.add(c.trim()));
          cols[2].split("|").forEach((c) => ruleCodes.add(c.trim()));
        }
      }
    }
  }

  rulesData.forEach((r) => {
    String(r.antecedent_codes || "").split("|").forEach((c) => ruleCodes.add(c.trim()));
    String(r.consequent_codes || "").split("|").forEach((c) => ruleCodes.add(c.trim()));
  });

  // Select top 600 popular products plus any item appearing in an association rule
  const selectedItems = [];
  const seen = new Set();
  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i];
    const code = String(item.stock_code).toUpperCase();
    if (i < 600 || ruleCodes.has(code)) {
      if (!seen.has(code)) {
        seen.add(code);
        selectedItems.push(item);
      }
    }
  }

  // Upsert Categories
  const categoryNames = [...new Set(selectedItems.map((i) => i.category || "General Merchandise"))];
  const catMap = new Map();
  for (const name of categoryNames) {
    const slug = slugify(name);
    const count = selectedItems.filter((i) => (i.category || "General Merchandise") === name).length;
    const cat = await Category.findOneAndUpdate(
      { slug },
      { name, slug, description: `${name} collection`, productCount: count, isActive: true },
      { upsert: true, new: true }
    );
    catMap.set(name, cat._id);
  }

  // Bulk upsert Products (preserve custom admin-uploaded imageUrl if already set)
  const existingProducts = await Product.find({}, "stockCode imageUrl").lean();
  const existingImgMap = new Map(existingProducts.map((p) => [p.stockCode, p.imageUrl]));

  const bulkOps = selectedItems.map((item, idx) => {
    const code = String(item.stock_code).toUpperCase();
    const catName = item.category || "General Merchandise";
    const price = Math.max(0.5, Number(item.avg_price || item.median_price || 2.99));
    return {
      updateOne: {
        filter: { stockCode: code },
        update: {
          $set: {
            stockCode: code,
            name: String(item.description),
            description: generateProductDescription(item),
            price: Number(price.toFixed(2)),
            category: catMap.get(catName),
            categoryName: catName,
            imageUrl: existingImgMap.get(code) || "",
            stock: 150,
            isAvailable: true,
            isFeatured: idx < 16,
            isTrending: idx < 24 && idx >= 4,
            historicalUnitsSold: Number(item.total_quantity || 0),
            historicalRevenue: Number(item.total_revenue || 0),
            transactionCount: Number(item.transaction_count || 0),
            popularityRank: Number(item.popularity_rank || idx + 1),
          },
        },
        upsert: true,
      },
    };
  });

  if (bulkOps.length > 0) {
    await Product.bulkWrite(bulkOps);
  }

  // Sync Association Rules + Predictions into MongoDB (idempotent upsert via bulkWrite)
  let syncedRules = 0;
  const predMap = new Map();
  try {
    const predRes = await mlClient.get("/ml/predictions?limit=2000");
    (predRes.data?.predictions || []).forEach((p) => {
      predMap.set(p.rule_id, {
        predictedBundleRevenue: Number(p.predicted_bundle_revenue || 0),
        combinedBundleScore: Number(p.combined_bundle_score || 0),
      });
    });
  } catch {
    // Ignore if predictions endpoint not ready
  }

  if (rulesData.length > 0) {
    const ruleBulkOps = rulesData.map((r) => {
      const pred = predMap.get(r.rule_id) || {};
      return {
        updateOne: {
          filter: { ruleId: r.rule_id },
          update: {
            $set: {
              ruleId: r.rule_id,
              antecedentCodes: String(r.antecedent_codes || "").split("|").map((s) => s.trim()).filter(Boolean),
              consequentCodes: String(r.consequent_codes || "").split("|").map((s) => s.trim()).filter(Boolean),
              antecedentNames: r.antecedent_names,
              consequentNames: r.consequent_names,
              support: Number(r.support),
              confidence: Number(r.confidence),
              lift: Number(r.lift),
              leverage: Number(r.leverage || 0),
              conviction: Number(r.conviction || 1),
              ruleStrengthScore: Number(r.rule_strength_score || 0),
              estimatedCoOccurrences: Number(r.estimated_co_occurrences || 0),
              predictedBundleRevenue: pred.predictedBundleRevenue || 0,
              combinedBundleScore: pred.combinedBundleScore || Number(r.rule_strength_score || 0),
            },
          },
          upsert: true,
        },
      };
    });
    await AssociationRule.bulkWrite(ruleBulkOps);
    syncedRules = ruleBulkOps.length;
  }

  // Sync Dataset metadata (HTTP-first via mlClient, disk fallback)
  try {
    let meta = null;
    let prep = null;
    let eda = {};
    try {
      const [sumRes, edaRes] = await Promise.all([
        mlClient.get("/dataset/summary"),
        mlClient.get("/dataset/eda"),
      ]);
      meta = sumRes.data?.metadata;
      prep = sumRes.data?.preprocessing;
      eda = edaRes.data || {};
    } catch {
      const metaPath = path.join(ML_DIR, "data", "raw", "dataset_metadata.json");
      const prepPath = path.join(ML_DIR, "data", "processed", "preprocessing_report.json");
      const edaPath = path.join(ML_DIR, "data", "exploration", "eda_report.json");
      if (fs.existsSync(metaPath) && fs.existsSync(prepPath)) {
        meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
        prep = JSON.parse(fs.readFileSync(prepPath, "utf-8"));
        eda = fs.existsSync(edaPath) ? JSON.parse(fs.readFileSync(edaPath, "utf-8")) : {};
      }
    }
    if (meta && prep) {
      const existingDs = await Dataset.findOne({ fileName: meta.file_name });
      if (!existingDs) {
        await Dataset.create({
          fileName: meta.file_name,
          fileFormat: meta.file_format || "xlsx",
          rawRows: prep.raw_rows || meta.row_count,
          cleanedRows: prep.cleaned_rows || 0,
          columnCount: meta.column_count || 8,
          uniqueProducts: prep.cleaned_summary?.unique_products || 0,
          uniqueTransactions: prep.cleaned_summary?.unique_transactions || 0,
          uniqueCustomers: prep.cleaned_summary?.unique_customers_excluding_guest || 0,
          columnMapping: meta.column_mapping || {},
          edaSummary: { shape: eda.shape, entities: eda.entities },
          preprocessingSummary: prep.cleaned_summary || {},
          uploadedBy: userId,
        });
      }
    }
  } catch {
    // Non-fatal metadata sync
  }

  // Sync ModelTraining metadata (HTTP-first via mlClient, disk fallback)
  try {
    const count = await ModelTraining.countDocuments();
    if (count === 0) {
      let ev = null;
      let fp = {};
      try {
        const [mlRes, isRes] = await Promise.all([
          mlClient.get("/ml/metrics"),
          mlClient.get("/fp-growth/itemsets?limit=1"),
        ]);
        ev = mlRes.data;
        fp = {
          min_support: isRes.data?.config?.min_support,
          min_confidence: isRes.data?.config?.min_confidence,
          frequent_itemsets_count: isRes.data?.total || 0,
          association_rules_count: syncedRules,
        };
      } catch {
        const evalPath = path.join(ML_DIR, "reports", "evaluation_metrics.json");
        const fpPath = path.join(ML_DIR, "reports", "fp_growth_report.json");
        if (fs.existsSync(evalPath)) {
          ev = JSON.parse(fs.readFileSync(evalPath, "utf-8"));
          fp = fs.existsSync(fpPath) ? JSON.parse(fs.readFileSync(fpPath, "utf-8")) : {};
        }
      }
      if (ev) {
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
          fpGrowthConfig: {
            minSupport: fp.min_support || 0.01,
            minConfidence: fp.min_confidence || 0.25,
            maxLen: fp.max_len || 4,
            frequentItemsetsCount: fp.frequent_itemsets_count || 0,
            associationRulesCount: fp.association_rules_count || syncedRules,
          },
          coefficients: ev.coefficients || [],
          trainedBy: userId,
        });
      }
    }
  } catch {
    // Non-fatal training metadata sync
  }

  return { syncedProducts: selectedItems.length, syncedRules };
}

export async function ensureInitialSeed() {
  const existingAdmin = await User.findOne({ email: env.adminEmail.toLowerCase() });
  let adminUser = existingAdmin;
  if (!existingAdmin) {
    const hash = await bcrypt.hash(env.adminPassword, 10);
    adminUser = await User.create({
      name: "System Administrator",
      email: env.adminEmail.toLowerCase(),
      passwordHash: hash,
      role: "admin",
      phone: "+44 20 7946 0921",
      address: {
        street: "100 Data Science Way",
        city: "London",
        postalCode: "EC1A 1BB",
        country: "United Kingdom",
      },
    });
  }

  const demoCustomerEmail = "customer@propensity.ai";
  const existingCustomer = await User.findOne({ email: demoCustomerEmail });
  if (!existingCustomer) {
    const custHash = await bcrypt.hash("Customer@12345", 10);
    await User.create({
      name: "Demo Shopper",
      email: demoCustomerEmail,
      passwordHash: custHash,
      role: "customer",
      phone: "+44 20 7946 0111",
      address: {
        street: "221B Baker Street",
        city: "London",
        postalCode: "NW1 6XE",
        country: "United Kingdom",
      },
    });
  }

  const [productCount, ruleCount] = await Promise.all([
    Product.countDocuments(),
    AssociationRule.countDocuments(),
  ]);
  if (productCount === 0 || ruleCount === 0) {
    await syncCatalogAndMLToMongo(adminUser?._id || null);
  }
}
