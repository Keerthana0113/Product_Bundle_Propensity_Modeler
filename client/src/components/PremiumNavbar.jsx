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
    `px-3 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
      location.pathname === path
        ? "text-[#C7652B] bg-[#F3E6D6]"
        : "text-[#4A2D22] hover:text-[#C7652B] hover:bg-[#FFF8F0]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#EAD8C4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg text-[#4A2D22] hover:bg-[#FFF8F0]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/" className="flex items-center shrink-0">
            <img
              src="/assets/branding/aayke-icon.png"
              alt="AAYKE (ಆಯ್ಕೆ)"
              className="h-9 w-9 sm:hidden object-contain"
            />
            <img
              src="/assets/branding/aayke-logo.png"
              alt="AAYKE (ಆಯ್ಕೆ) — Your Choice. Made Smarter."
              className="hidden sm:block h-11 w-auto object-contain"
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
          <Link
            to="/#categories"
            className="px-3 py-2 rounded-lg text-sm font-semibold text-[#4A2D22] hover:text-[#C7652B] hover:bg-[#FFF8F0] whitespace-nowrap"
          >
            Categories
          </Link>
          <Link
            to="/products?withBundlesOnly=true"
            className="px-3 py-2 rounded-lg text-sm font-semibold text-[#4A2D22] hover:text-[#C7652B] hover:bg-[#FFF8F0] whitespace-nowrap"
          >
            Discover Bundles
          </Link>
        </nav>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xs xl:max-w-sm items-center relative">
          <Search className="w-4 h-4 text-[#806D5E] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKUs..."
            className="w-full pl-10 pr-20 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm text-[#35251D]"
          />
          <button
            type="submit"
            className="absolute right-1.5 px-3 py-1 rounded-lg bg-[#C7652B] text-white text-xs font-semibold hover:bg-[#A9471D] transition-colors"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenAI}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#F3E6D6] text-[#4A2D22] hover:bg-[#E8D0B5] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            aria-label="Open AAYKE Assistant"
          >
            <Bot className="w-4 h-4 text-[#C7652B]" />
            <span className="hidden sm:inline">AAYKE Assistant</span>
          </button>

          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4A2D22] text-white hover:bg-[#76513B] text-sm font-semibold transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden xl:inline">Admin</span>
            </Link>
          )}

          {user && (
            <Link
              to="/orders"
              className="p-2 rounded-xl text-[#4A2D22] hover:bg-[#FFF8F0] transition-colors"
              title="My Orders"
              aria-label="My Orders"
            >
              <Package className="w-5 h-5" />
            </Link>
          )}

          <Link
            to="/cart"
            className="relative p-2 rounded-xl text-[#4A2D22] hover:bg-[#FFF8F0] transition-colors"
            title="Shopping Cart"
            aria-label="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cart.totalQuantity > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C7652B] text-white text-[10px] font-extrabold flex items-center justify-center">
                {cart.totalQuantity}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1 pl-1.5 border-l border-[#EAD8C4]">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl hover:bg-[#FFF8F0] text-sm font-semibold text-[#4A2D22]"
              >
                <User className="w-4 h-4 text-[#C7652B]" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl text-[#806D5E] hover:text-[#A9471D] hover:bg-[#F3E6D6] transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3 sm:px-4 py-2 rounded-xl bg-[#C7652B] text-white text-xs sm:text-sm font-semibold hover:bg-[#A9471D] transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#EAD8C4] bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#C7652B] text-white text-xs font-semibold">
              Go
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#FFF8F0] font-semibold text-[#4A2D22]">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#FFF8F0] font-semibold text-[#4A2D22]">
              Shop
            </Link>
            <Link to="/products?withBundlesOnly=true" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#F3E6D6] font-semibold text-[#A9471D]">
              Discover Bundles
            </Link>
            <Link to="/orders" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#FFF8F0] font-semibold text-[#4A2D22]">
              Orders
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
