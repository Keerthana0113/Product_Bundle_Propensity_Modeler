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

  // Align strictly with backend 5% bundle discount rule (2+ bundle items)
  const totalSelectedCount = 1 + coAntecedents.length + selectedComplements.length;
  const qualifiesForDiscount = totalSelectedCount >= 2;
  const bundleDiscount = qualifiesForDiscount ? selectedIndividualSum * 0.05 : 0;
  const selectedFinalTotal = selectedIndividualSum - bundleDiscount;

  return (
    <section className="bg-white rounded-3xl border border-[#E5EAF3] p-6 sm:p-8 card-shadow space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E5EAF3] pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F0FD] text-[#7665E8] text-xs font-bold uppercase tracking-wide mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F2A93B]" /> AAYKE Smart Picks
          </div>
          <h2 className="text-2xl font-extrabold text-[#101B36]">
            Frequently Bought Together — Picked for You
          </h2>
          <p className="text-sm text-[#758198] mt-1">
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
                    ? "bg-[#101B36] text-white"
                    : "bg-[#F5F7FC] border border-[#E5EAF3] text-[#18233B] hover:border-[#7665E8]"
                }`}
              >
                Bundle #{idx + 1} (Score {Number(b.combinedBundleScore).toFixed(2)})
              </button>
            ))}
          </div>
        )}
      </div>

      {recLoading ? (
        <div className="h-56 bg-[#F5F7FC] rounded-2xl border border-[#E5EAF3] animate-pulse" />
      ) : !activeBundle ? (
        <div className="bg-[#F5F7FC] rounded-2xl border border-[#E5EAF3] p-8 text-center space-y-2">
          <p className="text-[#18233B] font-semibold">
            No FP-Growth association bundles met the active support and confidence thresholds for {product.name}.
          </p>
          <p className="text-sm text-[#758198]">
            Browse{" "}
            <Link to="/products?withBundlesOnly=true" className="text-[#7665E8] font-semibold underline">
              bundle-enabled products
            </Link>{" "}
            or adjust thresholds in the Admin Console.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {/* Multi-antecedent condition transparency banner */}
            {!activeBundle.isSingleAntecedent && coAntecedents.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <strong>Multi-Product Rule Condition ({activeBundle.ruleId}):</strong> This association rule
                  requires combining <strong>{product.name}</strong> with{" "}
                  <strong>{coAntecedents.map((c) => c.name).join(" + ")}</strong> as the antecedent condition.
                  It is not triggered by {product.name} alone.
                </div>
              </div>
            )}

            {/* Selected Anchor Product */}
            <div className="bg-[#F5F7FC] rounded-2xl border-2 border-[#101B36] p-4 flex items-center gap-4">
              <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0" />
              <ProductImage product={product} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#101B36] text-white">
                    Selected Anchor Product
                  </span>
                  <span className="text-xs text-[#758198]">Qty: {qty}</span>
                </div>
                <div className="font-bold text-sm text-[#18233B] truncate mt-0.5">{product.name}</div>
                <div className="text-xs text-[#758198]">SKU {product.stockCode}</div>
              </div>
              <div className="text-right shrink-0 text-base font-extrabold text-[#101B36]">
                £{(Number(product.price) * qty).toFixed(2)}
              </div>
            </div>

            {/* Required Co-Antecedents (when rule is A + B -> C) */}
            {coAntecedents.map((co) => (
              <div key={co.stockCode} className="bg-[#F5F7FC] rounded-2xl border border-[#4B83F5]/40 p-4 flex items-center gap-4">
                <CheckCircle2 className="w-5 h-5 text-[#4B83F5] shrink-0" />
                <ProductImage product={co} className="w-16 h-16 shrink-0" imgClassName="object-contain p-1.5" />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#4B83F5]/15 text-[#101B36]">
                    Required Co-Antecedent
                  </span>
                  <Link
                    to={co._id ? `/products/${co._id}` : "#"}
                    className="font-bold text-sm text-[#18233B] hover:text-[#7665E8] block truncate mt-0.5"
                  >
                    {co.name}
                  </Link>
                  <div className="text-xs text-[#758198]">Included to satisfy multi-item rule {activeBundle.ruleId}</div>
                </div>
                <div className="text-right shrink-0 text-base font-extrabold text-[#101B36]">
                  £{Number(co.price).toFixed(2)}
                </div>
              </div>
            ))}

            {/* Complementary Recommended Products */}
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
          <div className="lg:col-span-4 bg-[#F5F7FC] rounded-2xl border border-[#E5EAF3] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-[#758198]">Rule {activeBundle.ruleId}</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A36A] text-xs font-bold inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Est. Rev: £{Number(activeBundle.predictedBundleRevenue).toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-white rounded-xl p-3 border border-[#E5EAF3]">
              <div>
                <div className="text-[11px] text-[#758198]">Support</div>
                <div className="text-sm font-bold text-[#18233B]">
                  {(activeBundle.support * 100).toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#758198]">Confidence</div>
                <div className="text-sm font-bold text-[#7665E8]">
                  {(activeBundle.confidence * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#758198]">Lift</div>
                <div className="text-sm font-bold text-[#16A36A]">{activeBundle.lift.toFixed(2)}x</div>
              </div>
            </div>

            <p className="text-[11px] text-[#758198] leading-relaxed">
              <strong>Statistical Association Note:</strong> Support shows how often items appear together across
              all orders; Confidence is co-purchase likelihood given the antecedent; Lift &gt; 1.0 indicates
              positive historical association (correlation, not causation).
            </p>

            <div className="space-y-2 text-sm border-t border-[#E5EAF3] pt-3">
              <div className="flex justify-between text-[#758198]">
                <span>Selected Items ({totalSelectedCount})</span>
                <span className="font-semibold text-[#18233B]">£{selectedIndividualSum.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#16A36A]">
                <span>Eligible Bundle Discount (5%)</span>
                <span className="font-semibold">-£{bundleDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-[#101B36] pt-1 border-t border-[#E5EAF3]">
                <span>Estimated Total</span>
                <span>£{selectedFinalTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onAddSelected}
                className="w-full py-3 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Selected ({totalSelectedCount}) to Cart
              </button>
              <button
                type="button"
                onClick={onAddComplete}
                className="w-full py-2.5 rounded-xl bg-[#101B36] hover:bg-[#19294A] text-white text-xs font-bold transition-colors"
              >
                Add Complete Bundle ({1 + coAntecedents.length + activeBundle.recommendedItems.length} Items)
              </button>
              <button
                type="button"
                onClick={onExplain}
                disabled={explaining}
                className="w-full py-2.5 rounded-xl border border-[#7665E8]/40 bg-white hover:bg-[#F2F0FD] text-[#7665E8] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
                {explaining ? "Retrieving RAG Evidence..." : "Explain Why Recommended (RAG)"}
              </button>
            </div>
          </div>
        </div>
      )}

      {explanationData && (
        <div className="bg-[#F5F7FC] rounded-2xl border border-[#7665E8]/35 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[#101B36]">
              <Bot className="w-5 h-5 text-[#7665E8]" />
              <span>RAG-Grounded Recommendation Explanation</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-[#E5EAF3] text-[#758198]">
              Engine: {explanationData.external_llm_used ? explanationData.provider_used : "Local RAG Fallback"}
            </span>
          </div>
          <p className="text-sm text-[#18233B] leading-relaxed">{explanationData.explanation}</p>
          {explanationData.metrics && (
            <div className="flex flex-wrap gap-4 text-xs text-[#758198] pt-2 border-t border-[#E5EAF3]">
              <span>Support: <strong className="text-[#18233B]">{explanationData.metrics.support}</strong></span>
              <span>Confidence: <strong className="text-[#18233B]">{(explanationData.metrics.confidence * 100).toFixed(1)}%</strong></span>
              <span>Lift: <strong className="text-[#18233B]">{explanationData.metrics.lift}x</strong></span>
              <span>Leverage: <strong className="text-[#18233B]">{explanationData.metrics.leverage}</strong></span>
              <span>Conviction: <strong className="text-[#18233B]">{explanationData.metrics.conviction}</strong></span>
              <span>ML Predicted Revenue: <strong className="text-[#16A36A]">£{explanationData.metrics.predicted_bundle_revenue}</strong></span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
