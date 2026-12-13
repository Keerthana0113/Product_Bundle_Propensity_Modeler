import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Sparkles, TrendingUp } from "lucide-react";
import ProductVisual from "./ProductVisual";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    setAdding(true);
    try {
      await addToCart(product._id, 1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <Link
      to={`/products/${product._id}`}
      className="group bg-white rounded-2xl border border-slate-200/80 card-shadow hover:border-brand-500/50 hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden"
    >
      <div className="p-3 pb-0 relative">
        <ProductVisual product={product} className="h-44 w-full" />
        {product.isFeatured && (
          <span className="absolute top-5 left-5 inline-flex items-center gap-1 bg-navy-900/90 text-white text-[11px] font-medium px-2.5 py-1 rounded-full">
            <Sparkles className="w-3 h-3 text-brand-500" /> Top Pick
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-600 mb-1">
          {product.categoryName}
        </div>
        <h3 className="text-sm font-semibold text-navy-900 line-clamp-2 group-hover:text-brand-600 transition-colors min-h-[2.5rem]">
          {product.name}
        </h3>

        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          <span>{product.transactionCount?.toLocaleString() || 0} orders</span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
          <div>
            <span className="text-lg font-bold text-navy-900">£{Number(product.price).toFixed(2)}</span>
          </div>
          <button
            onClick={handleQuickAdd}
            disabled={adding || !product.isAvailable}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {adding ? "Adding..." : "Add"}
          </button>
        </div>
      </div>
    </Link>
  );
}
