import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Layers,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import ProductCard from "../components/ProductCard";
import ProductVisual from "../components/ProductVisual";
import api from "../services/api";

export default function HomePage({ onOpenAI }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catRes, featRes, trendRes, bunRes] = await Promise.all([
          api.get("/products/categories"),
          api.get("/products?featured=true&limit=8"),
          api.get("/products?trending=true&limit=8"),
          api.get("/recommendations/featured-bundles"),
        ]);
        if (!active) return;
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.products || []);
        setTrending(trendRes.data.products || []);
        setBundles(bunRes.data.bundles || []);
      } catch {
        // Handled cleanly via empty states
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(search.trim() ? `/products?search=${encodeURIComponent(search.trim())}` : "/products");
  };

  return (
    <div className="space-y-14">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-navy-900 via-navy-800 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              FP-Growth Association Mining + Linear Regression + FAISS RAG
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Intelligent Product Bundles Driven by Real Purchasing Propensity
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Discover complementary product combinations mined from over one million retail
              transactions, ranked by predicted bundle revenue, and explained with transparent AI evidence.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search lanterns, mugs, gift bags, SKU..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-navy-900 text-sm focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                Explore Store <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/products?withBundlesOnly=true"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
              >
                Browse Bundle-Enabled Products
              </Link>
              <button
                onClick={onOpenAI}
                className="px-4 py-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 hover:bg-indigo-500/30 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Bot className="w-3.5 h-3.5" /> Ask AI Shopping Assistant
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5 space-y-2">
              <Layers className="w-6 h-6 text-indigo-300" />
              <div className="text-2xl font-extrabold">FP-Growth</div>
              <p className="text-xs text-slate-300">
                Extracts frequent itemsets & support, confidence, lift, leverage, and conviction rules.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5 space-y-2">
              <BarChart3 className="w-6 h-6 text-emerald-300" />
              <div className="text-2xl font-extrabold">Regression</div>
              <p className="text-xs text-slate-300">
                Predicts expected bundle revenue to rank high-value complementary bundles.
              </p>
            </div>
            <div className="col-span-2 bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-white">Grounded FAISS RAG Explanations</div>
                <p className="text-xs text-slate-300 mt-1">
                  Click "Explain Why Recommended" on any bundle to inspect exact statistical evidence.
                </p>
              </div>
              <Bot className="w-9 h-9 text-brand-500 shrink-0" />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Categories */}
        {categories.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-navy-900">Shop by Category</h2>
                <p className="text-sm text-slate-500">Automatically categorized from our retail catalog</p>
              </div>
              <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
                View all categories
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {categories.slice(0, 10).map((c) => (
                <Link
                  key={c._id}
                  to={`/products?category=${encodeURIComponent(c.name)}`}
                  className="bg-white rounded-2xl border border-slate-200 p-4 card-shadow hover:border-brand-500 transition-colors"
                >
                  <div className="text-sm font-bold text-navy-900 truncate">{c.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{c.productCount} products</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* AI-Recommended Bundles Showcase */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
                <Sparkles className="w-3.5 h-3.5" /> FP-Growth + Linear Regression Top Picks
              </span>
              <h2 className="text-2xl font-bold text-navy-900 mt-0.5">Recommended Product Bundles</h2>
            </div>
            <Link
              to="/products?withBundlesOnly=true"
              className="text-sm font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              Explore all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : bundles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No association bundles available yet. Run FP-Growth in the Admin Dashboard.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {bundles.map((b) => (
                <Link
                  key={b.ruleId}
                  to={`/products/${b.anchorProduct._id}`}
                  className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow hover:border-brand-500 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 font-bold">
                        {b.ruleId} • {b.lift.toFixed(2)}x Lift
                      </span>
                      <span className="text-emerald-700 font-semibold">
                        {(b.confidence * 100).toFixed(1)}% Confidence
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mb-4">
                      <ProductVisual product={b.anchorProduct} className="w-16 h-16 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-400 uppercase">Anchor Product</div>
                        <div className="text-sm font-bold text-navy-900 truncate">{b.anchorProduct.name}</div>
                        <div className="text-xs text-slate-500">£{Number(b.anchorProduct.price).toFixed(2)}</div>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 border border-slate-100">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">Paired With</div>
                      {b.consequents.map((c) => (
                        <div key={c._id} className="flex items-center justify-between text-xs font-medium text-navy-800">
                          <span className="truncate pr-2">+ {c.name}</span>
                          <span className="shrink-0 font-semibold">£{Number(c.price).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500">Predicted Order Rev: </span>
                      <span className="font-bold text-navy-900">£{Number(b.predictedBundleRevenue).toFixed(2)}</span>
                    </div>
                    <span className="text-brand-600 font-semibold inline-flex items-center gap-1">
                      Customize Bundle <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Products */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-2xl font-bold text-navy-900">Featured Products</h2>
              <p className="text-sm text-slate-500">Highest transaction frequency items across the dataset</p>
            </div>
            <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
              Browse catalog
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>

        {/* Trending Products */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-600" />
              <h2 className="text-2xl font-bold text-navy-900">Trending Products</h2>
            </div>
            <Link to="/products?sort=revenue" className="text-sm font-semibold text-brand-600 hover:underline">
              Top by revenue
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trending.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
