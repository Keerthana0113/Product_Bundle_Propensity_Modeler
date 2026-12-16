import React, { useEffect, useRef, useState } from "react";
import { getCategoryImage, resolveProductImage } from "../utils/productImageMapper";

export default function ProductImage({
  product,
  src,
  alt,
  className = "h-48 w-full",
  imgClassName = "object-contain p-2",
  rounded = "rounded-xl",
}) {
  const primarySrc = src || resolveProductImage(product);
  const fallbackSrc = getCategoryImage(product?.categoryName);
  const [currentSrc, setCurrentSrc] = useState(primarySrc);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setCurrentSrc(primarySrc);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [primarySrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else if (currentSrc !== "/images/products/ceramic-kitchen-bowl.jpg") {
      setCurrentSrc("/images/products/ceramic-kitchen-bowl.jpg");
    } else {
      setLoaded(true);
    }
  };

  return (
    <div
      className={`${className} ${rounded} bg-[#FFF8F0] border border-[#EAD8C4] overflow-hidden relative flex items-center justify-center`}
    >
      {!loaded && (
        <div className="absolute inset-0 bg-[#F3E6D6]/60 animate-pulse pointer-events-none" aria-hidden="true" />
      )}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt || product?.name || "AAYKE product"}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`relative z-10 w-full h-full ${imgClassName}`}
      />
    </div>
  );
}
