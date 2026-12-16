import React from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  HelpCircle,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import BundleProductCard from "./BundleProductCard";
import ProductImage from "./ProductImage";

export default function BundleRecommendation({
  product,
  qty,
  bundles,
  selectedBundleIdx,
  onSelectBundleTab,
  checkedMap,
  onToggleItem,
  onAddSelected,
  onAddComplete,
  onExplain,
  explaining,
  explanationData,
  recLoading,
  rankingMethodology,
}) {
  const activeBundle = bundles[selectedBundleIdx] || null;
  const coAntecedents = activeBundle?.requiredCoAntecedents || [];
  const selectedComplements = activeBundle
    ? activeBundle.recommendedItems.filter((it) => checkedMap[it.stockCode])
    : [];

  const selectedIndividualSum =
    Number(product.price) * qty +
    coAntecedents.reduce((sum, it) => sum + Number(it.price || 0), 0) +
    selectedComplements.reduce((sum, it) => sum + Number(it.price || 0), 0);

  const totalSelectedCount = 1 + coAntecedents.length + selectedComplements.length;
  const qualifiesForDiscount = totalSelectedCount >= 2;
  const bundleDiscount = qualifiesForDiscount ? selectedIndividualSum * 0.05 : 0;
  const selectedFinalTotal = selectedIndividualSum - bundleDiscount;

  return (
    <section className="bg-white rounded-3xl border border-[#EAD8C4] p-4 sm:p-6 lg:p-8 card-shadow space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EAD8C4] pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3E6D6] text-[#A9471D] text-xs font-bold uppercase tracking-wide mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#C7652B]" /> AAYKE Smart Picks
          </div>
          <h2 className="text-2xl font-extrabold text-[#4A2D22]">
            Frequently Bought Together — Picked for You
          </h2>
          <p className="text-sm text-[#806D5E] mt-1">
            {rankingMethodology ||
              "Customers who purchased these products together showed a strong purchasing association in historical transactions."}
          </p>
        </div>

        {bundles.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {bundles.map((b, idx) => (
              <button
                key={b.ruleId}
                type="button"
                onClick={() => onSelectBundleTab(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  selectedBundleIdx === idx
                    ? "bg-[#C7652B] text-white"
                    : "bg-[#FFF8F0] border border-[#EAD8C4] text-[#4A2D22] hover:border-[#C7652B]"
                }`}
              >
                Bundle #{idx + 1} (Score {Number(b.combinedBundleScore).toFixed(2)})
              </button>
            ))}
          </div>
        )}
      </div>

      {recLoading ? (
        <div className="h-56 bg-[#FFF8F0] rounded-2xl border border-[#EAD8C4] animate-pulse" />
      ) : !activeBundle ? (
        <div className="bg-[#FFF8F0] rounded-2xl border border-[#EAD8C4] p-8 text-center space-y-2">
          <p className="text-[#4A2D22] font-semibold">
            No FP-Growth association bundles met the active support and confidence thresholds for {product.name}.
          </p>
          <p className="text-sm text-[#806D5E]">
            Browse{" "}
            <Link to="/products?withBundlesOnly=true" className="text-[#C7652B] font-semibold underline">
              AAYKE Smart Picks products
            </Link>{" "}
            or adjust thresholds in the Admin Console.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 min-w-0 space-y-3">
            {!activeBundle.isSingleAntecedent && coAntecedents.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#FFF8F0] border border-[#D9AD7A] text-[#4A2D22] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C7652B]" />
                <div>
                  <strong>Multi-Product Rule Condition ({activeBundle.ruleId}):</strong> This association rule
                  requires combining <strong>{product.name}</strong> with{" "}
                  <strong>{coAntecedents.map((c) => c.name).join(" + ")}</strong> as the antecedent condition.
                  It is not triggered by {product.name} alone.
                </div>
              </div>
            )}

            {/* Selected Anchor Product */}
            <div className="bg-[#FFF8F0] rounded-2xl border-2 border-[#4A2D22] p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <CheckCircle2 className="w-5 h-5 text-[#2E7D4F] shrink-0" />
              <ProductImage product={product} className="w-12 h-12 sm:w-16 sm:h-16 shrink-0" imgClassName="object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#4A2D22] text-white">
                    Selected Anchor Product
                  </span>
                  <span className="text-xs text-[#806D5E]">Qty: {qty}</span>
                </div>
                <div className="font-bold text-sm text-[#35251D] truncate mt-0.5">{product.name}</div>
                <div className="text-xs text-[#806D5E]">SKU {product.stockCode}</div>
              </div>
              <div className="text-right shrink-0 text-base font-extrabold text-[#4A2D22]">
                £{(Number(product.price) * qty).toFixed(2)}
              </div>
            </div>

            {coAntecedents.map((co) => (
              <div key={co.stockCode} className="bg-[#FFF8F0] rounded-2xl border border-[#D9AD7A] p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
                <CheckCircle2 className="w-5 h-5 text-[#C7652B] shrink-0" />
                <ProductImage product={co} className="w-12 h-12 sm:w-16 sm:h-16 shrink-0" imgClassName="object-cover" />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F3E6D6] text-[#4A2D22]">
                    Required Co-Antecedent
                  </span>
                  <Link
                    to={co._id ? `/products/${co._id}` : "#"}
                    className="font-bold text-sm text-[#35251D] hover:text-[#C7652B] block truncate mt-0.5"
                  >
                    {co.name}
                  </Link>
                  <div className="text-xs text-[#806D5E]">Included to satisfy multi-item rule {activeBundle.ruleId}</div>
                </div>
                <div className="text-right shrink-0 text-base font-extrabold text-[#4A2D22]">
                  £{Number(co.price).toFixed(2)}
                </div>
              </div>
            ))}

            {activeBundle.recommendedItems.map((item) => (
              <BundleProductCard
                key={item.stockCode}
                item={item}
                checked={Boolean(checkedMap[item.stockCode])}
                onToggle={onToggleItem}
              />
            ))}
          </div>

          {/* Summary, Metrics & Actions */}
          <div className="lg:col-span-4 min-w-0 bg-[#FFF8F0] rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-[#806D5E]">Rule {activeBundle.ruleId}</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#2E7D4F] text-xs font-bold inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Est. Rev: £{Number(activeBundle.predictedBundleRevenue).toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-white rounded-xl p-3 border border-[#EAD8C4]">
              <div>
                <div className="text-[11px] text-[#806D5E]">Support</div>
                <div className="text-sm font-bold text-[#35251D]">
                  {(activeBundle.support * 100).toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#806D5E]">Confidence</div>
                <div className="text-sm font-bold text-[#C7652B]">
                  {(activeBundle.confidence * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#806D5E]">Lift</div>
                <div className="text-sm font-bold text-[#2E7D4F]">{activeBundle.lift.toFixed(2)}x</div>
              </div>
            </div>

            <p className="text-[11px] text-[#806D5E] leading-relaxed">
              <strong>Statistical Association Note:</strong> Support shows how often items appear together across
              all orders; Confidence is co-purchase likelihood given the antecedent; Lift &gt; 1.0 indicates
              positive historical association (correlation, not causation).
            </p>

            <div className="space-y-2 text-sm border-t border-[#EAD8C4] pt-3">
              <div className="flex justify-between text-[#806D5E]">
                <span>Selected Items ({totalSelectedCount})</span>
                <span className="font-semibold text-[#35251D]">£{selectedIndividualSum.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#2E7D4F]">
                <span>Eligible Bundle Discount (5%)</span>
                <span className="font-semibold">-£{bundleDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-[#4A2D22] pt-1 border-t border-[#EAD8C4]">
                <span>Estimated Total</span>
                <span>£{selectedFinalTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onAddSelected}
                className="w-full py-3 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Selected ({totalSelectedCount}) to Cart
              </button>
              <button
                type="button"
                onClick={onAddComplete}
                className="w-full py-2.5 rounded-xl bg-[#4A2D22] hover:bg-[#76513B] text-white text-xs font-bold transition-colors"
              >
                Add Complete Bundle ({1 + coAntecedents.length + activeBundle.recommendedItems.length} Items)
              </button>
              <button
                type="button"
                onClick={onExplain}
                disabled={explaining}
                className="w-full py-2.5 rounded-xl border border-[#C7652B]/40 bg-white hover:bg-[#F3E6D6] text-[#A9471D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
                {explaining ? "Retrieving RAG Evidence..." : "Explain Why Recommended (RAG)"}
              </button>
            </div>
          </div>
        </div>
      )}

      {explanationData && (
        <div className="bg-[#FFF8F0] rounded-2xl border border-[#D9AD7A] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[#4A2D22]">
              <Bot className="w-5 h-5 text-[#C7652B]" />
              <span>RAG-Grounded Recommendation Explanation</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-[#EAD8C4] text-[#806D5E]">
              Engine: {explanationData.external_llm_used ? explanationData.provider_used : "Local RAG Fallback"}
            </span>
          </div>
          <p className="text-sm text-[#35251D] leading-relaxed">{explanationData.explanation}</p>
          {explanationData.metrics && (
            <div className="flex flex-wrap gap-4 text-xs text-[#806D5E] pt-2 border-t border-[#EAD8C4]">
              <span>Support: <strong className="text-[#35251D]">{explanationData.metrics.support}</strong></span>
              <span>Confidence: <strong className="text-[#35251D]">{(explanationData.metrics.confidence * 100).toFixed(1)}%</strong></span>
              <span>Lift: <strong className="text-[#35251D]">{explanationData.metrics.lift}x</strong></span>
              <span>Leverage: <strong className="text-[#35251D]">{explanationData.metrics.leverage}</strong></span>
              <span>Conviction: <strong className="text-[#35251D]">{explanationData.metrics.conviction}</strong></span>
              <span>ML Predicted Revenue: <strong className="text-[#2E7D4F]">£{explanationData.metrics.predicted_bundle_revenue}</strong></span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
