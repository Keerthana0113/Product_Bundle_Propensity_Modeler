import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  LayoutDashboard,
  LogOut,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar({ onOpenAI }) {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : "/products");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-800 to-brand-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-navy-900 text-lg tracking-tight">BundleIQ</span>
            <span className="hidden sm:block text-[10px] font-medium text-slate-500 uppercase tracking-wider">
              Propensity Modeler
            </span>
          </div>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:flex items-center relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKU codes, or categories..."
            className="w-full pl-10 pr-20 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-brand-500 focus:outline-none text-sm text-navy-900"
          />
          <button
            type="submit"
            className="absolute right-1.5 px-3 py-1 rounded-lg bg-navy-800 text-white text-xs font-semibold hover:bg-brand-600 transition-colors"
          >
            Search
          </button>
        </form>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/products"
            className="px-3 py-2 rounded-xl text-sm font-medium text-navy-700 hover:bg-slate-100 transition-colors"
          >
            Catalog
          </Link>

          <button
            onClick={onOpenAI}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-sm font-semibold transition-colors"
          >
            <Bot className="w-4 h-4" />
            <span className="hidden sm:inline">AI Assistant</span>
          </button>

          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-navy-800 text-white hover:bg-navy-700 text-sm font-semibold transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden lg:inline">Admin</span>
            </Link>
          )}

          {user && (
            <Link
              to="/orders"
              className="p-2 rounded-xl text-navy-700 hover:bg-slate-100 transition-colors"
              title="My Orders"
            >
              <Package className="w-5 h-5" />
            </Link>
          )}

          <Link
            to="/cart"
            className="relative p-2 rounded-xl text-navy-700 hover:bg-slate-100 transition-colors"
            title="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cart.totalQuantity > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                {cart.totalQuantity}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-sm font-medium text-navy-900"
              >
                <User className="w-4 h-4 text-brand-600" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                onClick={logout}
                className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
