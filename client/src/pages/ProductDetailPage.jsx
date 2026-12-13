import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  PackageCheck,
  ShoppingCart,
  Zap,
} from "lucide-react";
import BundleRecommendation from "../components/BundleRecommendation";
import ProductImage from "../components/ProductImage";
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

    const coAntecedents = (activeBundle.requiredCoAntecedents || []).filter((it) => it._id);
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
      ...coAntecedents.map((it) => ({
        productId: it._id,
        quantity: 1,
        fromBundleRuleId: activeBundle.ruleId,
        isBundleSelection: true,
      })),
      ...chosenComplements.map((it) => ({
        productId: it._id,
        quantity: 1,
        fromBundleRuleId: activeBundle.ruleId,
        isBundleSelection: true,
      })),
    ];

    await addBundleItemsToCart(payloadItems);
    setAddingMsg(`Added ${payloadItems.length} bundle item${payloadItems.length > 1 ? "s" : ""} to cart!`);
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
        <div className="h-96 bg-white rounded-3xl border border-[#E5EAF3] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#101B36]">Product not found</h2>
        <Link to="/products" className="text-[#7665E8] font-semibold hover:underline">
          Back to Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#758198] hover:text-[#101B36]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Product Catalogue
      </Link>

      {/* Main Product Details */}
      <div className="bg-white rounded-3xl border border-[#E5EAF3] p-6 sm:p-8 card-shadow grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <ProductImage product={product} className="h-80 sm:h-96 w-full" imgClassName="object-contain p-6" rounded="rounded-2xl" />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#F2F0FD] text-[#7665E8] text-xs font-bold">
              {product.categoryName}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#F5F7FC] border border-[#E5EAF3] text-[#758198] text-xs font-semibold">
              SKU {product.stockCode}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                product.isAvailable && product.stock > 0
                  ? "bg-emerald-50 text-[#16A36A]"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              {product.isAvailable && product.stock > 0 ? "Available" : "Out of Stock"}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101B36]">{product.name}</h1>
          <p className="text-[#758198] text-sm leading-relaxed">{product.description}</p>

          <div className="grid grid-cols-3 gap-3 bg-[#F5F7FC] rounded-2xl p-4 border border-[#E5EAF3]">
            <div>
              <div className="text-xs text-[#758198]">Price</div>
              <div className="text-2xl font-extrabold text-[#101B36]">£{Number(product.price).toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-[#758198]">Historical Orders</div>
              <div className="text-lg font-bold text-[#18233B]">
                {product.transactionCount?.toLocaleString() || 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#758198]">Catalog Rank</div>
              <div className="text-lg font-bold text-[#7665E8]">#{product.popularityRank || "—"}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-[#E5EAF3] rounded-xl overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-[#F5F7FC]"
              >
                -
              </button>
              <span className="px-4 py-2.5 text-sm font-bold text-[#101B36]">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-[#F5F7FC]"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAddSingle(false)}
              disabled={!product.isAvailable}
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" /> Add to Cart
            </button>

            <button
              type="button"
              onClick={() => handleAddSingle(true)}
              disabled={!product.isAvailable}
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#101B36] hover:bg-[#19294A] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Zap className="w-4 h-4" /> Buy Now
            </button>

            <button
              type="button"
              onClick={onOpenAI}
              className="px-4 py-3 rounded-xl border border-[#E5EAF3] bg-[#F5F7FC] text-[#101B36] hover:border-[#7665E8] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4 text-[#7665E8]" /> Ask AAYKE
            </button>
          </div>

          {addingMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16A36A] text-sm font-semibold flex items-center justify-between">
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

      {/* Frequently Bought Together — AI Recommended */}
      <BundleRecommendation
        product={product}
        qty={qty}
        bundles={bundles}
        selectedBundleIdx={selectedBundleIdx}
        onSelectBundleTab={handleSelectBundleTab}
        checkedMap={checkedMap}
        onToggleItem={toggleItem}
        onAddSelected={() => handleAddSelectedBundle(false)}
        onAddComplete={() => handleAddSelectedBundle(true)}
        onExplain={handleExplainBundle}
        explaining={explaining}
        explanationData={explanationData}
        recLoading={recLoading}
        rankingMethodology={rankingMethodology}
      />
    </div>
  );
}
