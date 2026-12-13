import mongoose from "mongoose";

const bundleSchema = new mongoose.Schema(
  {
    ruleId: { type: String, required: true, index: true },
    anchorStockCode: { type: String, required: true, index: true },
    anchorProduct: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    recommendedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    recommendedStockCodes: [{ type: String }],
    support: { type: Number, required: true },
    confidence: { type: Number, required: true },
    lift: { type: Number, required: true },
    leverage: { type: Number, default: 0 },
    conviction: { type: Number, default: 1 },
    estimatedCoOccurrences: { type: Number, default: 0 },
    ruleStrengthScore: { type: Number, default: 0 },
    predictedBundleRevenue: { type: Number, default: 0 },
    combinedBundleScore: { type: Number, default: 0 },
    individualTotalPrice: { type: Number, default: 0 },
    explanationCache: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Bundle = mongoose.model("Bundle", bundleSchema);
