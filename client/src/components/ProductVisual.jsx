import React from "react";
import {
  Coffee,
  Flower2,
  Gift,
  Lamp,
  Package,
  PenTool,
  ShoppingBag,
  Sparkles,
  Box,
} from "lucide-react";

const CATEGORY_STYLE = {
  "Home Decor & Lighting": { bg: "from-indigo-50 to-purple-100", text: "text-indigo-700", Icon: Lamp },
  "Kitchen & Dining": { bg: "from-sky-50 to-indigo-100", text: "text-sky-700", Icon: Coffee },
  "Bags & Accessories": { bg: "from-violet-50 to-fuchsia-100", text: "text-violet-700", Icon: ShoppingBag },
  "Gifts & Seasonal": { bg: "from-rose-50 to-indigo-100", text: "text-rose-700", Icon: Gift },
  "Stationery & Craft": { bg: "from-amber-50 to-orange-100", text: "text-amber-700", Icon: PenTool },
  "Garden & Outdoor": { bg: "from-emerald-50 to-teal-100", text: "text-emerald-700", Icon: Flower2 },
  "Storage & Organization": { bg: "from-slate-100 to-indigo-100", text: "text-slate-700", Icon: Box },
  "Toys & Novelty": { bg: "from-purple-50 to-pink-100", text: "text-purple-700", Icon: Sparkles },
};

export default function ProductVisual({ product, className = "h-44 w-full" }) {
  if (product?.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        className={`${className} object-cover rounded-xl bg-slate-100`}
      />
    );
  }

  const cat = product?.categoryName || "General Merchandise";
  const cfg = CATEGORY_STYLE[cat] || {
    bg: "from-slate-100 to-blue-100",
    text: "text-navy-700",
    Icon: Package,
  };
  const { Icon } = cfg;

  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br ${cfg.bg} border border-slate-200/70 flex flex-col items-center justify-center p-4 relative overflow-hidden`}
    >
      <div className="w-14 h-14 rounded-2xl bg-white/85 shadow-sm flex items-center justify-center mb-2">
        <Icon className={`w-7 h-7 ${cfg.text}`} />
      </div>
      <span className="text-[11px] font-semibold tracking-wider uppercase text-navy-700/75 bg-white/75 px-2.5 py-0.5 rounded-full">
        SKU {product?.stockCode || "ITEM"}
      </span>
    </div>
  );
}
