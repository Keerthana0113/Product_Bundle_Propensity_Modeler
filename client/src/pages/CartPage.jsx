import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import ProductImage from "../components/ProductImage";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function CartPage() {
  const { user } = useAuth();
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-[#7665E8] mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#101B36]">Sign in to view your shopping cart</h2>
        <p className="text-sm text-[#758198]">Your cart and bundle selections are securely stored in MongoDB.</p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#101B36] text-white font-semibold text-sm hover:bg-[#19294A]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#101B36]">Shopping Cart</h1>
          <p className="text-sm text-[#758198]">{cart.totalQuantity} items in your saved cart</p>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E5EAF3] p-12 text-center space-y-4 card-shadow">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-xl font-bold text-[#101B36]">Your cart is empty</h2>
          <p className="text-sm text-[#758198]">Explore AI-powered product bundles to unlock 5% bundle savings.</p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#7665E8] text-white text-sm font-semibold hover:bg-[#6351DF]"
          >
            Browse Catalogue <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {cart.items.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-[#E5EAF3] p-4 flex flex-col sm:flex-row sm:items-center gap-4 card-shadow"
              >
                <ProductImage product={item.product} className="w-20 h-20 shrink-0" imgClassName="object-contain p-1.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#7665E8]">{item.product.categoryName}</span>
                    {item.isBundleSelection && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2F0FD] text-[#7665E8]">
                        <Sparkles className="w-2.5 h-2.5" /> Bundle Item ({item.fromBundleRuleId})
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/products/${item.product._id}`}
                    className="font-bold text-[#18233B] hover:text-[#7665E8] block truncate mt-0.5"
                  >
                    {item.product.name}
                  </Link>
                  <div className="text-xs text-[#758198] mt-0.5">
                    SKU {item.product.stockCode} • £{Number(item.unitPrice).toFixed(2)} each
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center border border-[#E5EAF3] rounded-xl overflow-hidden bg-[#F5F7FC]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-2 hover:bg-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-[#101B36]">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-2 hover:bg-white"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right w-20 font-extrabold text-[#101B36]">
                    £{Number(item.lineTotal).toFixed(2)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item._id)}
                    className="p-2 rounded-xl text-[#758198] hover:text-rose-600 hover:bg-rose-50"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5EAF3] p-6 space-y-4 card-shadow">
            <h2 className="text-lg font-bold text-[#101B36]">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-[#E5EAF3] pb-4">
              <div className="flex justify-between text-[#758198]">
                <span>Subtotal ({cart.totalQuantity} items)</span>
                <span className="font-semibold text-[#18233B]">£{Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#16A36A]">
                <span>Bundle Discount ({cart.bundleDiscountPct || 0}%)</span>
                <span className="font-semibold">-£{Number(cart.discount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#758198]">
                <span>Shipping</span>
                <span className="font-semibold text-[#16A36A]">Free</span>
              </div>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-[#101B36]">
              <span>Total</span>
              <span>£{Number(cart.total).toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/checkout")}
              className="w-full py-3.5 rounded-xl bg-[#7665E8] hover:bg-[#6351DF] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
