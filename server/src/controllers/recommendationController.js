import mongoose from "mongoose";
import { AssociationRule } from "../models/AssociationRule.js";
import { Bundle } from "../models/Bundle.js";
import { Product } from "../models/Product.js";
import { Recommendation } from "../models/Recommendation.js";
import { mlClient } from "../services/mlClient.js";

async function resolveProduct(idOrCode) {
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    const p = await Product.findById(idOrCode).lean();
    if (p) return p;
  }
  return Product.findOne({ stockCode: String(idOrCode).toUpperCase() }).lean();
}

export async function getProductRecommendations(req, res) {
  try {
    const anchor = await resolveProduct(req.params.productId);
    if (!anchor) {
      return res.status(404).json({ message: "Product not found." });
    }

    const topK = Number(req.query.topK || 5);
    const mlRes = await mlClient.get(`/recommendations/${encodeURIComponent(anchor.stockCode)}?top_k=${topK}`);
    const mlData = mlRes.data;

    const rawBundles = mlData.bundles || [];
    const allCodes = [
      ...new Set(
        rawBundles.flatMap((b) => [
          ...(b.recommended_items || []).map((i) => i.stock_code),
          ...(b.required_co_antecedents || []).map((i) => i.stock_code),
        ])
      ),
    ];
    const dbProducts = await Product.find({ stockCode: { $in: allCodes } }).lean();
    const dbMap = new Map(dbProducts.map((p) => [p.stockCode, p]));

    const hydratedBundles = [];
    const bundleIds = [];

    for (const b of rawBundles) {
      const items = (b.recommended_items || [])
        .filter((i) => i.stock_code !== anchor.stockCode)
        .map((i) => {
          const dbP = dbMap.get(i.stock_code);
          return {
            _id: dbP?._id || null,
            stockCode: i.stock_code,
            name: dbP?.name || i.name,
            categoryName: dbP?.categoryName || i.category,
            price: dbP?.price ?? i.price,
            imageUrl: dbP?.imageUrl || "",
            isAvailable: dbP?.isAvailable ?? true,
            transactionCount: i.transaction_count,
            reason: `Bought together in ~${b.estimated_co_occurrences?.toLocaleString() || 0} orders (${(b.confidence * 100).toFixed(1)}% confidence, ${b.lift.toFixed(2)}x lift)`,
          };
        });

      const coAntecedents = (b.required_co_antecedents || []).map((i) => {
        const dbP = dbMap.get(i.stock_code);
        return {
          _id: dbP?._id || null,
          stockCode: i.stock_code,
          name: dbP?.name || i.name,
          categoryName: dbP?.categoryName || i.category,
          price: dbP?.price ?? i.price,
          imageUrl: dbP?.imageUrl || "",
          isAvailable: dbP?.isAvailable ?? true,
        };
      });

      if (items.length === 0) continue;

      const individualTotal = Number(
        (
          anchor.price +
          coAntecedents.reduce((acc, it) => acc + Number(it.price || 0), 0) +
          items.reduce((acc, it) => acc + Number(it.price || 0), 0)
        ).toFixed(2)
      );

      // Persist/update bundle record in MongoDB
      const bundleDoc = await Bundle.findOneAndUpdate(
        { ruleId: b.rule_id, anchorStockCode: anchor.stockCode },
        {
          ruleId: b.rule_id,
          anchorStockCode: anchor.stockCode,
          anchorProduct: anchor._id,
          recommendedProducts: items.map((i) => i._id).filter(Boolean),
          recommendedStockCodes: items.map((i) => i.stockCode),
          support: b.support,
          confidence: b.confidence,
          lift: b.lift,
          leverage: b.leverage,
          conviction: b.conviction,
          estimatedCoOccurrences: b.estimated_co_occurrences,
          ruleStrengthScore: b.rule_strength_score,
          predictedBundleRevenue: b.predicted_bundle_revenue,
          combinedBundleScore: b.combined_bundle_score,
          individualTotalPrice: individualTotal,
        },
        { upsert: true, new: true }
      );
      bundleIds.push(bundleDoc._id);

      hydratedBundles.push({
        bundleId: bundleDoc._id,
        ruleId: b.rule_id,
        isSingleAntecedent: b.is_single_antecedent !== false,
        antecedentCodes: b.antecedent_codes || [anchor.stockCode],
        antecedentNames: b.antecedent_names || anchor.name,
        requiredCoAntecedents: coAntecedents,
        selectedProduct: anchor,
        recommendedItems: items,
        support: b.support,
        confidence: b.confidence,
        lift: b.lift,
        leverage: b.leverage,
        conviction: b.conviction,
        estimatedCoOccurrences: b.estimated_co_occurrences,
        ruleStrengthScore: b.rule_strength_score,
        predictedBundleRevenue: b.predicted_bundle_revenue,
        combinedBundleScore: b.combined_bundle_score,
        individualTotalPrice: individualTotal,
      });
    }

    if (bundleIds.length > 0) {
      await Recommendation.findOneAndUpdate(
        { anchorStockCode: anchor.stockCode },
        {
          anchorProduct: anchor._id,
          anchorStockCode: anchor.stockCode,
          bundles: bundleIds,
          rankingMethodology: mlData.ranking_methodology || "",
          generatedAt: new Date(),
        },
        { upsert: true }
      );
    }

    res.json({
      selectedProduct: anchor,
      bundles: hydratedBundles,
      rankingMethodology: mlData.ranking_methodology,
      message: mlData.message || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getRecommendationExplanation(req, res) {
  try {
    const anchor = await resolveProduct(req.params.productId);
    if (!anchor) {
      return res.status(404).json({ message: "Product not found." });
    }
    const { ruleId } = req.query;
    const url = `/recommendations/${encodeURIComponent(anchor.stockCode)}/explanation${
      ruleId ? `?rule_id=${encodeURIComponent(ruleId)}` : ""
    }`;
    const mlRes = await mlClient.get(url);
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ message: err.response?.data?.detail || err.message });
  }
}

export async function getFeaturedBundles(_req, res) {
  try {
    const topRules = await AssociationRule.find({})
      .sort({ combinedBundleScore: -1, lift: -1 })
      .limit(18)
      .lean();

    if (topRules.length === 0) {
      return res.json({ bundles: [] });
    }

    const codes = [
      ...new Set(topRules.flatMap((r) => [...(r.antecedentCodes || []), ...(r.consequentCodes || [])])),
    ];
    const products = await Product.find({ stockCode: { $in: codes } }).lean();
    const pMap = new Map(products.map((p) => [p.stockCode, p]));

    const bundles = [];
    const seenPairs = new Set();

    for (const r of topRules) {
      const ant = (r.antecedentCodes || []).map((c) => pMap.get(c)).filter(Boolean);
      const con = (r.consequentCodes || []).map((c) => pMap.get(c)).filter(Boolean);
      if (ant.length === 0 || con.length === 0) continue;

      const pairKey = [...ant, ...con].map((p) => p.stockCode).sort().join("|");
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const allItems = [...ant, ...con];
      const totalPrice = Number(allItems.reduce((s, p) => s + Number(p.price || 0), 0).toFixed(2));
      bundles.push({
        ruleId: r.ruleId,
        anchorProduct: ant[0],
        antecedents: ant,
        consequents: con,
        support: r.support,
        confidence: r.confidence,
        lift: r.lift,
        predictedBundleRevenue: r.predictedBundleRevenue,
        combinedBundleScore: r.combinedBundleScore,
        individualTotalPrice: totalPrice,
      });
      if (bundles.length >= 6) break;
    }

    res.json({ bundles });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
