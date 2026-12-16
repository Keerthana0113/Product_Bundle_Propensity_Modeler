import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getCategoryImage } from "../utils/productImageMapper";

export default function CategoryCard({ category }) {
  const imgSrc = getCategoryImage(category.name);

  return (
    <Link
      to={`/products?category=${encodeURIComponent(category.name)}`}
      className="group bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow hover:card-shadow-hover hover:border-[#C7652B] transition-all duration-200 flex items-center gap-4"
    >
      <div className="w-16 h-16 rounded-xl bg-[#FFF8F0] border border-[#EAD8C4] overflow-hidden shrink-0 flex items-center justify-center">
        <img
          src={imgSrc}
          alt={category.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold text-[#4A2D22] group-hover:text-[#C7652B] truncate transition-colors">
          {category.name}
        </h3>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-[#806D5E]">{category.productCount} products</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#806D5E] group-hover:text-[#C7652B] group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>
    </Link>
  );
}
