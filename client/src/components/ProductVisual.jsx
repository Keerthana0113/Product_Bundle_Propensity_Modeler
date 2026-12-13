import React from "react";
import ProductImage from "./ProductImage";

export default function ProductVisual({ product, className = "h-44 w-full" }) {
  return <ProductImage product={product} className={className} />;
}
