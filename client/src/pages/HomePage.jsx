import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers, Search, ShoppingBag, Sparkles, TrendingUp } from "lucide-react";
import CategoryCard from "../components/CategoryCard";
import HeroSection from "../components/HeroSection";
import ProductGrid from "../components/ProductGrid";
import ProductImage from "../components/ProductImage";
import api from "../services/api";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Explore Products",
    desc: "Browse 600+ catalog items standardized from over one million historical retail transactions.",
    Icon: Search,
  },
  {
    step: "02",
    title: "Discover Complementary Items",
    desc: "FP-Growth identifies frequent co-purchasing baskets using support, confidence, and lift.",
    Icon: Layers,
  },
  {
    step: "03",
    title: "Get Intelligent Bundles",
    desc: "Linear Regression forecasts expected bundle revenue and RAG explains every pairing clearly.",
    Icon: Sparkles,
  },
  {
    step: "04",
    title: "Shop & Save 5%",
    desc: "Customize bundle checkboxes to select exactly what you need and unlock 5% bundle savings.",
    Icon: ShoppingBag,
  },
];

export default function HomePage() {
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
          api.get("/products?trending=true&limit=4"),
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

  return (
    <div className="space-y-16">
      <HeroSection sampleProducts={featured.slice(0, 3)} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Categories Section */}
        {categories.length > 0 && (
          <section id="categories">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">Curated Collections</span>
                <h2 className="text-2xl font-extrabold text-[#101B36] mt-0.5">Shop by Category</h2>
              </div>
              <Link to="/products" className="text-sm font-semibold text-[#7665E8] hover:underline inline-flex items-center gap-1">
                Browse all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.slice(0, 9).map((cat) => (
                <CategoryCard key={cat._id} category={cat} />
              ))}
            </div>
          </section>
        )}

        {/* AI Bundle Discovery Section */}
        <section>
          <div className="bg-[#101B36] rounded-3xl p-6 sm:p-10 text-white space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19294A] border border-[#4B83F5]/30 text-xs font-bold text-[#4B83F5] mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-[#7665E8]" /> Live FP-Growth Recommendations
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  More Than a Product. Discover the Perfect Combination.
                </h2>
                <p className="text-sm text-slate-300 mt-2">
                  Real product pairings mined from historical orders and ranked by association strength and predicted bundle revenue.
                </p>
              </div>
              <Link
                to="/products?withBundlesOnly=true"
                className="px-5 py-2.5 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 self-start md:self-auto"
              >
                Explore All Bundles <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="grid md:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-60 bg-[#19294A] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : bundles.length === 0 ? (
              <div className="bg-[#19294A] rounded-2xl p-8 text-center text-sm text-slate-300">
                No association bundles found yet. Run FP-Growth in the Admin Dashboard.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {bundles.map((b) => (
                  <Link
                    key={b.ruleId}
                    to={`/products/${b.anchorProduct._id}`}
                    className="bg-white text-[#18233B] rounded-2xl p-5 hover:-translate-y-0.5 transition-all flex flex-col justify-between card-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#F2F0FD] text-[#7665E8] font-bold">
                          {b.ruleId} • {b.lift.toFixed(2)}x Lift
                        </span>
                        <span className="text-[#16A36A] font-bold">
                          {(b.confidence * 100).toFixed(1)}% Confidence
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mb-4">
                        <ProductImage product={b.anchorProduct} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-[#758198]">Anchor Product</div>
                          <div className="text-sm font-bold text-[#101B36] truncate">{b.anchorProduct.name}</div>
                          <div className="text-xs font-semibold text-[#758198]">£{Number(b.anchorProduct.price).toFixed(2)}</div>
                        </div>
                      </div>

                      <div className="bg-[#F5F7FC] rounded-xl p-3 space-y-2 border border-[#E5EAF3]">
                        <div className="text-[10px] font-bold uppercase text-[#758198]">Frequently Paired With</div>
                        {b.consequents.map((c) => (
                          <div key={c._id} className="flex items-center gap-2.5 text-xs">
                            <ProductImage product={c} className="w-9 h-9 shrink-0" imgClassName="object-contain p-1" rounded="rounded-lg" />
                            <span className="font-semibold text-[#18233B] truncate flex-1">{c.name}</span>
                            <span className="font-bold text-[#101B36] shrink-0">£{Number(c.price).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E5EAF3] flex items-center justify-between text-xs">
                      <span className="text-[#758198]">
                        Est. Rev: <strong className="text-[#101B36]">£{Number(b.predictedBundleRevenue).toFixed(2)}</strong>
                      </span>
                      <span className="text-[#7665E8] font-bold inline-flex items-center gap-1">
                        View Bundle <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Featured Products */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">Top Catalog Picks</span>
              <h2 className="text-2xl font-extrabold text-[#101B36] mt-0.5">Featured Products</h2>
            </div>
            <Link to="/products" className="text-sm font-semibold text-[#7665E8] hover:underline inline-flex items-center gap-1">
              Shop all products <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <ProductGrid products={featured} loading={loading} />
        </section>

        {/* Trending Products */}
        {trending.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-6 h-6 text-[#7665E8]" />
                <div>
                  <h2 className="text-2xl font-extrabold text-[#101B36]">Trending in Store</h2>
                  <p className="text-sm text-[#758198]">High-demand products across historical customer orders</p>
                </div>
              </div>
              <Link to="/products?sort=revenue" className="text-sm font-semibold text-[#7665E8] hover:underline">
                Top by revenue
              </Link>
            </div>
            <ProductGrid products={trending} loading={loading} />
          </section>
        )}

        {/* How BundleIQ Works */}
        <section className="bg-white rounded-3xl border border-[#E5EAF3] p-6 sm:p-10 card-shadow">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">Methodology</span>
            <h2 className="text-2xl font-extrabold text-[#101B36] mt-1">How BundleIQ Works</h2>
            <p className="text-sm text-[#758198] mt-1">
              Transparent machine learning recommendations from basket mining to checkout.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map(({ step, title, desc, Icon }) => (
              <div key={step} className="bg-[#F5F7FC] rounded-2xl border border-[#E5EAF3] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#101B36] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#4B83F5]" />
                  </div>
                  <span className="text-xs font-extrabold text-[#7665E8]">{step}</span>
                </div>
                <h3 className="text-base font-bold text-[#101B36]">{title}</h3>
                <p className="text-xs text-[#758198] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
