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
    desc: "Browse hundreds of curated items standardized from verified historical shopping transactions.",
    Icon: Search,
  },
  {
    step: "02",
    title: "Discover Complements",
    desc: "AAYKE Smart Picks uncovers items customers frequently choose together in the same basket.",
    Icon: Layers,
  },
  {
    step: "03",
    title: "Understand Every Pick",
    desc: "Clear metrics and AAYKE Assistant explanations show why a combination fits your choice.",
    Icon: Sparkles,
  },
  {
    step: "04",
    title: "Choose & Save 5%",
    desc: "Select only the items you want with checkboxes and enjoy 5% savings on smart bundles.",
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
        {/* Shop by Category */}
        {categories.length > 0 && (
          <section id="categories">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">Browse Collections</span>
                <h2 className="text-2xl font-extrabold text-[#101B36] mt-0.5">Shop by Category</h2>
              </div>
              <Link to="/products" className="text-sm font-semibold text-[#7665E8] hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.slice(0, 9).map((cat) => (
                <CategoryCard key={cat._id} category={cat} />
              ))}
            </div>
          </section>
        )}

        {/* Recommended Combinations — AAYKE Smart Picks */}
        <section>
          <div className="bg-[#101B36] rounded-3xl p-6 sm:p-10 text-white space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19294A] border border-[#F2A93B]/35 text-xs font-bold text-[#F2A93B] mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> AAYKE Smart Picks • Recommended Combinations
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Frequently Bought Together. Thoughtfully Paired.
                </h2>
                <p className="text-sm text-slate-300 mt-2">
                  Real product pairings discovered from customer purchase history and ranked by expected bundle performance.
                </p>
              </div>
              <Link
                to="/products?withBundlesOnly=true"
                className="px-5 py-2.5 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 self-start md:self-auto"
              >
                Discover Smart Bundles <ArrowRight className="w-4 h-4" />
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
                No combinations available yet. Run FP-Growth in the Admin Console.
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
                          Smart Pick • {b.lift.toFixed(2)}x Lift
                        </span>
                        <span className="text-[#16A36A] font-bold">
                          {(b.confidence * 100).toFixed(1)}% Match Rate
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mb-4">
                        <ProductImage product={b.anchorProduct} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-[#758198]">Start With</div>
                          <div className="text-sm font-bold text-[#101B36] truncate">{b.anchorProduct.name}</div>
                          <div className="text-xs font-semibold text-[#758198]">£{Number(b.anchorProduct.price).toFixed(2)}</div>
                        </div>
                      </div>

                      <div className="bg-[#F5F7FC] rounded-xl p-3 space-y-2 border border-[#E5EAF3]">
                        <div className="text-[10px] font-bold uppercase text-[#758198]">Goes Great With</div>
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
                        Est. Value: <strong className="text-[#101B36]">£{Number(b.predictedBundleRevenue).toFixed(2)}</strong>
                      </span>
                      <span className="text-[#7665E8] font-bold inline-flex items-center gap-1">
                        Customize Choice <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Popular Products */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">Customer Favorites</span>
              <h2 className="text-2xl font-extrabold text-[#101B36] mt-0.5">Popular Products</h2>
            </div>
            <Link to="/products" className="text-sm font-semibold text-[#7665E8] hover:underline inline-flex items-center gap-1">
              Shop all products <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <ProductGrid products={featured} loading={loading} />
        </section>

        {/* Picked for You / Trending */}
        {trending.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-6 h-6 text-[#F2A93B]" />
                <div>
                  <h2 className="text-2xl font-extrabold text-[#101B36]">Picked for You</h2>
                  <p className="text-sm text-[#758198]">Trending items loved across historical customer baskets</p>
                </div>
              </div>
              <Link to="/products?sort=revenue" className="text-sm font-semibold text-[#7665E8] hover:underline">
                Top by revenue
              </Link>
            </div>
            <ProductGrid products={trending} loading={loading} />
          </section>
        )}

        {/* How AAYKE Works */}
        <section className="bg-white rounded-3xl border border-[#E5EAF3] p-6 sm:p-10 card-shadow">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7665E8]">How AAYKE Works</span>
            <h2 className="text-2xl font-extrabold text-[#101B36] mt-1">
              Discover Better. Choose Smarter. Shop Together.
            </h2>
            <p className="text-sm text-[#758198] mt-1">
              Friendly shopping powered by transparent association mining and revenue forecasting.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map(({ step, title, desc, Icon }) => (
              <div key={step} className="bg-[#F5F7FC] rounded-2xl border border-[#E5EAF3] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#101B36] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#F2A93B]" />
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
