import React from "react";
import { Link } from "react-router-dom";

export default function PremiumFooter() {
  return (
    <footer className="bg-[#101B36] text-slate-300 mt-20 border-t border-[#19294A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <img
            src="/assets/branding/bundleiq-logo-light.svg"
            alt="BundleIQ"
            className="h-11 w-auto"
          />
          <p className="text-sm text-slate-300/90 max-w-md leading-relaxed">
            Discover smarter combinations. Shop better bundles. BundleIQ analyzes real retail
            purchasing patterns using FP-Growth association mining, Linear Regression revenue
            propensity modeling, and FAISS Retrieval-Augmented Generation.
          </p>
        </div>

        <div className="md:col-span-3">
          <h4 className="text-white font-bold text-sm mb-3.5 tracking-wide">Navigation</h4>
          <ul className="space-y-2.5 text-sm text-slate-300/80">
            <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
            <li><Link to="/products" className="hover:text-white transition-colors">Product Catalog</Link></li>
            <li><Link to="/products?withBundlesOnly=true" className="hover:text-white transition-colors">AI Bundles</Link></li>
            <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Cart</Link></li>
            <li><Link to="/orders" className="hover:text-white transition-colors">Order Tracking</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h4 className="text-white font-bold text-sm tracking-wide">AI-Powered Architecture</h4>
          <p className="text-xs text-slate-300/80 leading-relaxed">
            5th Semester Academic Project — Product Bundle Propensity Modeler. Built with React,
            Tailwind CSS, Node.js, Express, MongoDB, Python FastAPI, MLxtend FP-Growth, Scikit-learn
            Linear Regression, and FAISS RAG.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {["FP-Growth", "Linear Regression", "FAISS RAG", "MongoDB"].map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-md bg-[#19294A] border border-[#4B83F5]/25 text-[11px] font-semibold text-slate-200"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#0A1226] py-4 border-t border-[#19294A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} BundleIQ — Product Bundle Propensity Modeler</span>
          <span>Association-rule recommendations & simulated checkout for academic demonstration</span>
        </div>
      </div>
    </footer>
  );
}
