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
        <ShoppingBag className="w-12 h-12 text-[#C7652B] mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#4A2D22]">Sign in to view your shopping cart</h2>
        <p className="text-sm text-[#806D5E]">Your cart and bundle selections are securely stored in MongoDB.</p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#C7652B] text-white font-semibold text-sm hover:bg-[#A9471D]"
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
          <h1 className="text-2xl font-extrabold text-[#4A2D22]">Shopping Cart</h1>
          <p className="text-sm text-[#806D5E]">{cart.totalQuantity} items in your saved cart</p>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-[#A9471D] hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EAD8C4] p-12 text-center space-y-4 card-shadow">
          <ShoppingBag className="w-12 h-12 text-[#D9AD7A] mx-auto" />
          <h2 className="text-xl font-bold text-[#4A2D22]">Your cart is empty</h2>
          <p className="text-sm text-[#806D5E]">Explore AAYKE Smart Picks to unlock 5% bundle savings.</p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C7652B] text-white text-sm font-semibold hover:bg-[#A9471D]"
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
                className="bg-white rounded-2xl border border-[#EAD8C4] p-4 flex flex-col sm:flex-row sm:items-center gap-4 card-shadow"
              >
                <ProductImage product={item.product} className="w-20 h-20 shrink-0" imgClassName="object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#C7652B]">{item.product.categoryName}</span>
                    {item.isBundleSelection && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3E6D6] text-[#A9471D]">
                        <Sparkles className="w-2.5 h-2.5" /> Bundle Item ({item.fromBundleRuleId})
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/products/${item.product._id}`}
                    className="font-bold text-[#35251D] hover:text-[#C7652B] block truncate mt-0.5"
                  >
                    {item.product.name}
                  </Link>
                  <div className="text-xs text-[#806D5E] mt-0.5">
                    SKU {item.product.stockCode} • £{Number(item.unitPrice).toFixed(2)} each
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center border border-[#EAD8C4] rounded-xl overflow-hidden bg-[#FFF8F0]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-2 hover:bg-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-[#4A2D22]">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-2 hover:bg-white"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right w-20 font-extrabold text-[#4A2D22]">
                    £{Number(item.lineTotal).toFixed(2)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item._id)}
                    className="p-2 rounded-xl text-[#806D5E] hover:text-[#A9471D] hover:bg-[#F3E6D6]"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAD8C4] p-6 space-y-4 card-shadow">
            <h2 className="text-lg font-bold text-[#4A2D22]">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-[#EAD8C4] pb-4">
              <div className="flex justify-between text-[#806D5E]">
                <span>Subtotal ({cart.totalQuantity} items)</span>
                <span className="font-semibold text-[#35251D]">£{Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#2E7D4F]">
                <span>Bundle Discount ({cart.bundleDiscountPct || 0}%)</span>
                <span className="font-semibold">-£{Number(cart.discount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#806D5E]">
                <span>Shipping</span>
                <span className="font-semibold text-[#2E7D4F]">Free</span>
              </div>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-[#4A2D22]">
              <span>Total</span>
              <span>£{Number(cart.total).toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/checkout")}
              className="w-full py-3.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
