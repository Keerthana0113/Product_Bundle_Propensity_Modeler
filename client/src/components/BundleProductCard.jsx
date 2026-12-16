import React from "react";
import { Link } from "react-router-dom";
import { CheckSquare, Square } from "lucide-react";
import ProductImage from "./ProductImage";

export default function BundleProductCard({ item, checked, onToggle, badgeLabel = "Recommended Complement" }) {
  return (
    <div
      onClick={() => onToggle(item.stockCode)}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onToggle(item.stockCode);
        }
      }}
      className={`cursor-pointer bg-white rounded-2xl border p-4 flex items-center gap-4 transition-all ${
        checked
          ? "border-[#C7652B] ring-2 ring-[#C7652B]/15"
          : "border-[#EAD8C4] opacity-75 hover:opacity-100"
      }`}
    >
      <span className="text-[#C7652B] shrink-0">
        {checked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-[#806D5E]" />}
      </span>

      <ProductImage product={item} className="w-16 h-16 shrink-0" imgClassName="object-cover" />

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F3E6D6] text-[#A9471D]">
            {badgeLabel}
          </span>
          <span className="text-xs text-[#806D5E]">SKU {item.stockCode}</span>
        </div>
        <Link
          to={item._id ? `/products/${item._id}` : "#"}
          onClick={(e) => e.stopPropagation()}
          className="font-bold text-sm text-[#35251D] hover:text-[#C7652B] block truncate mt-0.5"
        >
          {item.name}
        </Link>
        {item.reason && <p className="text-xs text-[#806D5E] mt-0.5">{item.reason}</p>}
      </div>

      <div className="text-right shrink-0">
        <div className="text-base font-extrabold text-[#4A2D22]">£{Number(item.price).toFixed(2)}</div>
      </div>
    </div>
  );
}
