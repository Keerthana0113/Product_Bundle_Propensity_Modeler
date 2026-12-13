import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Square,
  TrendingUp,
  Zap,
} from "lucide-react";
import ProductVisual from "../components/ProductVisual";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../services/api";

export default function ProductDetailPage({ onSetActiveProduct, onOpenAI }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, addBundleItemsToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [bundles, setBundles] = useState([]);
  const [rankingMethodology, setRankingMethodology] = useState("");
  const [selectedBundleIdx, setSelectedBundleIdx] = useState(0);
  const [checkedMap, setCheckedMap] = useState({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(true);
  const [addingMsg, setAddingMsg] = useState("");

  // RAG explanation state
  const [explanationData, setExplanationData] = useState(null);
  const [explaining, setExplaining] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setRecLoading(true);
    setExplanationData(null);
    setSelectedBundleIdx(0);

    api
      .get(`/products/${id}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.data.product);
        onSetActiveProduct?.(res.data.product);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api
      .get(`/recommendations/${id}?topK=5`)
      .then((res) => {
        if (!active) return;
        const bList = res.data.bundles || [];
        setBundles(bList);
        setRankingMethodology(res.data.rankingMethodology || "");
        if (bList.length > 0) {
          const initialChecked = {};
          bList[0].recommendedItems.forEach((it) => {
            initialChecked[it.stockCode] = true;
          });
          setCheckedMap(initialChecked);
        }
      })
      .catch(() => {
        if (active) setBundles([]);
      })
      .finally(() => {
        if (active) setRecLoading(false);
      });

    return () => {
      active = false;
      onSetActiveProduct?.(null);
    };
  }, [id]);

  const activeBundle = bundles[selectedBundleIdx] || null;

  const handleSelectBundleTab = (idx) => {
    setSelectedBundleIdx(idx);
    setExplanationData(null);
    const b = bundles[idx];
    if (b) {
      const next = {};
      b.recommendedItems.forEach((it) => {
        next[it.stockCode] = true;
      });
      setCheckedMap(next);
    }
  };

  const toggleItem = (stockCode) => {
    setCheckedMap((prev) => ({ ...prev, [stockCode]: !prev[stockCode] }));
  };

  const handleAddSingle = async (buyNow = false) => {
    if (!user) return navigate("/login");
    await addToCart(product._id, qty);
    if (buyNow) {
      navigate("/checkout");
    } else {
      setAddingMsg("Added product to cart!");
      setTimeout(() => setAddingMsg(""), 2500);
    }
  };

  const handleAddSelectedBundle = async (includeAll = false) => {
    if (!user) return navigate("/login");
    if (!activeBundle) return;

    const chosenComplements = activeBundle.recommendedItems.filter(
      (it) => it._id && (includeAll || checkedMap[it.stockCode])
    );

    const payloadItems = [
      {
        productId: product._id,
        quantity: qty,
        fromBundleRuleId: activeBundle.ruleId,
        isBundleSelection: true,
      },
      ...chosenComplements.map((it) => ({
        productId: it._id,
        quantity: 1,
        fromBundleRuleId: activeBundle.ruleId,
        isBundleSelection: true,
      })),
    ];

    await addBundleItemsToCart(payloadItems);
    setAddingMsg(
      `Added ${payloadItems.length} bundle item${payloadItems.length > 1 ? "s" : ""} to cart!`
    );
    setTimeout(() => setAddingMsg(""), 3000);
  };

  const handleExplainBundle = async () => {
    if (!product || !activeBundle) return;
    setExplaining(true);
    try {
      const res = await api.get(
        `/recommendations/${product._id}/explanation?ruleId=${encodeURIComponent(activeBundle.ruleId)}`
      );
      setExplanationData(res.data);
    } catch (err) {
      setExplanationData({
        has_sufficient_evidence: false,
        explanation: err.response?.data?.message || "Could not generate RAG explanation.",
      });
    } finally {
      setExplaining(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-navy-900">Product not found</h2>
        <Link to="/products" className="text-brand-600 font-semibold hover:underline">
          Back to Catalog
        </Link>
      </div>
    );
  }

  // Dynamic bundle pricing calculations
  const selectedComplements = activeBundle
    ? activeBundle.recommendedItems.filter((it) => checkedMap[it.stockCode])
    : [];
  const selectedIndividualSum =
    Number(product.price) * qty +
    selectedComplements.reduce((sum, it) => sum + Number(it.price || 0), 0);
  const qualifiesForDiscount = selectedComplements.length >= 1;
  const bundleDiscount = qualifiesForDiscount ? selectedIndividualSum * 0.05 : 0;
  const selectedFinalTotal = selectedIndividualSum - bundleDiscount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Product Catalog
      </Link>

      {/* Main Product Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 card-shadow grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <ProductVisual product={product} className="h-80 w-full" />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
              {product.categoryName}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              StockCode: {product.stockCode}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                product.isAvailable && product.stock > 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              {product.isAvailable && product.stock > 0 ? `In Stock (${product.stock})` : "Out of Stock"}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{product.name}</h1>

          <p className="text-slate-600 text-sm leading-relaxed">{product.description}</p>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Unit Price</div>
              <div className="text-2xl font-extrabold text-navy-900">£{Number(product.price).toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Historical Orders</div>
              <div className="text-lg font-bold text-navy-800">
                {product.transactionCount?.toLocaleString() || 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Popularity Rank</div>
              <div className="text-lg font-bold text-brand-600">#{product.popularityRank || "—"}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-slate-100"
              >
                -
              </button>
              <span className="px-4 py-2.5 text-sm font-bold text-navy-900">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-slate-100"
              >
                +
              </button>
            </div>

            <button
              onClick={() => handleAddSingle(false)}
              disabled={!product.isAvailable}
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" /> Add to Cart
            </button>

            <button
              onClick={() => handleAddSingle(true)}
              disabled={!product.isAvailable}
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Zap className="w-4 h-4" /> Buy Now
            </button>

            <button
              onClick={onOpenAI}
              className="px-4 py-3 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4" /> Ask AI
            </button>
          </div>

          {addingMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> {addingMsg}
              </span>
              <Link to="/cart" className="underline font-bold">
                View Cart
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* PROMINENT SECTION: AI-POWERED OPTIMAL BUNDLE SUGGESTIONS */}
      <section className="bg-gradient-to-br from-white via-indigo-50/40 to-purple-50/40 rounded-3xl border-2 border-brand-500/25 p-6 sm:p-8 card-shadow space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-bold uppercase tracking-wide mb-2">
              <Sparkles className="w-3.5 h-3.5" /> AI-Powered Optimal Bundle Suggestions
            </div>
            <h2 className="text-2xl font-extrabold text-navy-900">
              Frequently Bought Together & ML-Ranked Bundles
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {rankingMethodology ||
                "Ranked using FP-Growth association strength and Linear Regression predicted bundle revenue."}
            </p>
          </div>

          {bundles.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {bundles.map((b, idx) => (
                <button
                  key={b.ruleId}
                  onClick={() => handleSelectBundleTab(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    selectedBundleIdx === idx
                      ? "bg-navy-900 text-white"
                      : "bg-white border border-slate-200 text-navy-800 hover:border-brand-500"
                  }`}
                >
                  Bundle #{idx + 1} (Score {b.combinedBundleScore.toFixed(2)})
                </button>
              ))}
            </div>
          )}
        </div>

        {recLoading ? (
          <div className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : !activeBundle ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <p className="text-navy-900 font-semibold">
              No FP-Growth bundles found for {product.name} at the current support/confidence thresholds.
            </p>
            <p className="text-sm text-slate-500">
              Try browsing{" "}
              <Link to="/products?withBundlesOnly=true" className="text-brand-600 font-semibold underline">
                bundle-enabled products
              </Link>{" "}
              or adjusting FP-Growth thresholds in the Admin Console.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Bundle Items List with Selection Checkboxes */}
            <div className="lg:col-span-8 space-y-3">
              {/* Original Selected Product (Always Identifiable) */}
              <div className="bg-white rounded-2xl border-2 border-navy-800 p-4 flex items-center gap-4">
                <div className="text-navy-800 shrink-0" title="Selected product">
                  <CheckCircle2 className="w-6 h-6 text-brand-600" />
                </div>
                <ProductVisual product={product} className="w-16 h-16 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-navy-900 text-white">
                      Selected Product
                    </span>
                    <span className="text-xs text-slate-500">Qty: {qty}</span>
                  </div>
                  <div className="font-bold text-navy-900 truncate mt-0.5">{product.name}</div>
                  <div className="text-xs text-slate-500">SKU {product.stockCode}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-navy-900">
                    £{(Number(product.price) * qty).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Recommended Complementary Items */}
              {activeBundle.recommendedItems.map((item) => {
                const isChecked = Boolean(checkedMap[item.stockCode]);
                return (
                  <div
                    key={item.stockCode}
                    onClick={() => toggleItem(item.stockCode)}
                    className={`cursor-pointer bg-white rounded-2xl border p-4 flex items-center gap-4 transition-all ${
                      isChecked
                        ? "border-brand-500 ring-2 ring-brand-500/15"
                        : "border-slate-200 opacity-75"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleItem(item.stockCode);
                      }}
                      className="text-brand-600 shrink-0"
                    >
                      {isChecked ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6 text-slate-400" />}
                    </button>

                    <ProductVisual product={item} className="w-16 h-16 shrink-0" />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">
                          Recommended Complement
                        </span>
                        <span className="text-xs text-slate-500">SKU {item.stockCode}</span>
                      </div>
                      <Link
                        to={item._id ? `/products/${item._id}` : "#"}
                        onClick={(e) => e.stopPropagation()}
                        className="font-bold text-navy-900 hover:text-brand-600 block truncate mt-0.5"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-600 mt-0.5">{item.reason}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold text-navy-900">
                        £{Number(item.price).toFixed(2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bundle Metrics, Pricing Comparison & Actions */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Rule {activeBundle.ruleId}</span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold inline-flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Predicted Rev: £{Number(activeBundle.predictedBundleRevenue).toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div>
                  <div className="text-[11px] text-slate-500">Support</div>
                  <div className="text-sm font-bold text-navy-900">
                    {(activeBundle.support * 100).toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Confidence</div>
                  <div className="text-sm font-bold text-brand-600">
                    {(activeBundle.confidence * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Lift</div>
                  <div className="text-sm font-bold text-emerald-700">{activeBundle.lift.toFixed(2)}x</div>
                </div>
              </div>

              <div className="space-y-2 text-sm border-t border-slate-100 pt-3">
                <div className="flex justify-between text-slate-600">
                  <span>Individual Purchase Total ({1 + selectedComplements.length} items)</span>
                  <span className="font-semibold">£{selectedIndividualSum.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Bundle Savings (5% when 2+ items)</span>
                  <span className="font-semibold">-£{bundleDiscount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-navy-900 pt-1 border-t border-slate-100">
                  <span>Bundle Price</span>
                  <span>£{selectedFinalTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  onClick={() => handleAddSelectedBundle(false)}
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add Selected ({1 + selectedComplements.length}) to Cart
                </button>
                <button
                  onClick={() => handleAddSelectedBundle(true)}
                  className="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold transition-colors"
                >
                  Add Complete Bundle ({1 + activeBundle.recommendedItems.length} Items)
                </button>
                <button
                  onClick={handleExplainBundle}
                  disabled={explaining}
                  className="w-full py-2.5 rounded-xl border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                  {explaining ? "Retrieving RAG Evidence..." : "Explain Why Recommended (RAG)"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RAG-Generated Explanation Panel */}
        {explanationData && (
          <div className="bg-white rounded-2xl border border-brand-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Bot className="w-5 h-5 text-brand-600" />
                <span>RAG-Grounded Recommendation Explanation</span>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                Engine: {explanationData.external_llm_used ? explanationData.provider_used : "Local RAG Fallback"}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{explanationData.explanation}</p>
            {explanationData.metrics && (
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <span>Support: <strong>{explanationData.metrics.support}</strong></span>
                <span>Confidence: <strong>{(explanationData.metrics.confidence * 100).toFixed(1)}%</strong></span>
                <span>Lift: <strong>{explanationData.metrics.lift}x</strong></span>
                <span>Leverage: <strong>{explanationData.metrics.leverage}</strong></span>
                <span>Conviction: <strong>{explanationData.metrics.conviction}</strong></span>
                <span>ML Predicted Revenue: <strong>£{explanationData.metrics.predicted_bundle_revenue}</strong></span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
