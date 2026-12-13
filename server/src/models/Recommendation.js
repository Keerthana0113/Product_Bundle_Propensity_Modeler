import mongoose from "mongoose";

const recommendationSchema = new mongoose.Schema(
  {
    anchorProduct: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    anchorStockCode: { type: String, required: true, index: true },
    bundles: [{ type: mongoose.Schema.Types.ObjectId, ref: "Bundle" }],
    rankingMethodology: { type: String, default: "" },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Recommendation = mongoose.model("Recommendation", recommendationSchema);
