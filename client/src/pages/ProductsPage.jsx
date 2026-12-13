import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import ProductGrid from "../components/ProductGrid";
import api from "../services/api";

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "All";
  const sort = searchParams.get("sort") || "popular";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const withBundlesOnly = searchParams.get("withBundlesOnly") === "true";
  const availableOnly = searchParams.get("availableOnly") === "true";
  const page = Number(searchParams.get("page") || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [priceMinInput, setPriceMinInput] = useState(minPrice);
  const [priceMaxInput, setPriceMaxInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(search);
    setPriceMinInput(minPrice);
    setPriceMaxInput(maxPrice);
  }, [search, minPrice, maxPrice]);

  useEffect(() => {
    api.get("/products/categories").then((res) => setCategories(res.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/products", {
        params: {
          search,
          category,
          sort,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          withBundlesOnly,
          availableOnly: availableOnly || undefined,
          page,
          limit: 21,
        },
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.products || []);
        setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, sort, minPrice, maxPrice, withBundlesOnly, availableOnly, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "All" || value === "false") {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  };

  const applyPriceRange = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (priceMinInput) next.set("minPrice", priceMinInput);
    else next.delete("minPrice");
    if (priceMaxInput) next.set("maxPrice", priceMaxInput);
    else next.delete("maxPrice");
    next.delete("page");
    setSearchParams(next);
  };

  const FilterPanel = (
    <div className="bg-white rounded-2xl border border-[#E5EAF3] p-5 card-shadow space-y-6">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#101B36]">
          <Filter className="w-4 h-4 text-[#7665E8]" /> Filter Catalog
        </div>
        {(search || category !== "All" || minPrice || maxPrice || withBundlesOnly || availableOnly) && (
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#18233B]">Category</div>
        <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => updateParam("category", "All")}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
              category === "All" ? "bg-[#101B36] text-white" : "text-[#758198] hover:bg-[#F5F7FC] hover:text-[#18233B]"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => updateParam("category", c.name)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                category === c.name ? "bg-[#101B36] text-white" : "text-[#758198] hover:bg-[#F5F7FC] hover:text-[#18233B]"
              }`}
            >
              <span className="truncate pr-2">{c.name}</span>
              <span className="opacity-75">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <form onSubmit={applyPriceRange} className="space-y-2.5 border-t border-[#E5EAF3] pt-4">
        <div className="text-xs font-bold text-[#18233B]">Price Range (£)</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="Min"
            value={priceMinInput}
            onChange={(e) => setPriceMinInput(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-xs"
          />
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="Max"
            value={priceMaxInput}
            onChange={(e) => setPriceMaxInput(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-xs"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2 rounded-xl bg-[#F5F7FC] hover:bg-[#E5EAF3] text-xs font-bold text-[#101B36] transition-colors"
        >
          Apply Price Filter
        </button>
      </form>

      {/* AI Bundles & Availability */}
      <div className="space-y-2.5 border-t border-[#E5EAF3] pt-4">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18233B]">
            <Sparkles className="w-3.5 h-3.5 text-[#F2A93B]" /> AAYKE Smart Picks Only
          </span>
          <input
            type="checkbox"
            checked={withBundlesOnly}
            onChange={() => updateParam("withBundlesOnly", !withBundlesOnly)}
            className="accent-[#7665E8] w-4 h-4"
          />
        </label>
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-xs font-semibold text-[#18233B]">In Stock Only</span>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={() => updateParam("availableOnly", !availableOnly)}
            className="accent-[#7665E8] w-4 h-4"
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Search + Sort */}
      <div className="bg-white rounded-2xl border border-[#E5EAF3] p-5 card-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#101B36]">Product Catalogue</h1>
          <p className="text-xs text-[#758198] mt-0.5">
            {pagination.total.toLocaleString()} standardized products from verified retail data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam("search", searchInput.trim());
            }}
            className="flex gap-2 flex-1 sm:w-72"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#758198] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name or SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-sm focus:bg-white focus:outline-none focus:border-[#7665E8]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#101B36] text-white text-xs font-semibold hover:bg-[#19294A]"
            >
              Search
            </button>
          </form>

          <select
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            aria-label="Sort products"
            className="px-3 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-xs font-semibold text-[#18233B]"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="revenue">Sort: Highest Revenue</option>
            <option value="price_asc">Sort: Price Low → High</option>
            <option value="price_desc">Sort: Price High → Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-xs font-bold text-[#101B36]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Filter Bar */}
      {mobileFiltersOpen && <div className="lg:hidden">{FilterPanel}</div>}

      {/* Desktop Sidebar + Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-20">{FilterPanel}</aside>

        <div className="lg:col-span-9 space-y-6">
          <ProductGrid products={products} loading={loading} columns="lg:grid-cols-3" />

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam("page", page - 1)}
                className="px-4 py-2 rounded-xl border border-[#E5EAF3] bg-white text-xs font-bold text-[#101B36] disabled:opacity-40 hover:border-[#7665E8]"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-[#758198] px-3">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => updateParam("page", page + 1)}
                className="px-4 py-2 rounded-xl border border-[#E5EAF3] bg-white text-xs font-bold text-[#101B36] disabled:opacity-40 hover:border-[#7665E8]"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
