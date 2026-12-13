import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    cart: { type: mongoose.Schema.Types.ObjectId, ref: "Cart", required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    fromBundleRuleId: { type: String, default: null },
    isBundleSelection: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CartItem = mongoose.model("CartItem", cartItemSchema);
