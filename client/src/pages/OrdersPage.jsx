import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Package } from "lucide-react";
import ProductImage from "../components/ProductImage";
import api from "../services/api";

const STATUS_BADGE = {
  "Order Placed": "bg-slate-100 text-[#18233B]",
  Confirmed: "bg-blue-50 text-[#4B83F5]",
  Processing: "bg-[#F2F0FD] text-[#7665E8]",
  Shipped: "bg-indigo-50 text-indigo-700",
  "Out for Delivery": "bg-amber-50 text-amber-700",
  Delivered: "bg-emerald-50 text-[#16A36A]",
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
        <h1 className="text-2xl font-extrabold text-[#101B36]">Order History</h1>
        <p className="text-sm text-[#758198]">Track delivery status and review your purchased product bundles</p>
      </div>

      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-[#E5EAF3] animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5EAF3] p-12 text-center space-y-3 card-shadow">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-semibold text-[#101B36]">You have not placed any orders yet.</p>
          <Link to="/products" className="text-sm font-semibold text-[#7665E8] hover:underline">
            Explore the Catalogue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o._id}`}
              className="block bg-white rounded-2xl border border-[#E5EAF3] p-5 card-shadow hover:border-[#7665E8] transition-colors space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-[#101B36]">{o.orderNumber}</div>
                  <div className="text-xs text-[#758198]">
                    Placed {new Date(o.createdAt).toLocaleString()} • {o.paymentMethod} • {o.items?.length || 0} items
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      STATUS_BADGE[o.status] || "bg-slate-100 text-[#18233B]"
                    }`}
                  >
                    {o.status}
                  </span>
                  <span className="text-lg font-extrabold text-[#101B36]">£{Number(o.totalAmount).toFixed(2)}</span>
                  <ArrowRight className="w-4 h-4 text-[#758198]" />
                </div>
              </div>

              {o.items?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E5EAF3]">
                  {o.items.slice(0, 4).map((it) => (
                    <div key={it._id} className="flex items-center gap-2 bg-[#F5F7FC] border border-[#E5EAF3] rounded-xl px-2.5 py-1.5">
                      <ProductImage
                        product={{
                          stockCode: it.stockCode,
                          name: it.productName,
                          imageUrl: it.product?.imageUrl,
                          categoryName: it.product?.categoryName,
                        }}
                        className="w-8 h-8 shrink-0"
                        imgClassName="object-contain p-0.5"
                        rounded="rounded-md"
                      />
                      <span className="text-xs font-medium text-[#18233B] max-w-[160px] truncate">
                        {it.productName} ×{it.quantity}
                      </span>
                    </div>
                  ))}
                  {o.items.length > 4 && (
                    <span className="text-xs text-[#758198] self-center px-2">
                      +{o.items.length - 4} more
                    </span>
                  )}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
