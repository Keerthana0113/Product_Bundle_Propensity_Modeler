import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import api from "../services/api";

const TIMELINE_STEPS = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = () => {
    setLoading(true);
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await api.post(`/orders/${id}/cancel`, { reason: "Cancelled by customer" });
      setOrder(res.data.order);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-bold text-navy-900">Order not found.</p>
      </div>
    );
  }

  const currentIdx = TIMELINE_STEPS.indexOf(order.status);
  const isCancelled = order.status === "Cancelled";
  const canCancel = ["Order Placed", "Confirmed", "Processing"].includes(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600">
        <ArrowLeft className="w-4 h-4" /> Back to My Orders
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 card-shadow space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">{order.orderNumber}</h1>
            <p className="text-xs text-slate-500">
              Placed on {new Date(order.createdAt).toLocaleString()} • {order.paymentMethod}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
              {order.status}
            </span>
            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold"
              >
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}
          </div>
        </div>

        {/* Order Tracking Timeline */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
            Order Tracking Timeline
          </h2>
          {isCancelled ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 text-sm font-semibold">
              <XCircle className="w-5 h-5" /> This order has been cancelled.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step}
                    className={`rounded-xl p-3 border text-center ${
                      done ? "bg-brand-50 border-brand-500 text-brand-700" : "bg-slate-50 border-slate-200 text-slate-400"
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {done ? <CheckCircle2 className="w-5 h-5 text-brand-600" /> : <Clock className="w-5 h-5" />}
                    </div>
                    <div className="text-xs font-bold">{step}</div>
                  </div>
                );
              })}
            </div>
          )}

          {order.statusHistory?.length > 0 && (
            <div className="mt-4 bg-slate-50 rounded-xl p-4 space-y-2 border border-slate-100">
              <div className="text-xs font-bold text-slate-500 uppercase">Status History Log</div>
              {order.statusHistory.map((h, i) => (
                <div key={i} className="flex justify-between text-xs text-slate-700">
                  <span>
                    <strong>{h.status}</strong> — {h.note}
                  </span>
                  <span className="text-slate-500">{new Date(h.updatedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Items & Shipping */}
        <div className="grid md:grid-cols-12 gap-6 pt-2 border-t border-slate-100">
          <div className="md:col-span-8 space-y-2">
            <h3 className="text-sm font-bold text-navy-900">Ordered Products</h3>
            {(order.items || []).map((it) => (
              <div key={it._id} className="flex justify-between items-center py-2.5 border-b border-slate-100 text-sm">
                <div>
                  <div className="font-semibold text-navy-900">{it.productName}</div>
                  <div className="text-xs text-slate-500">
                    SKU {it.stockCode} • Qty {it.quantity} × £{Number(it.unitPrice).toFixed(2)}
                    {it.fromBundleRuleId ? ` • Bundle ${it.fromBundleRuleId}` : ""}
                  </div>
                </div>
                <div className="font-bold text-navy-900">£{Number(it.lineTotal).toFixed(2)}</div>
              </div>
            ))}
          </div>

          <div className="md:col-span-4 bg-slate-50 rounded-xl p-4 space-y-3 text-sm">
            <div>
              <div className="text-xs font-bold uppercase text-slate-500 mb-1">Shipping To</div>
              <div className="font-semibold text-navy-900">{order.shippingAddress?.fullName}</div>
              <div className="text-xs text-slate-600">
                {order.shippingAddress?.street}, {order.shippingAddress?.city}{" "}
                {order.shippingAddress?.postalCode}, {order.shippingAddress?.country}
              </div>
              <div className="text-xs text-slate-500 mt-1">{order.shippingAddress?.phone}</div>
            </div>
            <div className="border-t border-slate-200 pt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>£{Number(order.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-£{Number(order.discount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-navy-900 pt-1">
                <span>Total</span>
                <span>£{Number(order.totalAmount).toFixed(2)}</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">{order.paymentNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
