import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import ProductVisual from "../components/ProductVisual";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function CartPage() {
  const { user } = useAuth();
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-brand-600 mx-auto" />
        <h2 className="text-2xl font-bold text-navy-900">Sign in to view your shopping cart</h2>
        <p className="text-sm text-slate-600">Your cart and bundle selections are securely persisted in MongoDB.</p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700"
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
          <h1 className="text-2xl font-extrabold text-navy-900">Shopping Cart</h1>
          <p className="text-sm text-slate-500">{cart.totalQuantity} items in your MongoDB-persisted cart</p>
        </div>
        {cart.items.length > 0 && (
          <button
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 card-shadow">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-xl font-bold text-navy-900">Your cart is empty</h2>
          <p className="text-sm text-slate-500">Explore AI-powered product bundles to unlock 5% bundle savings.</p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
          >
            Browse Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {cart.items.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4 card-shadow"
              >
                <ProductVisual product={item.product} className="w-20 h-20 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-brand-600">{item.product.categoryName}</span>
                    {item.isBundleSelection && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                        <Sparkles className="w-2.5 h-2.5" /> Bundle Item ({item.fromBundleRuleId})
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/products/${item.product._id}`}
                    className="font-bold text-navy-900 hover:text-brand-600 block truncate mt-0.5"
                  >
                    {item.product.name}
                  </Link>
                  <div className="text-xs text-slate-500 mt-0.5">
                    SKU {item.product.stockCode} • £{Number(item.unitPrice).toFixed(2)} each
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-2 hover:bg-slate-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-2 hover:bg-slate-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right w-20 font-extrabold text-navy-900">
                    £{Number(item.lineTotal).toFixed(2)}
                  </div>

                  <button
                    onClick={() => removeItem(item._id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 card-shadow">
            <h2 className="text-lg font-bold text-navy-900">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-slate-100 pb-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({cart.totalQuantity} items)</span>
                <span className="font-semibold">£{Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Bundle Discount ({cart.bundleDiscountPct || 0}%)</span>
                <span className="font-semibold">-£{Number(cart.discount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-700">Free</span>
              </div>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-navy-900">
              <span>Total</span>
              <span>£{Number(cart.total).toFixed(2)}</span>
            </div>
            <button
              onClick={() => navigate("/checkout")}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
