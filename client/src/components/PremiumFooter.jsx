import React from "react";
import { Link } from "react-router-dom";

export default function PremiumFooter() {
  return (
    <footer className="bg-[#4A2D22] text-[#F3E6D6] mt-20 border-t border-[#76513B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <img
            src="/assets/branding/aayke-logo-light.svg"
            alt="AAYKE (ಆಯ್ಕೆ) — Your Choice. Made Smarter."
            className="h-14 w-auto"
          />
          <p className="text-sm text-[#F3E6D6]/90 max-w-md leading-relaxed">
            <strong className="text-white">AAYKE (ಆಯ್ಕೆ)</strong> means <em>Choice</em>. Discover
            better, choose smarter, and shop together with curated homeware, gifts, and AI-powered
            combinations built from real purchasing insights.
          </p>
          <p className="text-xs font-semibold text-[#E58A45]">
            Your Choice. Made Smarter. • A little smarter. A lot more thoughtful.
          </p>
        </div>

        <div className="md:col-span-3">
          <h4 className="text-white font-bold text-sm mb-3.5 tracking-wide">Shop &amp; Explore</h4>
          <ul className="space-y-2.5 text-sm text-[#F3E6D6]/85">
            <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
            <li><Link to="/products" className="hover:text-white transition-colors">Shop Catalogue</Link></li>
            <li><Link to="/products?withBundlesOnly=true" className="hover:text-white transition-colors">AAYKE Smart Picks</Link></li>
            <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Cart</Link></li>
            <li><Link to="/orders" className="hover:text-white transition-colors">Order Tracking</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h4 className="text-white font-bold text-sm tracking-wide">Smart Shopping Intelligence</h4>
          <p className="text-xs text-[#F3E6D6]/85 leading-relaxed">
            Powered by FP-Growth association rule mining, Linear Regression bundle revenue
            prediction, and FAISS Retrieval-Augmented Generation. Built as a 5th Semester Academic
            Project.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {["AAYKE Smart Picks", "FP-Growth", "Linear Regression", "FAISS RAG"].map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-md bg-[#76513B]/60 border border-[#D9AD7A]/40 text-[11px] font-semibold text-[#FFF8F0]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#35251D] py-4 border-t border-[#76513B]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#D9AD7A]">
          <span>© {new Date().getFullYear()} AAYKE (ಆಯ್ಕೆ) — Your Choice. Made Smarter.</span>
          <span>Discover better. Choose smarter. Shop together.</span>
        </div>
      </div>
    </footer>
  );
}
