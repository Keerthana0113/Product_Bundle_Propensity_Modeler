import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, Search, Sparkles } from "lucide-react";
import ProductCard from "../components/ProductCard";
import api from "../services/api";

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "All";
  const sort = searchParams.get("sort") || "popular";
  const withBundlesOnly = searchParams.get("withBundlesOnly") === "true";
  const page = Number(searchParams.get("page") || 1);
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    api.get("/products/categories").then((res) => setCategories(res.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/products", {
        params: { search, category, sort, withBundlesOnly, page, limit: 20 },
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
  }, [search, category, sort, withBundlesOnly, page]);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Product Catalog</h1>
          <p className="text-sm text-slate-500">
            Showing {pagination.total.toLocaleString()} standardized retail products
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam("search", searchInput.trim());
          }}
          className="flex gap-2 w-full md:w-96"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or StockCode..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-brand-600"
          >
            Find
          </button>
        </form>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 card-shadow">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase mr-1">
          <Filter className="w-3.5 h-3.5" /> Filters
        </div>

        <select
          value={category}
          onChange={(e) => updateParam("category", e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50 text-navy-900"
        >
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>
              {c.name} ({c.productCount})
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50 text-navy-900"
        >
          <option value="popular">Sort: Most Popular</option>
          <option value="revenue">Sort: Highest Historical Revenue</option>
          <option value="price_asc">Sort: Price Low to High</option>
          <option value="price_desc">Sort: Price High to Low</option>
        </select>

        <button
          type="button"
          onClick={() => updateParam("withBundlesOnly", !withBundlesOnly)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
            withBundlesOnly
              ? "bg-brand-600 text-white border-brand-600"
              : "bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Has AI Bundles Only
        </button>

        {(search || category !== "All" || withBundlesOnly) && (
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="text-xs font-semibold text-rose-600 hover:underline ml-auto"
          >
            Reset Filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          No matching products found. Try adjusting your search or filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                disabled={page <= 1}
                onClick={() => updateParam("page", page - 1)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600 px-3">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                disabled={page >= pagination.pages}
                onClick={() => updateParam("page", page + 1)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
