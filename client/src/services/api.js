import axios from "axios";

const rawBase = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export const BACKEND_ORIGIN = rawBase;
export const API_BASE_URL = rawBase ? `${rawBase}/api` : "/api";

export function resolveBackendAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  if (
    rawBase &&
    (url.startsWith("/uploads/") || url.startsWith("/ml-static/") || url.startsWith("/api/"))
  ) {
    return `${rawBase}${url}`;
  }
  return url;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 180000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pbpm_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
