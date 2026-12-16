import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, ShoppingCart, Sparkles } from "lucide-react";
import ProductImage from "./ProductImage";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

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
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-[#EAD8C4] card-shadow hover:card-shadow-hover hover:-translate-y-0.5 hover:border-[#C7652B]/70 transition-all duration-200 flex flex-col overflow-hidden">
      <Link to={`/products/${product._id}`} className="block p-3 pb-0 relative">
        <ProductImage
          product={product}
          className="h-52 w-full"
          imgClassName="object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {product.isFeatured && (
          <span className="absolute top-5 left-5 z-20 inline-flex items-center gap-1 bg-[#4A2D22]/90 text-[#FFF8F0] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
            <Sparkles className="w-3 h-3 text-[#E58A45]" /> AAYKE Pick
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col bg-white">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#C7652B] mb-1 truncate">
          {product.categoryName}
        </div>
        <Link
          to={`/products/${product._id}`}
          className="text-sm font-bold text-[#35251D] line-clamp-2 group-hover:text-[#A9471D] transition-colors min-h-[2.5rem]"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-center justify-between text-xs text-[#806D5E]">
          <span>SKU {product.stockCode}</span>
          {product.transactionCount > 0 && (
            <span>{product.transactionCount.toLocaleString()} orders</span>
          )}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#F3E6D6]">
          <span className="text-lg font-extrabold text-[#4A2D22]">
            £{Number(product.price).toFixed(2)}
          </span>
          <div className="flex items-center gap-1.5">
            <Link
              to={`/products/${product._id}`}
              className="p-2 rounded-xl border border-[#EAD8C4] text-[#76513B] hover:text-[#4A2D22] hover:bg-[#FFF8F0] hover:border-[#C7652B] transition-colors"
              title="View details & smart bundles"
              aria-label={`View details for ${product.name}`}
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={adding || !product.isAvailable}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 ${
                added
                  ? "bg-[#2E7D4F] text-white"
                  : "bg-[#C7652B] text-white hover:bg-[#A9471D]"
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              {adding ? "..." : added ? "Added" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
