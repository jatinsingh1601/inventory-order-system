import axios from "axios";

// API base URL comes from an env var so the same build works locally and in
// production. Vite exposes vars prefixed with VITE_ at build time.
// Falls back to localhost for local `npm run dev`.
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({ baseURL });

// Unwrap data and surface a clean error message for toasts.
function handle(promise) {
  return promise.then((r) => r.data).catch((err) => {
    const detail = err?.response?.data?.detail;
    const msg = Array.isArray(detail)
      ? detail.map((d) => d.msg).join(", ")
      : detail || err.message || "Request failed";
    throw new Error(msg);
  });
}

export const ProductsAPI = {
  list: (search) => handle(api.get("/api/products", { params: { search } })),
  create: (data) => handle(api.post("/api/products", data)),
  update: (id, data) => handle(api.put(`/api/products/${id}`, data)),
  remove: (id) => handle(api.delete(`/api/products/${id}`)),
};

export const CustomersAPI = {
  list: (search) => handle(api.get("/api/customers", { params: { search } })),
  create: (data) => handle(api.post("/api/customers", data)),
  update: (id, data) => handle(api.put(`/api/customers/${id}`, data)),
  remove: (id) => handle(api.delete(`/api/customers/${id}`)),
};

export const OrdersAPI = {
  list: () => handle(api.get("/api/orders")),
  create: (data) => handle(api.post("/api/orders", data)),
  cancel: (id) => handle(api.patch(`/api/orders/${id}/cancel`)),
  setStatus: (id, status) => handle(api.patch(`/api/orders/${id}/status`, { status })),
};

export const DashboardAPI = {
  get: () => handle(api.get("/api/dashboard")),
};
