import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  Bot,
  Brain,
  Database,
  Download,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
} from "lucide-react";
import api from "../services/api";

const TABS = [
  { id: "overview", label: "Overview", Icon: Activity },
  { id: "dataset", label: "Dataset & EDA", Icon: Database },
  { id: "fpgrowth", label: "FP-Growth", Icon: Layers },
  { id: "ml", label: "ML Regression", Icon: Brain },
  { id: "rag", label: "RAG & AI", Icon: Bot },
  { id: "products", label: "Products", Icon: Package },
  { id: "orders", label: "Orders", Icon: ShoppingBag },
];

const ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [eda, setEda] = useState(null);
  const [summary, setSummary] = useState(null);
  const [itemsets, setItemsets] = useState([]);
  const [rules, setRules] = useState([]);
  const [mlMetrics, setMlMetrics] = useState(null);
  const [mlPredictions, setMlPredictions] = useState([]);
  const [ragStatus, setRagStatus] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bannerMsg, setBannerMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // FP-Growth form
  const [fpConfig, setFpConfig] = useState({ min_support: 0.01, min_confidence: 0.25, max_len: 4 });

  // Dataset upload
  const [datasetFile, setDatasetFile] = useState(null);

  // RAG test query
  const [ragQuery, setRagQuery] = useState("Which products pair best with heart t-light holder?");
  const [ragResults, setRagResults] = useState([]);

  // New Product modal/form
  const [newProd, setNewProd] = useState({
    stockCode: "",
    name: "",
    price: "",
    categoryName: "Home Decor & Lighting",
    stock: 100,
    description: "",
  });
  const [prodSearch, setProdSearch] = useState("");

  const notify = (msg) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(""), 4000);
  };

  const loadAll = async () => {
    try {
      const [ov, edaRes, sumRes, isRes, ruRes, mlRes, predRes, ragRes, prodRes, ordRes] =
        await Promise.allSettled([
          api.get("/admin/overview"),
          api.get("/dataset/eda"),
          api.get("/dataset/summary"),
          api.get("/fp-growth/itemsets?limit=60&min_length=2"),
          api.get("/fp-growth/rules?limit=60"),
          api.get("/ml/metrics"),
          api.get("/ml/predictions?limit=60"),
          api.get("/rag/status"),
          api.get("/products?limit=50"),
          api.get("/orders"),
        ]);

      if (ov.status === "fulfilled") setOverview(ov.value.data);
      if (edaRes.status === "fulfilled") setEda(edaRes.value.data);
      if (sumRes.status === "fulfilled") setSummary(sumRes.value.data);
      if (isRes.status === "fulfilled") setItemsets(isRes.value.data.itemsets || []);
      if (ruRes.status === "fulfilled") setRules(ruRes.value.data.rules || []);
      if (mlRes.status === "fulfilled") setMlMetrics(mlRes.value.data);
      if (predRes.status === "fulfilled") setMlPredictions(predRes.value.data.predictions || []);
      if (ragRes.status === "fulfilled") setRagStatus(ragRes.value.data);
      if (prodRes.status === "fulfilled") setProducts(prodRes.value.data.products || []);
      if (ordRes.status === "fulfilled") setOrders(ordRes.value.data.orders || []);
    } catch {
      // Handled per settled promise
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDatasetUpload = async (e) => {
    e.preventDefault();
    if (!datasetFile) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", datasetFile);
      await api.post("/dataset/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      notify("Dataset uploaded, EDA generated, and catalog synced!");
      await loadAll();
    } catch (err) {
      notify(`Upload failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRerunFpGrowth = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post("/fp-growth/run", fpConfig);
      notify(
        `FP-Growth completed: ${res.data.frequent_itemsets_count} itemsets, ${res.data.association_rules_count} rules.`
      );
      await loadAll();
    } catch (err) {
      notify(`FP-Growth failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleTrainMl = async () => {
    setBusy(true);
    try {
      const res = await api.post("/ml/train", { test_size: 0.2, random_state: 42 });
      notify(`Linear Regression retrained! R² = ${res.data.r2_score}, RMSE = ${res.data.rmse}`);
      await loadAll();
    } catch (err) {
      notify(`Training failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRebuildRag = async () => {
    setBusy(true);
    try {
      const res = await api.post("/rag/rebuild");
      setRagStatus(res.data);
      notify(`FAISS RAG index rebuilt with ${res.data.total_documents} documents!`);
    } catch (err) {
      notify(`RAG rebuild failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleTestRag = async (e) => {
    e.preventDefault();
    const res = await api.post("/rag/query", { query: ragQuery, top_k: 5 });
    setRagResults(res.data.results || []);
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/products", { ...newProd, price: Number(newProd.price), stock: Number(newProd.stock) });
      setNewProd({ stockCode: "", name: "", price: "", categoryName: "Home Decor & Lighting", stock: 100, description: "" });
      notify("Product created in MongoDB!");
      await loadAll();
    } catch (err) {
      notify(`Create failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleImageUpload = async (prodId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    await api.post(`/products/${prodId}/image`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    notify("Product image uploaded!");
    await loadAll();
  };

  const handleToggleProductAvail = async (p) => {
    await api.put(`/products/${p._id}`, { isAvailable: !p.isAvailable });
    await loadAll();
  };

  const handleDeleteProduct = async (id) => {
    await api.delete(`/products/${id}`);
    notify("Product deleted.");
    await loadAll();
  };

  const handleOrderStatusChange = async (orderId, status) => {
    await api.put(`/orders/${orderId}/status`, { status });
    notify(`Order updated to ${status}`);
    await loadAll();
  };

  const filteredProducts = products.filter(
    (p) =>
      !prodSearch.trim() ||
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.stockCode.toLowerCase().includes(prodSearch.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Admin Control & ML Operations Console</h1>
          <p className="text-sm text-slate-500">
            Live MongoDB metrics, dataset ingestion, FP-Growth tuning, Linear Regression & FAISS RAG management
          </p>
        </div>
        <button
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-navy-800 hover:border-brand-500"
        >
          <RefreshCw className="w-4 h-4" /> Refresh All
        </button>
      </div>

      {bannerMsg && (
        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-sm font-semibold">
          {bannerMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 card-shadow">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              tab === id ? "bg-navy-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Total Users", value: overview.kpis.totalUsers },
              { label: "Total Products", value: overview.kpis.totalProducts },
              { label: "Total Orders", value: overview.kpis.totalOrders },
              { label: "Order Revenue", value: `£${overview.kpis.totalRevenue.toLocaleString()}` },
              { label: "Association Rules", value: overview.kpis.totalAssociationRules },
              { label: "Avg Order Value", value: `£${overview.kpis.avgOrderValue}` },
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 card-shadow">
                <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                <div className="text-2xl font-extrabold text-navy-900 mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
              <h3 className="font-bold text-navy-900 mb-4">Orders by Status</h3>
              {overview.orderStatusBreakdown?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.orderStatusBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-sm text-slate-400">
                  No customer orders placed yet.
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4">
              <h3 className="font-bold text-navy-900">Active Pipeline Summary</h3>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <div className="font-bold text-slate-500 uppercase">Dataset</div>
                  <div className="font-bold text-navy-900">{overview.latestDataset?.fileName || "online_retail_II.xlsx"}</div>
                  <div>Raw Rows: {overview.latestDataset?.rawRows?.toLocaleString() || "—"}</div>
                  <div>Cleaned Rows: {overview.latestDataset?.cleanedRows?.toLocaleString() || "—"}</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <div className="font-bold text-slate-500 uppercase">Linear Regression</div>
                  <div className="font-bold text-navy-900">R² = {mlMetrics?.r2_score ?? overview.latestTraining?.r2Score ?? "—"}</div>
                  <div>MAE = {mlMetrics?.mae ?? overview.latestTraining?.mae ?? "—"}</div>
                  <div>RMSE = {mlMetrics?.rmse ?? overview.latestTraining?.rmse ?? "—"}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DATASET & EDA */}
      {tab === "dataset" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <form onSubmit={handleDatasetUpload} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4">
              <h3 className="font-bold text-navy-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-brand-600" /> Upload New Retail Dataset (CSV / Excel)
              </h3>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setDatasetFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={!datasetFile || busy}
                  className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 disabled:opacity-50"
                >
                  {busy ? "Processing..." : "Upload & Run EDA + Cleaning"}
                </button>
                <a
                  href="/api/dataset/download-cleaned"
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-navy-800 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-200"
                >
                  <Download className="w-3.5 h-3.5" /> Download Cleaned CSV
                </a>
              </div>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-3">
              <h3 className="font-bold text-navy-900">Preprocessing & Dataset Summary</h3>
              {summary?.preprocessing ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <div className="text-slate-500">Raw Rows</div>
                    <div className="font-extrabold text-navy-900 text-base">{summary.preprocessing.raw_rows.toLocaleString()}</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <div className="text-slate-500">Cleaned Rows</div>
                    <div className="font-extrabold text-emerald-700 text-base">{summary.preprocessing.cleaned_rows.toLocaleString()}</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <div className="text-slate-500">Valid Orders</div>
                    <div className="font-extrabold text-navy-900 text-base">{summary.preprocessing.cleaned_summary.unique_transactions.toLocaleString()}</div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <div className="text-slate-500">Unique Products</div>
                    <div className="font-extrabold text-brand-600 text-base">{summary.preprocessing.cleaned_summary.unique_products.toLocaleString()}</div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No preprocessing summary loaded.</p>
              )}
              {summary?.metadata?.column_mapping && (
                <div className="text-xs text-slate-600 pt-1">
                  <strong>Auto-Detected Column Mapping:</strong>{" "}
                  {Object.entries(summary.metadata.column_mapping)
                    .filter(([, v]) => v)
                    .map(([k, v]) => `${k}←${v}`)
                    .join(" • ")}
                </div>
              )}
            </div>
          </div>

          {eda && (
            <>
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
                  <h3 className="font-bold text-navy-900 mb-3">Monthly Revenue Trend (EDA)</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={eda.monthly_trends || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
                  <h3 className="font-bold text-navy-900 mb-3">Top 10 Most Purchased Products</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(eda.top10_purchased_products || []).slice(0, 8)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="product" width={140} tick={{ fontSize: 9 }} />
                        <Tooltip />
                        <Bar dataKey="total_quantity" fill="#6366f1" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {eda.plots && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4">
                  <h3 className="font-bold text-navy-900">Generated Matplotlib & Seaborn EDA Plots</h3>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(eda.plots).map(([key, url]) => (
                      <div key={key} className="border border-slate-200 rounded-xl p-2 bg-slate-50">
                        <img src={url} alt={key} className="w-full h-44 object-contain bg-white rounded-lg" />
                        <div className="text-[11px] font-semibold text-center text-slate-600 mt-1.5 uppercase">{key.replace(/_/g, " ")}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: FP-GROWTH */}
      {tab === "fpgrowth" && (
        <div className="space-y-6">
          <form onSubmit={handleRerunFpGrowth} className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow flex flex-wrap items-end gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600">Minimum Support</label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                max="0.5"
                value={fpConfig.min_support}
                onChange={(e) => setFpConfig({ ...fpConfig, min_support: Number(e.target.value) })}
                className="mt-1 block w-36 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Minimum Confidence</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                max="1"
                value={fpConfig.min_confidence}
                onChange={(e) => setFpConfig({ ...fpConfig, min_confidence: Number(e.target.value) })}
                className="mt-1 block w-36 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Max Itemset Length</label>
              <input
                type="number"
                min="2"
                max="6"
                value={fpConfig.max_len}
                onChange={(e) => setFpConfig({ ...fpConfig, max_len: Number(e.target.value) })}
                className="mt-1 block w-32 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
            >
              {busy ? "Running FP-Growth..." : "Rerun FP-Growth & Sync"}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow overflow-x-auto">
            <h3 className="font-bold text-navy-900 mb-3">Association Rules ({rules.length} shown)</h3>
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-2.5">Rule</th>
                  <th className="p-2.5">Antecedent</th>
                  <th className="p-2.5">Consequent</th>
                  <th className="p-2.5">Support</th>
                  <th className="p-2.5">Confidence</th>
                  <th className="p-2.5">Lift</th>
                  <th className="p-2.5">Leverage</th>
                  <th className="p-2.5">Conviction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.slice(0, 30).map((r) => (
                  <tr key={r.rule_id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-brand-600">{r.rule_id}</td>
                    <td className="p-2.5 font-medium text-navy-900">{r.antecedent_names}</td>
                    <td className="p-2.5 font-medium text-navy-900">{r.consequent_names}</td>
                    <td className="p-2.5">{Number(r.support).toFixed(4)}</td>
                    <td className="p-2.5 font-bold text-emerald-700">{(Number(r.confidence) * 100).toFixed(1)}%</td>
                    <td className="p-2.5 font-bold">{Number(r.lift).toFixed(2)}x</td>
                    <td className="p-2.5">{Number(r.leverage).toFixed(4)}</td>
                    <td className="p-2.5">{Number(r.conviction).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow overflow-x-auto">
            <h3 className="font-bold text-navy-900 mb-3">Frequent Multi-Itemsets ({itemsets.length} shown)</h3>
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-2.5">Itemset Names</th>
                  <th className="p-2.5">Codes</th>
                  <th className="p-2.5">Size</th>
                  <th className="p-2.5">Support</th>
                  <th className="p-2.5">Est. Transactions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemsets.slice(0, 25).map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2.5 font-medium text-navy-900">{it.itemset_names}</td>
                    <td className="p-2.5 text-slate-500">{it.itemset_codes}</td>
                    <td className="p-2.5">{it.length}</td>
                    <td className="p-2.5">{Number(it.support).toFixed(4)}</td>
                    <td className="p-2.5">{it.estimated_transactions?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ML REGRESSION */}
      {tab === "ml" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
            <div>
              <h3 className="font-bold text-navy-900">Linear Regression Bundle Revenue Modeler</h3>
              <p className="text-xs text-slate-500">{mlMetrics?.model_type} • Target: {mlMetrics?.target_variable}</p>
            </div>
            <button
              onClick={handleTrainMl}
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
            >
              {busy ? "Training..." : "Retrain Linear Regression"}
            </button>
          </div>

          {mlMetrics && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "R² Score", value: mlMetrics.r2_score },
                  { label: "MAE", value: mlMetrics.mae },
                  { label: "MSE", value: mlMetrics.mse },
                  { label: "RMSE", value: mlMetrics.rmse },
                ].map((m) => (
                  <div key={m.label} className="bg-white rounded-2xl border border-slate-200 p-4 card-shadow">
                    <div className="text-xs text-slate-500 font-semibold">{m.label}</div>
                    <div className="text-2xl font-extrabold text-navy-900 mt-1">{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
                  <h3 className="font-bold text-navy-900 mb-3">Actual vs Predicted Bundle Revenue (Test Set)</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" dataKey="actual_bundle_revenue" name="Actual" tick={{ fontSize: 10 }} />
                        <YAxis type="number" dataKey="predicted_bundle_revenue" name="Predicted" tick={{ fontSize: 10 }} />
                        <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                        <Scatter data={mlMetrics.test_scatter_sample || []} fill="#4f46e5" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow">
                  <h3 className="font-bold text-navy-900 mb-3">Standardized Feature Coefficients</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={mlMetrics.coefficients || []} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="feature" width={155} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="standardized_coef" fill="#0f172a" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {mlMetrics.plots && (
                <div className="grid md:grid-cols-3 gap-4">
                  {Object.entries(mlMetrics.plots).map(([k, url]) => (
                    <div key={k} className="bg-white rounded-2xl border border-slate-200 p-3 card-shadow">
                      <img src={url} alt={k} className="w-full h-48 object-contain" />
                      <div className="text-xs font-bold text-center text-slate-600 mt-1 uppercase">{k.replace(/_/g, " ")}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow overflow-x-auto">
                <h3 className="font-bold text-navy-900 mb-3">Top Bundle Revenue Predictions</h3>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="p-2.5">Rule</th>
                      <th className="p-2.5">Bundle</th>
                      <th className="p-2.5">Confidence</th>
                      <th className="p-2.5">Lift</th>
                      <th className="p-2.5">Predicted Revenue</th>
                      <th className="p-2.5">Combined Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mlPredictions.slice(0, 20).map((p) => (
                      <tr key={p.rule_id}>
                        <td className="p-2.5 font-bold text-brand-600">{p.rule_id}</td>
                        <td className="p-2.5 text-navy-900 font-medium">{p.antecedent_names} + {p.consequent_names}</td>
                        <td className="p-2.5">{(Number(p.confidence) * 100).toFixed(1)}%</td>
                        <td className="p-2.5">{Number(p.lift).toFixed(2)}x</td>
                        <td className="p-2.5 font-bold text-emerald-700">£{Number(p.predicted_bundle_revenue).toFixed(2)}</td>
                        <td className="p-2.5 font-bold">{p.combined_bundle_score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 5: RAG & AI */}
      {tab === "rag" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-bold text-navy-900">FAISS Vector Knowledge Base</h3>
              <p className="text-xs text-slate-600">
                Status: <strong>{ragStatus?.indexed ? "Indexed" : "Not Indexed"}</strong> • Documents:{" "}
                <strong>{ragStatus?.total_documents?.toLocaleString() || 0}</strong> • Model:{" "}
                <strong>{ragStatus?.embedding_model || "—"}</strong>
              </p>
            </div>
            <button
              onClick={handleRebuildRag}
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
            >
              {busy ? "Rebuilding Index..." : "Rebuild FAISS RAG Index"}
            </button>
          </div>

          <form onSubmit={handleTestRag} className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4">
            <h3 className="font-bold text-navy-900">Test Semantic & Entity Retrieval</h3>
            <div className="flex gap-2">
              <input
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold">
                Query FAISS
              </button>
            </div>
            {ragResults.length > 0 && (
              <div className="space-y-2.5">
                {ragResults.map((doc) => (
                  <div key={doc.doc_id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-navy-900">
                      <span>[{doc.doc_type}] {doc.title}</span>
                      <span className="text-brand-600">Score: {doc.retrieval_score}</span>
                    </div>
                    <p className="text-slate-600">{doc.content}</p>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 6: PRODUCTS */}
      {tab === "products" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateProduct} className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-600" /> Add New Product
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                required
                placeholder="StockCode (e.g. SKU901)"
                value={newProd.stockCode}
                onChange={(e) => setNewProd({ ...newProd, stockCode: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price (£)"
                value={newProd.price}
                onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                placeholder="Category"
                value={newProd.categoryName}
                onChange={(e) => setNewProd({ ...newProd, categoryName: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
                Add Product
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow space-y-4 overflow-x-auto">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-navy-900">Manage Products ({filteredProducts.length})</h3>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Filter loaded products..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-2.5">SKU</th>
                  <th className="p-2.5">Product</th>
                  <th className="p-2.5">Category</th>
                  <th className="p-2.5">Price</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Upload Image</th>
                  <th className="p-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.slice(0, 35).map((p) => (
                  <tr key={p._id}>
                    <td className="p-2.5 font-bold">{p.stockCode}</td>
                    <td className="p-2.5 font-medium text-navy-900">{p.name}</td>
                    <td className="p-2.5">{p.categoryName}</td>
                    <td className="p-2.5 font-bold">£{Number(p.price).toFixed(2)}</td>
                    <td className="p-2.5">
                      <button
                        onClick={() => handleToggleProductAvail(p)}
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          p.isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {p.isAvailable ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="p-2.5">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(p._id, e.target.files?.[0])}
                        className="text-[10px] w-40"
                      />
                    </td>
                    <td className="p-2.5">
                      <button onClick={() => handleDeleteProduct(p._id)} className="text-rose-600 hover:text-rose-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: ORDERS */}
      {tab === "orders" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 card-shadow overflow-x-auto">
          <h3 className="font-bold text-navy-900 mb-4">Customer Orders ({orders.length})</h3>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">No orders placed yet.</p>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-2.5">Order #</th>
                  <th className="p-2.5">Customer</th>
                  <th className="p-2.5">Items</th>
                  <th className="p-2.5">Total</th>
                  <th className="p-2.5">Payment</th>
                  <th className="p-2.5">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="p-2.5 font-bold text-navy-900">{o.orderNumber}</td>
                    <td className="p-2.5">
                      <div className="font-semibold">{o.user?.name || o.shippingAddress?.fullName}</div>
                      <div className="text-slate-500">{o.user?.email}</div>
                    </td>
                    <td className="p-2.5">{o.items?.length || 0}</td>
                    <td className="p-2.5 font-bold">£{Number(o.totalAmount).toFixed(2)}</td>
                    <td className="p-2.5">{o.paymentMethod}</td>
                    <td className="p-2.5">
                      <select
                        value={o.status}
                        onChange={(e) => handleOrderStatusChange(o._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
