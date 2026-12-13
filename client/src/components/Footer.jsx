import React from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 text-white font-bold text-lg mb-3">
            <Sparkles className="w-5 h-5 text-brand-500" />
            <span>BundleIQ — Product Bundle Propensity Modeler</span>
          </div>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed">
            AI-powered e-commerce recommendation system combining FP-Growth association rule mining,
            Linear Regression revenue propensity scoring, and FAISS Retrieval-Augmented Generation.
          </p>
        </div>
        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Storefront</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/products" className="hover:text-white">All Products</Link></li>
            <li><Link to="/cart" className="hover:text-white">Shopping Cart</Link></li>
            <li><Link to="/orders" className="hover:text-white">Track Orders</Link></li>
            <li><Link to="/profile" className="hover:text-white">Account Profile</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Intelligence Stack</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>MLxtend FP-Growth Mining</li>
            <li>Scikit-Learn Linear Regression</li>
            <li>FAISS Vector Knowledge Base</li>
            <li>Grounded RAG Explanations</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-800 py-4 text-center text-xs text-slate-500">
        Product Bundle Propensity Modeler • Built with React, Node.js, MongoDB, FastAPI, MLxtend & FAISS
      </div>
    </footer>
  );
}
