import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Package } from "lucide-react";
import ProductImage from "../components/ProductImage";
import api from "../services/api";

const STATUS_BADGE = {
  "Order Placed": "bg-[#F3E6D6] text-[#4A2D22]",
  Confirmed: "bg-amber-50 text-[#A9471D]",
  Processing: "bg-[#FFF8F0] border border-[#D9AD7A] text-[#C7652B]",
  Shipped: "bg-[#F3E6D6] text-[#76513B]",
  "Out for Delivery": "bg-orange-50 text-[#C7652B]",
  Delivered: "bg-emerald-50 text-[#2E7D4F]",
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
        <h1 className="text-2xl font-extrabold text-[#4A2D22]">Order History</h1>
        <p className="text-sm text-[#806D5E]">Track delivery status and review your purchased product bundles</p>
      </div>

      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-[#EAD8C4] animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EAD8C4] p-12 text-center space-y-3 card-shadow">
          <Package className="w-10 h-10 text-[#D9AD7A] mx-auto" />
          <p className="font-semibold text-[#4A2D22]">You have not placed any orders yet.</p>
          <Link to="/products" className="text-sm font-semibold text-[#C7652B] hover:underline">
            Explore the Catalogue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o._id}`}
              className="block bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow hover:border-[#C7652B] transition-colors space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-[#4A2D22]">{o.orderNumber}</div>
                  <div className="text-xs text-[#806D5E]">
                    Placed {new Date(o.createdAt).toLocaleString()} • {o.paymentMethod} • {o.items?.length || 0} items
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      STATUS_BADGE[o.status] || "bg-[#F3E6D6] text-[#4A2D22]"
                    }`}
                  >
                    {o.status}
                  </span>
                  <span className="text-lg font-extrabold text-[#4A2D22]">£{Number(o.totalAmount).toFixed(2)}</span>
                  <ArrowRight className="w-4 h-4 text-[#806D5E]" />
                </div>
              </div>

              {o.items?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EAD8C4]">
                  {o.items.slice(0, 4).map((it) => (
                    <div key={it._id} className="flex items-center gap-2 bg-[#FFF8F0] border border-[#EAD8C4] rounded-xl px-2.5 py-1.5">
                      <ProductImage
                        product={{
                          stockCode: it.stockCode,
                          name: it.productName,
                          imageUrl: it.product?.imageUrl,
                          categoryName: it.product?.categoryName,
                        }}
                        className="w-8 h-8 shrink-0"
                        imgClassName="object-cover"
                        rounded="rounded-md"
                      />
                      <span className="text-xs font-medium text-[#35251D] max-w-[160px] truncate">
                        {it.productName} ×{it.quantity}
                      </span>
                    </div>
                  ))}
                  {o.items.length > 4 && (
                    <span className="text-xs text-[#806D5E] self-center px-2">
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
