import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    stockCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    categoryName: { type: String, required: true, index: true },
    imageUrl: { type: String, default: "" },
    stock: { type: Number, default: 100, min: 0 },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    historicalUnitsSold: { type: Number, default: 0 },
    historicalRevenue: { type: Number, default: 0 },
    transactionCount: { type: Number, default: 0 },
    popularityRank: { type: Number, default: 9999 },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", categoryName: "text", stockCode: "text" });

export const Product = mongoose.model("Product", productSchema);
