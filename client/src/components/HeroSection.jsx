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
    <section className="bg-[#101B36] text-white border-b border-[#19294A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#19294A] border border-[#F2A93B]/35 text-xs font-semibold text-slate-200">
            <span className="w-2 h-2 rounded-full bg-[#F2A93B]" aria-hidden="true" />
            <span>AAYKE (ಆಯ್ಕೆ) • Your Choice. Made Smarter.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
            Find What You Love. Choose What Goes Together.
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
            Discover products you love, explore thoughtful combinations and enjoy smarter shopping
            with AI-powered recommendations.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/products"
              className="px-6 py-3.5 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              Explore Products <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/products?withBundlesOnly=true"
              className="px-6 py-3.5 rounded-xl bg-[#19294A] hover:bg-[#243B6B] border border-[#4B83F5]/35 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              Discover Smart Bundles
            </Link>
          </div>

          <p className="text-xs font-semibold tracking-wide text-[#F2A93B]">
            A little smarter. A lot more thoughtful.
          </p>
        </div>

        {/* Connected Product Composition */}
        <div className="lg:col-span-6">
          <div className="relative bg-[#0A1226] border border-[#19294A] rounded-3xl p-6 sm:p-8 overflow-hidden">
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
              viewBox="0 0 500 320"
              fill="none"
              aria-hidden="true"
            >
              <line x1="130" y1="100" x2="250" y2="165" stroke="#4B83F5" strokeWidth="2" strokeDasharray="5 5" />
              <line x1="370" y1="100" x2="250" y2="165" stroke="#7665E8" strokeWidth="2" strokeDasharray="5 5" />
              <line x1="130" y1="100" x2="370" y2="100" stroke="#19294A" strokeWidth="1.5" />
              <circle cx="250" cy="165" r="24" fill="#19294A" stroke="#F2A93B" strokeWidth="2" />
            </svg>

            <div className="relative z-10 grid grid-cols-2 gap-4 items-center">
              <Link
                to={heroNodes[0]._id ? `/products/${heroNodes[0]._id}` : "/products"}
                className="bg-white rounded-2xl p-3 text-[#18233B] hover:-translate-y-0.5 transition-transform"
              >
                <ProductImage product={heroNodes[0]} className="h-28 w-full" imgClassName="object-contain p-2" />
                <div className="mt-2.5 px-1">
                  <div className="text-[10px] font-bold uppercase text-[#7665E8]">Your Selection</div>
                  <div className="text-xs font-bold truncate">{heroNodes[0].name}</div>
                  <div className="text-xs font-extrabold text-[#101B36] mt-0.5">
                    £{Number(heroNodes[0].price || 3.14).toFixed(2)}
                  </div>
                </div>
              </Link>

              <Link
                to={heroNodes[2]._id ? `/products/${heroNodes[2]._id}` : "/products"}
                className="bg-white rounded-2xl p-3 text-[#18233B] hover:-translate-y-0.5 transition-transform"
              >
                <ProductImage product={heroNodes[2]} className="h-28 w-full" imgClassName="object-contain p-2" />
                <div className="mt-2.5 px-1">
                  <div className="text-[10px] font-bold uppercase text-[#4B83F5]">Picked for You</div>
                  <div className="text-xs font-bold truncate">{heroNodes[2].name}</div>
                  <div className="text-xs font-extrabold text-[#101B36] mt-0.5">
                    £{Number(heroNodes[2].price || 2.08).toFixed(2)}
                  </div>
                </div>
              </Link>

              <div className="col-span-2 flex justify-center pt-1">
                <Link
                  to={heroNodes[1]._id ? `/products/${heroNodes[1]._id}` : "/products?withBundlesOnly=true"}
                  className="w-full sm:w-4/5 bg-[#19294A] border border-[#4B83F5]/40 rounded-2xl p-3.5 flex items-center gap-3.5 hover:border-[#F2A93B]/60 transition-colors"
                >
                  <ProductImage product={heroNodes[1]} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#7665E8] text-white">
                        <Sparkles className="w-3 h-3 text-[#F2A93B]" /> AAYKE Smart Picks
                      </span>
                      <span className="text-[11px] text-[#F2A93B] font-semibold">5% Bundle Savings</span>
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-1">{heroNodes[1].name}</div>
                    <div className="text-[11px] text-slate-300">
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
