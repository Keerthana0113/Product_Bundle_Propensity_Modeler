import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Package } from "lucide-react";
import api from "../services/api";

const STATUS_BADGE = {
  "Order Placed": "bg-slate-100 text-slate-800",
  Confirmed: "bg-blue-50 text-blue-700",
  Processing: "bg-indigo-50 text-indigo-700",
  Shipped: "bg-purple-50 text-purple-700",
  "Out for Delivery": "bg-amber-50 text-amber-700",
  Delivered: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-rose-50 text-rose-700",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/orders?scope=mine")
      .then((res) => setOrders(res.data.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">My Orders</h1>
        <p className="text-sm text-slate-500">Track fulfillment status and review purchased product bundles</p>
      </div>

      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3 card-shadow">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-semibold text-navy-900">You have not placed any orders yet.</p>
          <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o._id}`}
              className="block bg-white rounded-2xl border border-slate-200 p-5 card-shadow hover:border-brand-500 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-navy-900">{o.orderNumber}</div>
                  <div className="text-xs text-slate-500">
                    Placed {new Date(o.createdAt).toLocaleString()} • {o.items?.length || 0} line items
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      STATUS_BADGE[o.status] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {o.status}
                  </span>
                  <span className="text-lg font-extrabold text-navy-900">£{Number(o.totalAmount).toFixed(2)}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
