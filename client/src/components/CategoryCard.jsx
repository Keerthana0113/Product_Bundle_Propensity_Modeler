import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getCategoryImage } from "../utils/productImageMapper";

export default function CategoryCard({ category }) {
  const imgSrc = getCategoryImage(category.name);

  return (
    <Link
      to={`/products?category=${encodeURIComponent(category.name)}`}
      className="group bg-white rounded-2xl border border-[#E5EAF3] p-4 card-shadow hover:card-shadow-hover hover:border-[#7665E8]/50 transition-all duration-200 flex items-center gap-4"
    >
      <div className="w-16 h-16 rounded-xl bg-[#F8FAFC] border border-[#E5EAF3] overflow-hidden shrink-0 flex items-center justify-center">
        <img
          src={imgSrc}
          alt={category.name}
          loading="lazy"
          className="w-full h-full object-contain p-1.5 group-hover:scale-105 transition-transform duration-200"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold text-[#18233B] group-hover:text-[#7665E8] truncate transition-colors">
          {category.name}
        </h3>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-[#758198]">{category.productCount} items</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#758198] group-hover:text-[#7665E8] group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>
    </Link>
  );
}
