import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function PremiumNavbar({ onOpenAI }) {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : "/products");
  };

  const navLinkClass = (path) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? "text-[#7665E8] bg-[#F2F0FD]"
        : "text-[#18233B] hover:text-[#7665E8] hover:bg-[#F5F7FC]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5EAF3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg text-[#18233B] hover:bg-[#F5F7FC]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/" className="flex items-center shrink-0">
            <img
              src="/assets/branding/bundleiq-icon.svg"
              alt="BundleIQ"
              className="h-9 w-9 sm:hidden"
            />
            <img
              src="/assets/branding/bundleiq-logo.svg"
              alt="BundleIQ — Smart Propensity Commerce"
              className="hidden sm:block h-10 w-auto"
            />
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          <Link to="/" className={navLinkClass("/")}>
            Home
          </Link>
          <Link to="/products" className={navLinkClass("/products")}>
            Shop
          </Link>
          <Link to="/#categories" className="px-3 py-2 rounded-lg text-sm font-medium text-[#18233B] hover:text-[#7665E8] hover:bg-[#F5F7FC]">
            Categories
          </Link>
          <Link
            to="/products?withBundlesOnly=true"
            className="px-3 py-2 rounded-lg text-sm font-medium text-[#18233B] hover:text-[#7665E8] hover:bg-[#F5F7FC]"
          >
            AI Bundles
          </Link>
        </nav>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-sm items-center relative">
          <Search className="w-4 h-4 text-[#758198] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKUs..."
            className="w-full pl-10 pr-20 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] focus:bg-white focus:border-[#7665E8] focus:outline-none text-sm text-[#18233B]"
          />
          <button
            type="submit"
            className="absolute right-1.5 px-3 py-1 rounded-lg bg-[#101B36] text-white text-xs font-semibold hover:bg-[#19294A] transition-colors"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAI}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2F0FD] text-[#7665E8] hover:bg-[#E4E0FB] text-sm font-semibold transition-colors"
          >
            <Bot className="w-4 h-4" />
            <span className="hidden sm:inline">AI Assistant</span>
          </button>

          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#101B36] text-white hover:bg-[#19294A] text-sm font-semibold transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden xl:inline">Admin</span>
            </Link>
          )}

          {user && (
            <Link
              to="/orders"
              className="p-2 rounded-xl text-[#18233B] hover:bg-[#F5F7FC] transition-colors"
              title="My Orders"
              aria-label="My Orders"
            >
              <Package className="w-5 h-5" />
            </Link>
          )}

          <Link
            to="/cart"
            className="relative p-2 rounded-xl text-[#18233B] hover:bg-[#F5F7FC] transition-colors"
            title="Shopping Cart"
            aria-label="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cart.totalQuantity > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7665E8] text-white text-[10px] font-bold flex items-center justify-center">
                {cart.totalQuantity}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1 pl-1.5 border-l border-[#E5EAF3]">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-[#F5F7FC] text-sm font-medium text-[#18233B]"
              >
                <User className="w-4 h-4 text-[#7665E8]" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl text-[#758198] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-[#101B36] text-white text-sm font-semibold hover:bg-[#19294A] transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5EAF3] bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#101B36] text-white text-xs font-semibold">
              Go
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#F5F7FC] font-medium text-[#18233B]">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#F5F7FC] font-medium text-[#18233B]">
              Shop Catalog
            </Link>
            <Link to="/products?withBundlesOnly=true" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#F2F0FD] font-medium text-[#7665E8]">
              AI Bundles
            </Link>
            <Link to="/orders" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#F5F7FC] font-medium text-[#18233B]">
              Orders
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
