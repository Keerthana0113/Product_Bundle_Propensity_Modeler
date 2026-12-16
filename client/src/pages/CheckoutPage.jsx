import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, CreditCard, ShieldCheck, Truck, User } from "lucide-react";
import ProductImage from "../components/ProductImage";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../services/api";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "+44 7700 900077",
    street: user?.address?.street || "",
    city: user?.address?.city || "",
    state: user?.address?.state || "",
    postalCode: user?.address?.postalCode || "",
    country: user?.address?.country || "United Kingdom",
  });
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    navigate("/login");
    return null;
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/orders", {
        shippingAddress: address,
        paymentMethod,
      });
      await fetchCart();
      navigate(`/orders/${res.data.order._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#4A2D22]">Checkout</h1>
        <p className="text-sm text-[#806D5E]">Verify delivery details, review items, and confirm your simulated order</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-[#EAD8C4] p-6 space-y-3 card-shadow">
            <h2 className="text-base font-bold text-[#4A2D22] flex items-center gap-2">
              <User className="w-4 h-4 text-[#C7652B]" /> Customer Information
            </h2>
            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-[#FFF8F0] rounded-xl p-3.5 border border-[#EAD8C4]">
              <div>
                <span className="text-[#806D5E]">Account Holder:</span>{" "}
                <strong className="text-[#35251D]">{user.name}</strong>
              </div>
              <div>
                <span className="text-[#806D5E]">Email:</span>{" "}
                <strong className="text-[#35251D]">{user.email}</strong>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAD8C4] p-6 space-y-4 card-shadow">
            <h2 className="text-base font-bold text-[#4A2D22] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#C7652B]" /> Delivery Address
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#806D5E]">Full Name</label>
                <input
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#806D5E]">Phone Number</label>
                <input
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#806D5E]">Street Address</label>
                <input
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="221B Baker Street"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#806D5E]">City</label>
                <input
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  placeholder="London"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#806D5E]">Postal Code</label>
                <input
                  required
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  placeholder="NW1 6XE"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#806D5E]">Country</label>
                <input
                  required
                  value={address.country}
                  onChange={(e) => setAddress({ ...address, country: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white text-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAD8C4] p-6 space-y-4 card-shadow">
            <h2 className="text-base font-bold text-[#4A2D22] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#C7652B]" /> Payment Method (Simulated)
            </h2>
            <p className="text-xs text-[#76513B] bg-[#FFF8F0] border border-[#D9AD7A] rounded-xl px-3.5 py-2.5">
              <strong>Academic Demo Notice:</strong> No live payment gateway is connected. Both options below are simulated order workflows and do not charge real cards.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {["Cash on Delivery", "Demo Card Payment"].map((method) => (
                <label
                  key={method}
                  className={`cursor-pointer rounded-xl border p-4 flex items-center gap-3 ${
                    paymentMethod === method
                      ? "border-[#C7652B] bg-[#FFF8F0]"
                      : "border-[#EAD8C4] bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                    className="accent-[#C7652B]"
                  />
                  <div>
                    <div className="text-sm font-bold text-[#4A2D22]">{method}</div>
                    <div className="text-xs text-[#806D5E]">
                      {method === "Cash on Delivery" ? "Simulated pay upon delivery" : "Simulated card workflow (no real charge)"}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EAD8C4] p-6 space-y-4 card-shadow">
          <h2 className="text-lg font-bold text-[#4A2D22]">Order Summary</h2>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#EAD8C4]">
            {cart.items.map((it) => (
              <div key={it._id} className="py-3 flex items-center gap-3 text-sm">
                <ProductImage product={it.product} className="w-12 h-12 shrink-0" imgClassName="object-cover" rounded="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#35251D] truncate">{it.product.name}</div>
                  <div className="text-xs text-[#806D5E]">Qty: {it.quantity} × £{Number(it.unitPrice).toFixed(2)}</div>
                </div>
                <div className="font-bold text-[#4A2D22] shrink-0">£{Number(it.lineTotal).toFixed(2)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-[#EAD8C4] pt-3">
            <div className="flex justify-between text-[#806D5E]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#35251D]">£{Number(cart.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#2E7D4F]">
              <span>Bundle Discount ({cart.bundleDiscountPct || 0}%)</span>
              <span className="font-semibold">-£{Number(cart.discount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-[#4A2D22] pt-2 border-t border-[#EAD8C4]">
              <span>Order Total</span>
              <span>£{Number(cart.total).toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.items.length === 0}
            className="w-full py-3.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? "Placing Order..." : "Confirm & Place Order"}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-[#806D5E]">
            <ShieldCheck className="w-4 h-4 text-[#2E7D4F]" />
            Saved in MongoDB with 7-stage delivery tracking
          </div>
        </div>
      </form>
    </div>
  );
}
