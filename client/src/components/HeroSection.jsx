import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import ProductImage from "./ProductImage";

export default function HeroSection({ sampleProducts = [] }) {
  const heroNodes = [
    sampleProducts[0] || {
      name: "White Hanging Heart T-Light Holder",
      categoryName: "Home Decor & Lighting",
      stockCode: "85123A",
      price: 3.14,
    },
    sampleProducts[1] || {
      name: "Regency Cakestand 3 Tier",
      categoryName: "Kitchen & Dining",
      stockCode: "22423",
      price: 12.75,
    },
    sampleProducts[2] || {
      name: "Jumbo Bag Red Retrospot",
      categoryName: "Bags & Accessories",
      stockCode: "85099B",
      price: 2.08,
    },
  ];

  return (
    <section className="bg-gradient-to-br from-[#FFF8F0] via-[#F3E6D6] to-[#EAD8C4]/65 border-b border-[#EAD8C4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#D9AD7A] text-xs font-bold text-[#4A2D22] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#C7652B]" aria-hidden="true" />
            <span>AAYKE (ಆಯ್ಕೆ) • Your Choice. Made Smarter.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#4A2D22]">
            Find What You Love. Choose What Goes Together.
          </h1>

          <p className="text-[#76513B] text-base sm:text-lg max-w-xl leading-relaxed">
            Discover products you love, explore thoughtful combinations and enjoy smarter shopping
            with AI-powered recommendations.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/products"
              className="px-6 py-3.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              Explore Products <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/products?withBundlesOnly=true"
              className="px-6 py-3.5 rounded-xl bg-[#4A2D22] hover:bg-[#76513B] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              Discover Smart Bundles
            </Link>
          </div>

          <p className="text-xs font-bold tracking-wide text-[#A9471D]">
            A little smarter. A lot more thoughtful.
          </p>
        </div>

        {/* Connected Product Studio Composition */}
        <div className="lg:col-span-6 min-w-0">
          <div className="relative bg-[#4A2D22] border border-[#76513B] rounded-3xl p-4 sm:p-6 lg:p-8 overflow-hidden shadow-lg">
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-75"
              viewBox="0 0 500 320"
              fill="none"
              aria-hidden="true"
            >
              <line x1="130" y1="100" x2="250" y2="165" stroke="#E58A45" strokeWidth="2" strokeDasharray="5 5" />
              <line x1="370" y1="100" x2="250" y2="165" stroke="#D9AD7A" strokeWidth="2" strokeDasharray="5 5" />
              <line x1="130" y1="100" x2="370" y2="100" stroke="#76513B" strokeWidth="1.5" />
              <circle cx="250" cy="165" r="24" fill="#76513B" stroke="#E58A45" strokeWidth="2" />
            </svg>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-center">
              <Link
                to={heroNodes[0]._id ? `/products/${heroNodes[0]._id}` : "/products"}
                className="bg-white rounded-2xl p-3 text-[#35251D] hover:-translate-y-0.5 transition-transform shadow-sm"
              >
                <ProductImage product={heroNodes[0]} className="h-32 w-full" imgClassName="object-cover" />
                <div className="mt-2.5 px-1">
                  <div className="text-[10px] font-bold uppercase text-[#C7652B]">Your Selection</div>
                  <div className="text-xs font-bold truncate text-[#4A2D22]">{heroNodes[0].name}</div>
                  <div className="text-xs font-extrabold text-[#35251D] mt-0.5">
                    £{Number(heroNodes[0].price || 3.14).toFixed(2)}
                  </div>
                </div>
              </Link>

              <Link
                to={heroNodes[2]._id ? `/products/${heroNodes[2]._id}` : "/products"}
                className="bg-white rounded-2xl p-3 text-[#35251D] hover:-translate-y-0.5 transition-transform shadow-sm"
              >
                <ProductImage product={heroNodes[2]} className="h-32 w-full" imgClassName="object-cover" />
                <div className="mt-2.5 px-1">
                  <div className="text-[10px] font-bold uppercase text-[#A9471D]">Picked for You</div>
                  <div className="text-xs font-bold truncate text-[#4A2D22]">{heroNodes[2].name}</div>
                  <div className="text-xs font-extrabold text-[#35251D] mt-0.5">
                    £{Number(heroNodes[2].price || 2.08).toFixed(2)}
                  </div>
                </div>
              </Link>

              <div className="sm:col-span-2 flex justify-center pt-1">
                <Link
                  to={heroNodes[1]._id ? `/products/${heroNodes[1]._id}` : "/products?withBundlesOnly=true"}
                  className="w-full sm:w-4/5 bg-[#FFF8F0] border border-[#D9AD7A] rounded-2xl p-3.5 flex items-center gap-3.5 hover:border-[#E58A45] transition-colors"
                >
                  <ProductImage product={heroNodes[1]} className="w-16 h-16 shrink-0" imgClassName="object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#C7652B] text-white">
                        <Sparkles className="w-3 h-3 text-[#FFF8F0]" /> AAYKE Smart Picks
                      </span>
                      <span className="text-[11px] text-[#2E7D4F] font-bold">5% Bundle Savings</span>
                    </div>
                    <div className="text-xs font-bold text-[#4A2D22] truncate mt-1">{heroNodes[1].name}</div>
                    <div className="text-[11px] text-[#806D5E]">
                      Thoughtful pairings backed by real shopping patterns
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
