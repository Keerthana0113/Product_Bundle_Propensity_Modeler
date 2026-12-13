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
          ? "border-[#7665E8] ring-2 ring-[#7665E8]/15"
          : "border-[#E5EAF3] opacity-75 hover:opacity-100"
      }`}
    >
      <span className="text-[#7665E8] shrink-0">
        {checked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-[#758198]" />}
      </span>

      <ProductImage product={item} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F2F0FD] text-[#7665E8]">
            {badgeLabel}
          </span>
          <span className="text-xs text-[#758198]">SKU {item.stockCode}</span>
        </div>
        <Link
          to={item._id ? `/products/${item._id}` : "#"}
          onClick={(e) => e.stopPropagation()}
          className="font-bold text-sm text-[#18233B] hover:text-[#7665E8] block truncate mt-0.5"
        >
          {item.name}
        </Link>
        {item.reason && <p className="text-xs text-[#758198] mt-0.5">{item.reason}</p>}
      </div>

      <div className="text-right shrink-0">
        <div className="text-base font-extrabold text-[#101B36]">£{Number(item.price).toFixed(2)}</div>
      </div>
    </div>
  );
}
