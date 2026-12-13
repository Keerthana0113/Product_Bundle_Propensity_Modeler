import React from "react";
import ProductCard from "./ProductCard";

export default function ProductGrid({ products = [], loading = false, columns = "lg:grid-cols-4" }) {
  if (loading) {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${columns} gap-5`}>
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-80 rounded-2xl bg-white border border-[#E5EAF3] animate-pulse" />
        ))}
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5EAF3] p-12 text-center text-sm text-[#758198] card-shadow">
        No matching products found. Try adjusting your search or filter selections.
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${columns} gap-5`}>
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}
