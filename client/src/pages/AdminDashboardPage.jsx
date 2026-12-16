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
  Maximize2,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import ProductImage from "../components/ProductImage";
import api, { resolveBackendAssetUrl } from "../services/api";

const TABS = [
  { id: "overview", label: "Overview", Icon: Activity },
  { id: "dataset", label: "EDA & Dataset", Icon: Database },
  { id: "fpgrowth", label: "FP-Growth", Icon: Layers },
  { id: "ml", label: "Linear Regression", Icon: Brain },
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

const formatAxisLabel = (val, maxLen) => {
  const str = String(val ?? "");
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
};

const formatCompactNumber = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return val;
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(0)}k`;
  return String(num);
};

export default function AdminDashboardPage() {
  const [tab, setTab] = useState("overview");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false
  );
  const [previewPlot, setPreviewPlot] = useState(null);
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
  const [bannerError, setBannerError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloadingCsv, setDownloadingCsv] = useState(false);

  const [fpConfig, setFpConfig] = useState({ min_support: 0.01, min_confidence: 0.25, max_len: 4 });
  const [datasetFile, setDatasetFile] = useState(null);
  const [ragQuery, setRagQuery] = useState("Which products pair best with heart t-light holder?");
  const [ragResults, setRagResults] = useState([]);
  const [newProd, setNewProd] = useState({
    stockCode: "",
    name: "",
    price: "",
    categoryName: "Home Decor & Lighting",
    stock: 100,
    imageUrl: "",
    description: "",
  });
  const [prodSearch, setProdSearch] = useState("");
  const [editingImageId, setEditingImageId] = useState(null);
  const [editingImageUrl, setEditingImageUrl] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const notify = (msg, isError = false) => {
    setBannerMsg(msg);
    setBannerError(isError);
    setTimeout(() => {
      setBannerMsg("");
      setBannerError(false);
    }, 5000);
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
          api.get("/products?limit=60"),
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
      await api.post("/dataset/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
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
      notify(`FP-Growth completed: ${res.data.frequent_itemsets_count} itemsets, ${res.data.association_rules_count} rules.`);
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
      setNewProd({
        stockCode: "",
        name: "",
        price: "",
        categoryName: "Home Decor & Lighting",
        stock: 100,
        imageUrl: "",
        description: "",
      });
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
    await api.post(`/products/${prodId}/image`, fd, { headers: { "Content-Type": "multipart/form-data" } });
    notify("Product image uploaded!");
    await loadAll();
  };

  const handleSaveImageUrl = async (prodId) => {
    await api.put(`/products/${prodId}`, { imageUrl: editingImageUrl.trim() });
    setEditingImageId(null);
    setEditingImageUrl("");
    notify("Product image URL updated!");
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

  const handleDownloadCleanedCsv = async () => {
    if (downloadingCsv) return;
    setDownloadingCsv(true);
    try {
      const res = await api.get("/dataset/download-cleaned", {
        responseType: "blob",
        timeout: 300000,
      });

      const contentType = (res.headers["content-type"] || "").toLowerCase();
      if (contentType.includes("text/html") || contentType.includes("application/json")) {
        const text = res.data instanceof Blob ? await res.data.text() : "";
        let errMsg = "Unexpected non-CSV response from server.";
        try {
          const parsed = JSON.parse(text);
          errMsg = parsed.message || parsed.detail || errMsg;
        } catch {
          // Ignore non-JSON error text
        }
        throw new Error(errMsg);
      }

      const disposition = res.headers["content-disposition"] || "";
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const basicMatch = disposition.match(/filename="?([^";]+)"?/i);
      const filename = utf8Match?.[1]
        ? decodeURIComponent(utf8Match[1])
        : basicMatch?.[1] || "cleaned_transactions.csv";

      const blob =
        res.data instanceof Blob ? res.data : new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      if (blob.size === 0) {
        throw new Error("Downloaded file is empty.");
      }

      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);

      notify(`Cleaned dataset downloaded (${filename}).`);
    } catch (err) {
      let message = err.message || "Unable to download cleaned dataset.";
      if (err.response?.data instanceof Blob) {
        try {
          const raw = await err.response.data.text();
          const parsed = JSON.parse(raw);
          message = parsed.message || parsed.detail || message;
        } catch {
          // Keep original error message if blob is not JSON
        }
      } else if (err.response?.data?.message || err.response?.data?.detail) {
        message = err.response.data.message || err.response.data.detail;
      }
      notify(`Download failed: ${message}`, true);
    } finally {
      setDownloadingCsv(false);
    }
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#C7652B]">
            AAYKE (ಆಯ್ಕೆ) • Business &amp; ML Intelligence
          </span>
          <h1 className="text-2xl font-extrabold text-[#4A2D22]">AAYKE Admin Console</h1>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#EAD8C4] text-sm font-semibold text-[#4A2D22] hover:border-[#C7652B]"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Data
        </button>
      </div>

      {bannerMsg && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-semibold ${
            bannerError
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-[#F3E6D6] border-[#D9AD7A] text-[#4A2D22]"
          }`}
        >
          {bannerMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto sm:flex-wrap gap-1.5 bg-white p-2 rounded-2xl border border-[#EAD8C4] card-shadow">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              tab === id ? "bg-[#C7652B] text-white" : "text-[#806D5E] hover:bg-[#FFF8F0] hover:text-[#4A2D22]"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {[
              { label: "Total Products", value: overview.kpis.totalProducts },
              { label: "Total Orders", value: overview.kpis.totalOrders },
              { label: "Total Customers & Users", value: overview.kpis.totalUsers },
              { label: "Order Revenue", value: `£${overview.kpis.totalRevenue.toLocaleString()}` },
              { label: "Association Rules", value: overview.kpis.totalAssociationRules },
              {
                label: "Model Training",
                value: overview.latestTraining?.status ? overview.latestTraining.status.toUpperCase() : "READY",
              },
            ].map((k) => (
              <div key={k.label} className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-3.5 sm:p-4 card-shadow">
                <div className="text-[11px] sm:text-xs font-semibold text-[#806D5E]">{k.label}</div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#4A2D22] mt-1 break-words">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow">
              <h3 className="font-bold text-[#4A2D22] mb-4">Order Status Breakdown</h3>
              {overview.orderStatusBreakdown?.length > 0 ? (
                <div className="h-56 sm:h-64 lg:h-72 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={overview.orderStatusBreakdown}
                      margin={{ top: 8, right: 8, left: isMobile ? -16 : 0, bottom: isMobile ? 20 : 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAD8C4" />
                      <XAxis
                        dataKey="status"
                        interval={0}
                        angle={isMobile ? -25 : 0}
                        textAnchor={isMobile ? "end" : "middle"}
                        height={isMobile ? 48 : 30}
                        tick={{ fontSize: isMobile ? 9 : 11 }}
                      />
                      <YAxis allowDecimals={false} width={isMobile ? 32 : 42} tick={{ fontSize: isMobile ? 10 : 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#C7652B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-sm text-[#806D5E]">
                  No orders placed yet.
                </div>
              )}
            </div>

            <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-4">
              <h3 className="font-bold text-[#4A2D22]">ML &amp; Dataset Telemetry</h3>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#FFF8F0] rounded-xl p-4 border border-[#EAD8C4] space-y-1">
                  <div className="font-bold text-[#806D5E] uppercase">Active Dataset</div>
                  <div className="font-bold text-[#4A2D22]">{overview.latestDataset?.fileName || "online_retail_II.xlsx"}</div>
                  <div>Raw Rows: {overview.latestDataset?.rawRows?.toLocaleString() || "—"}</div>
                  <div>Cleaned Rows: {overview.latestDataset?.cleanedRows?.toLocaleString() || "—"}</div>
                </div>
                <div className="bg-[#FFF8F0] rounded-xl p-4 border border-[#EAD8C4] space-y-1">
                  <div className="font-bold text-[#806D5E] uppercase">Regression Fit</div>
                  <div className="font-bold text-[#4A2D22]">R² = {mlMetrics?.r2_score ?? overview.latestTraining?.r2Score ?? "—"}</div>
                  <div>MAE = {mlMetrics?.mae ?? overview.latestTraining?.mae ?? "—"}</div>
                  <div>RMSE = {mlMetrics?.rmse ?? overview.latestTraining?.rmse ?? "—"}</div>
                </div>
              </div>
              <p className="text-[11px] text-[#806D5E]">
                Note: R² is a regression goodness-of-fit metric measuring variance explained in bundle order revenue, not classification accuracy.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DATASET & EDA */}
      {tab === "dataset" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <form onSubmit={handleDatasetUpload} className="min-w-0 lg:col-span-5 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-4">
              <h3 className="font-bold text-[#4A2D22] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#C7652B]" /> Upload Retail Dataset (CSV / Excel)
              </h3>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setDatasetFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#806D5E] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#F3E6D6] file:text-[#A9471D] file:font-semibold"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={!datasetFile || busy}
                  className="px-4 py-2.5 rounded-xl bg-[#C7652B] text-white text-xs font-bold hover:bg-[#A9471D] disabled:opacity-50"
                >
                  {busy ? "Processing..." : "Upload & Run EDA + Cleaning"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCleanedCsv}
                  disabled={downloadingCsv}
                  className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#EAD8C4] text-[#4A2D22] text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#C7652B] disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingCsv ? "Downloading CSV..." : "Download Cleaned CSV"}
                </button>
              </div>
            </form>

            <div className="min-w-0 lg:col-span-7 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-3">
              <h3 className="font-bold text-[#4A2D22]">Preprocessing &amp; Dataset Summary</h3>
              {summary?.preprocessing ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-[#FFF8F0] p-3 rounded-xl border border-[#EAD8C4]">
                    <div className="text-[#806D5E]">Raw Rows</div>
                    <div className="font-extrabold text-[#4A2D22] text-base">{summary.preprocessing.raw_rows.toLocaleString()}</div>
                  </div>
                  <div className="bg-[#FFF8F0] p-3 rounded-xl border border-[#EAD8C4]">
                    <div className="text-[#806D5E]">Cleaned Rows</div>
                    <div className="font-extrabold text-[#2E7D4F] text-base">{summary.preprocessing.cleaned_rows.toLocaleString()}</div>
                  </div>
                  <div className="bg-[#FFF8F0] p-3 rounded-xl border border-[#EAD8C4]">
                    <div className="text-[#806D5E]">Valid Orders</div>
                    <div className="font-extrabold text-[#4A2D22] text-base">{summary.preprocessing.cleaned_summary.unique_transactions.toLocaleString()}</div>
                  </div>
                  <div className="bg-[#FFF8F0] p-3 rounded-xl border border-[#EAD8C4]">
                    <div className="text-[#806D5E]">Unique Products</div>
                    <div className="font-extrabold text-[#C7652B] text-base">{summary.preprocessing.cleaned_summary.unique_products.toLocaleString()}</div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#806D5E]">No preprocessing summary loaded.</p>
              )}
              {summary?.metadata?.column_mapping && (
                <div className="text-xs text-[#806D5E] pt-1">
                  <strong className="text-[#35251D]">Detected Column Mapping:</strong>{" "}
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
                <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow">
                  <h3 className="font-bold text-[#4A2D22] mb-3">Monthly Revenue Trend (EDA)</h3>
                  <div className="h-56 sm:h-64 lg:h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={eda.monthly_trends || []}
                        margin={{ top: 8, right: 8, left: isMobile ? -12 : 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAD8C4" />
                        <XAxis
                          dataKey="month"
                          minTickGap={isMobile ? 28 : 16}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <YAxis
                          width={isMobile ? 44 : 56}
                          tickFormatter={(v) => `£${formatCompactNumber(v)}`}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <Tooltip />
                        <Line type="monotone" dataKey="revenue" stroke="#C7652B" strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow">
                  <h3 className="font-bold text-[#4A2D22] mb-3">Top Purchased Products</h3>
                  <div className="h-64 sm:h-72 lg:h-80 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(eda.top10_purchased_products || []).slice(0, 8)}
                        layout="vertical"
                        margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAD8C4" />
                        <XAxis
                          type="number"
                          tickFormatter={formatCompactNumber}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="product"
                          width={isMobile ? 96 : 150}
                          tickFormatter={(v) => formatAxisLabel(v, isMobile ? 14 : 24)}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <Tooltip />
                        <Bar dataKey="total_quantity" fill="#E58A45" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {eda.plots && (
                <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-[#4A2D22]">Generated Matplotlib &amp; Seaborn EDA Charts</h3>
                    <span className="text-[11px] text-[#806D5E]">Click any chart to expand full view</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(eda.plots).map(([key, url]) => {
                      const title = key.replace(/_/g, " ");
                      const resolvedUrl = resolveBackendAssetUrl(url);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPreviewPlot({ title, url: resolvedUrl })}
                          className="group min-w-0 text-left border border-[#EAD8C4] hover:border-[#C7652B] rounded-xl p-2.5 bg-[#FFF8F0] transition-colors"
                        >
                          <div className="relative aspect-[16/10] w-full bg-white rounded-lg overflow-hidden">
                            <img
                              src={resolvedUrl}
                              alt={title}
                              loading="lazy"
                              className="w-full h-full object-contain"
                            />
                            <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#4A2D22]/80 text-white opacity-85 group-hover:opacity-100">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-center text-[#806D5E] mt-2 uppercase">{title}</div>
                        </button>
                      );
                    })}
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
          <form onSubmit={handleRerunFpGrowth} className="bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow flex flex-wrap items-end gap-4">
            <div>
              <label className="text-xs font-semibold text-[#806D5E]">Minimum Support</label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                max="0.5"
                value={fpConfig.min_support}
                onChange={(e) => setFpConfig({ ...fpConfig, min_support: Number(e.target.value) })}
                className="mt-1 block w-36 px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#806D5E]">Minimum Confidence</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                max="1"
                value={fpConfig.min_confidence}
                onChange={(e) => setFpConfig({ ...fpConfig, min_confidence: Number(e.target.value) })}
                className="mt-1 block w-36 px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#806D5E]">Max Itemset Length</label>
              <input
                type="number"
                min="2"
                max="6"
                value={fpConfig.max_len}
                onChange={(e) => setFpConfig({ ...fpConfig, max_len: Number(e.target.value) })}
                className="mt-1 block w-32 px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white text-xs font-bold"
            >
              {busy ? "Running FP-Growth..." : "Rerun FP-Growth & Sync"}
            </button>
          </form>

          <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow overflow-x-auto">
            <h3 className="font-bold text-[#4A2D22] mb-3">Association Rules ({rules.length} loaded)</h3>
            <table className="w-full min-w-[680px] text-xs text-left">
              <thead className="bg-[#FFF8F0] text-[#806D5E] uppercase">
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
              <tbody className="divide-y divide-[#EAD8C4]">
                {rules.slice(0, 30).map((r) => (
                  <tr key={r.rule_id} className="hover:bg-[#FFF8F0]">
                    <td className="p-2.5 font-bold text-[#C7652B]">{r.rule_id}</td>
                    <td className="p-2.5 font-medium text-[#35251D]">{r.antecedent_names}</td>
                    <td className="p-2.5 font-medium text-[#35251D]">{r.consequent_names}</td>
                    <td className="p-2.5">{Number(r.support).toFixed(4)}</td>
                    <td className="p-2.5 font-bold text-[#2E7D4F]">{(Number(r.confidence) * 100).toFixed(1)}%</td>
                    <td className="p-2.5 font-bold text-[#4A2D22]">{Number(r.lift).toFixed(2)}x</td>
                    <td className="p-2.5">{Number(r.leverage).toFixed(4)}</td>
                    <td className="p-2.5">{Number(r.conviction).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow overflow-x-auto">
            <h3 className="font-bold text-[#4A2D22] mb-3">Frequent Multi-Itemsets ({itemsets.length} loaded)</h3>
            <table className="w-full min-w-[560px] text-xs text-left">
              <thead className="bg-[#FFF8F0] text-[#806D5E] uppercase">
                <tr>
                  <th className="p-2.5">Itemset Names</th>
                  <th className="p-2.5">Codes</th>
                  <th className="p-2.5">Size</th>
                  <th className="p-2.5">Support</th>
                  <th className="p-2.5">Est. Transactions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD8C4]">
                {itemsets.slice(0, 25).map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2.5 font-medium text-[#35251D]">{it.itemset_names}</td>
                    <td className="p-2.5 text-[#806D5E]">{it.itemset_codes}</td>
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

      {/* TAB 4: LINEAR REGRESSION */}
      {tab === "ml" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow">
            <div>
              <h3 className="font-bold text-[#4A2D22]">Linear Regression Bundle Revenue Modeler</h3>
              <p className="text-xs text-[#806D5E]">
                {mlMetrics?.model_type} • Target: {mlMetrics?.target_variable}. Note: R² is a regression goodness-of-fit metric, not classification accuracy.
              </p>
            </div>
            <button
              type="button"
              onClick={handleTrainMl}
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white text-xs font-bold"
            >
              {busy ? "Training..." : "Retrain Linear Regression"}
            </button>
          </div>

          {mlMetrics && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "R² (Goodness-of-Fit)", value: mlMetrics.r2_score },
                  { label: "MAE", value: mlMetrics.mae },
                  { label: "MSE", value: mlMetrics.mse },
                  { label: "RMSE", value: mlMetrics.rmse },
                ].map((m) => (
                  <div key={m.label} className="bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow">
                    <div className="text-xs text-[#806D5E] font-semibold">{m.label}</div>
                    <div className="text-2xl font-extrabold text-[#4A2D22] mt-1">{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow">
                  <h3 className="font-bold text-[#4A2D22] mb-3">Actual vs Predicted Bundle Revenue</h3>
                  <div className="h-56 sm:h-64 lg:h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 8, right: 12, left: isMobile ? -12 : 4, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAD8C4" />
                        <XAxis
                          type="number"
                          dataKey="actual_bundle_revenue"
                          name="Actual"
                          tickFormatter={(v) => `£${formatCompactNumber(v)}`}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <YAxis
                          type="number"
                          dataKey="predicted_bundle_revenue"
                          name="Predicted"
                          width={isMobile ? 44 : 56}
                          tickFormatter={(v) => `£${formatCompactNumber(v)}`}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                        <Scatter data={mlMetrics.test_scatter_sample || []} fill="#C7652B" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow">
                  <h3 className="font-bold text-[#4A2D22] mb-3">Standardized Feature Coefficients</h3>
                  <div className="h-60 sm:h-64 lg:h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={mlMetrics.coefficients || []}
                        layout="vertical"
                        margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAD8C4" />
                        <XAxis type="number" tick={{ fontSize: isMobile ? 9 : 10 }} />
                        <YAxis
                          type="category"
                          dataKey="feature"
                          width={isMobile ? 105 : 165}
                          tickFormatter={(v) => formatAxisLabel(v, isMobile ? 15 : 26)}
                          tick={{ fontSize: isMobile ? 9 : 10 }}
                        />
                        <Tooltip />
                        <Bar dataKey="standardized_coef" fill="#4A2D22" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {mlMetrics.plots && (
                <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-[#4A2D22]">Linear Regression Diagnostic Plots</h3>
                    <span className="text-[11px] text-[#806D5E]">Click any chart to expand full view</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(mlMetrics.plots).map(([k, url]) => {
                      const title = k.replace(/_/g, " ");
                      const resolvedUrl = resolveBackendAssetUrl(url);
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setPreviewPlot({ title, url: resolvedUrl })}
                          className="group min-w-0 text-left bg-[#FFF8F0] rounded-2xl border border-[#EAD8C4] hover:border-[#C7652B] p-2.5 transition-colors"
                        >
                          <div className="relative aspect-[16/10] w-full bg-white rounded-xl overflow-hidden">
                            <img src={resolvedUrl} alt={title} loading="lazy" className="w-full h-full object-contain" />
                            <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#4A2D22]/80 text-white opacity-85 group-hover:opacity-100">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="text-xs font-bold text-center text-[#806D5E] mt-2 uppercase">{title}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow overflow-x-auto">
                <h3 className="font-bold text-[#4A2D22] mb-3">Predicted Bundle Revenue Rankings</h3>
                <table className="w-full min-w-[640px] text-xs text-left">
                  <thead className="bg-[#FFF8F0] text-[#806D5E] uppercase">
                    <tr>
                      <th className="p-2.5">Rule</th>
                      <th className="p-2.5">Bundle</th>
                      <th className="p-2.5">Confidence</th>
                      <th className="p-2.5">Lift</th>
                      <th className="p-2.5">Predicted Revenue</th>
                      <th className="p-2.5">Combined Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAD8C4]">
                    {mlPredictions.slice(0, 20).map((p) => (
                      <tr key={p.rule_id}>
                        <td className="p-2.5 font-bold text-[#C7652B]">{p.rule_id}</td>
                        <td className="p-2.5 text-[#35251D] font-medium">{p.antecedent_names} + {p.consequent_names}</td>
                        <td className="p-2.5">{(Number(p.confidence) * 100).toFixed(1)}%</td>
                        <td className="p-2.5">{Number(p.lift).toFixed(2)}x</td>
                        <td className="p-2.5 font-bold text-[#2E7D4F]">£{Number(p.predicted_bundle_revenue).toFixed(2)}</td>
                        <td className="p-2.5 font-bold text-[#4A2D22]">{p.combined_bundle_score}</td>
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
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow">
              <div className="text-xs text-[#806D5E] font-semibold">FAISS Index Status</div>
              <div className="text-lg font-extrabold text-[#2E7D4F] mt-1">{ragStatus?.indexed ? "INDEXED" : "NOT INDEXED"}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow">
              <div className="text-xs text-[#806D5E] font-semibold">Indexed Documents</div>
              <div className="text-lg font-extrabold text-[#4A2D22] mt-1">{ragStatus?.total_documents?.toLocaleString() || 0}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow">
              <div className="text-xs text-[#806D5E] font-semibold">Vector Store</div>
              <div className="text-sm font-bold text-[#4A2D22] mt-1">{ragStatus?.vector_store || "FAISS"}</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EAD8C4] p-4 card-shadow">
              <div className="text-xs text-[#806D5E] font-semibold">LLM Mode</div>
              <div className="text-sm font-bold text-[#C7652B] mt-1">Configurable / Local RAG Fallback</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#806D5E]">
              Embedding Model: <strong className="text-[#4A2D22]">{ragStatus?.embedding_model || "—"}</strong>
            </div>
            <button
              type="button"
              onClick={handleRebuildRag}
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white text-xs font-bold"
            >
              {busy ? "Rebuilding Index..." : "Rebuild FAISS RAG Index"}
            </button>
          </div>

          <form onSubmit={handleTestRag} className="bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow space-y-4">
            <h3 className="font-bold text-[#4A2D22]">Test Semantic &amp; Entity Retrieval</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#4A2D22] text-white text-xs font-bold shrink-0">
                Query FAISS
              </button>
            </div>
            {ragResults.length > 0 && (
              <div className="space-y-2.5">
                {ragResults.map((doc) => (
                  <div key={doc.doc_id} className="p-3.5 rounded-xl bg-[#FFF8F0] border border-[#EAD8C4] text-xs space-y-1">
                    <div className="flex justify-between font-bold text-[#4A2D22]">
                      <span>[{doc.doc_type}] {doc.title}</span>
                      <span className="text-[#C7652B]">Score: {doc.retrieval_score}</span>
                    </div>
                    <p className="text-[#806D5E]">{doc.content}</p>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 6: PRODUCTS WITH IMAGE PREVIEWS & URL/UPLOAD MANAGEMENT */}
      {tab === "products" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateProduct} className="bg-white rounded-2xl border border-[#EAD8C4] p-5 card-shadow space-y-4">
            <h3 className="font-bold text-[#4A2D22] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#C7652B]" /> Add New Product
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                required
                placeholder="StockCode (e.g. SKU901)"
                value={newProd.stockCode}
                onChange={(e) => setNewProd({ ...newProd, stockCode: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
              />
              <input
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price (£)"
                value={newProd.price}
                onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
              />
              <input
                placeholder="Category"
                value={newProd.categoryName}
                onChange={(e) => setNewProd({ ...newProd, categoryName: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
              />
              <input
                placeholder="Image URL (optional)"
                value={newProd.imageUrl}
                onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
              />
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#C7652B] text-white text-xs font-bold">
                Add Product
              </button>
            </div>
          </form>

          <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-[#4A2D22]">Manage Products ({filteredProducts.length})</h3>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#806D5E] absolute left-3 top-2.5" />
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Filter loaded products..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-xs"
                />
              </div>
            </div>

            <table className="w-full min-w-[720px] text-xs text-left">
              <thead className="bg-[#FFF8F0] text-[#806D5E] uppercase">
                <tr>
                  <th className="p-2.5">Preview</th>
                  <th className="p-2.5">SKU</th>
                  <th className="p-2.5">Product</th>
                  <th className="p-2.5">Category</th>
                  <th className="p-2.5">Price</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Image URL / Upload</th>
                  <th className="p-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD8C4]">
                {filteredProducts.slice(0, 35).map((p) => (
                  <tr key={p._id}>
                    <td className="p-2.5">
                      <ProductImage product={p} className="w-11 h-11" imgClassName="object-cover" rounded="rounded-lg" />
                    </td>
                    <td className="p-2.5 font-bold text-[#4A2D22]">{p.stockCode}</td>
                    <td className="p-2.5 font-medium text-[#35251D]">{p.name}</td>
                    <td className="p-2.5 text-[#806D5E]">{p.categoryName}</td>
                    <td className="p-2.5 font-bold text-[#4A2D22]">£{Number(p.price).toFixed(2)}</td>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleProductAvail(p)}
                        className={`px-2.5 py-0.5 rounded-full font-bold ${
                          p.isAvailable ? "bg-emerald-50 text-[#2E7D4F]" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {p.isAvailable ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="p-2.5 space-y-1.5">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(p._id, e.target.files?.[0])}
                        className="text-[10px] w-40 block"
                      />
                      {editingImageId === p._id ? (
                        <div className="flex gap-1">
                          <input
                            value={editingImageUrl}
                            onChange={(e) => setEditingImageUrl(e.target.value)}
                            placeholder="https://... or /images/..."
                            className="px-2 py-1 rounded border border-[#EAD8C4] text-[10px] w-32"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveImageUrl(p._id)}
                            className="px-2 py-1 rounded bg-[#4A2D22] text-white text-[10px] font-bold"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingImageId(p._id);
                            setEditingImageUrl(p.imageUrl || "");
                          }}
                          className="text-[10px] font-semibold text-[#C7652B] hover:underline"
                        >
                          Edit Image URL
                        </button>
                      )}
                    </td>
                    <td className="p-2.5">
                      <button type="button" onClick={() => handleDeleteProduct(p._id)} className="text-rose-600 hover:text-rose-800">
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
        <div className="min-w-0 bg-white rounded-2xl border border-[#EAD8C4] p-4 sm:p-5 card-shadow overflow-x-auto">
          <h3 className="font-bold text-[#4A2D22] mb-4">Customer Orders ({orders.length})</h3>
          {orders.length === 0 ? (
            <p className="text-sm text-[#806D5E]">No orders placed yet.</p>
          ) : (
            <table className="w-full min-w-[640px] text-xs text-left">
              <thead className="bg-[#FFF8F0] text-[#806D5E] uppercase">
                <tr>
                  <th className="p-2.5">Order #</th>
                  <th className="p-2.5">Customer</th>
                  <th className="p-2.5">Items</th>
                  <th className="p-2.5">Total</th>
                  <th className="p-2.5">Payment</th>
                  <th className="p-2.5">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD8C4]">
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="p-2.5 font-bold text-[#4A2D22]">{o.orderNumber}</td>
                    <td className="p-2.5">
                      <div className="font-semibold text-[#35251D]">{o.user?.name || o.shippingAddress?.fullName}</div>
                      <div className="text-[#806D5E]">{o.user?.email}</div>
                    </td>
                    <td className="p-2.5">{o.items?.length || 0}</td>
                    <td className="p-2.5 font-bold text-[#4A2D22]">£{Number(o.totalAmount).toFixed(2)}</td>
                    <td className="p-2.5 text-[#806D5E]">{o.paymentMethod}</td>
                    <td className="p-2.5">
                      <select
                        value={o.status}
                        onChange={(e) => handleOrderStatusChange(o._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#EAD8C4] bg-[#FFF8F0] font-semibold text-[#35251D]"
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

      {previewPlot && (
        <div
          className="fixed inset-0 z-50 bg-[#35251D]/70 p-4 flex items-center justify-center"
          onClick={() => setPreviewPlot(null)}
          role="dialog"
          aria-modal="true"
          aria-label={previewPlot.title}
        >
          <div
            className="bg-white rounded-2xl border border-[#EAD8C4] max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#FFF8F0] border-b border-[#EAD8C4] flex items-center justify-between gap-3">
              <h4 className="font-bold text-xs sm:text-sm text-[#4A2D22] uppercase truncate">
                {previewPlot.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewPlot(null)}
                aria-label="Close chart preview"
                className="p-1.5 rounded-lg text-[#4A2D22] hover:bg-[#EAD8C4]/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 sm:p-6 overflow-auto bg-white flex items-center justify-center">
              <img
                src={previewPlot.url}
                alt={previewPlot.title}
                className="w-full h-auto max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
