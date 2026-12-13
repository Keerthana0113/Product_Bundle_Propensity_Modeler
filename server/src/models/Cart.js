import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [{ type: mongoose.Schema.Types.ObjectId, ref: "CartItem" }],
    bundleDiscountPct: { type: Number, default: 5 },
  },
  { timestamps: true }
);

export const Cart = mongoose.model("Cart", cartSchema);
