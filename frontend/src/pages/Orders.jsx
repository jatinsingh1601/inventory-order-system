import { useEffect, useState } from "react";
import {
  Plus, ShoppingCart, X, ChevronDown, ChevronRight, Ban, CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../components/Modal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { moneyExact, StatusBadge } from "../components/ui.jsx";
import { OrdersAPI, ProductsAPI, CustomersAPI } from "../api/client.js";

const FILTERS = ["all", "pending", "completed", "cancelled"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ product_id: "", quantity: 1 }]);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([OrdersAPI.list(), ProductsAPI.list(), CustomersAPI.list()])
      .then(([o, p, c]) => { setOrders(o); setProducts(p); setCustomers(c); })
      .catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const productById = (id) => products.find((p) => p.id === Number(id));
  const total = lines.reduce((s, l) => {
    const p = productById(l.product_id);
    return s + (p ? Number(p.price) * Number(l.quantity || 0) : 0);
  }, 0);

  const addLine = () => setLines([...lines, { product_id: "", quantity: 1 }]);
  const removeLine = (i) => setLines(lines.filter((_, idx) => idx !== i));
  const updateLine = (i, f, v) => setLines(lines.map((l, idx) => (idx === i ? { ...l, [f]: v } : l)));
  const openCreate = () => { setCustomerId(""); setLines([{ product_id: "", quantity: 1 }]); setOpen(true); };

  const submit = async (e) => {
    e.preventDefault();
    const items = lines.filter((l) => l.product_id && Number(l.quantity) > 0)
      .map((l) => ({ product_id: Number(l.product_id), quantity: Number(l.quantity) }));
    if (!customerId) return toast.error("Select a customer");
    if (items.length === 0) return toast.error("Add at least one product");
    setSaving(true);
    try {
      await OrdersAPI.create({ customer_id: Number(customerId), items });
      toast.success("Order placed — stock updated");
      setOpen(false); load();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const setStatus = async (o, status) => {
    if (status === "cancelled" && !confirm(`Cancel order #${o.id}? Stock will be restored.`)) return;
    try {
      await OrdersAPI.setStatus(o.id, status);
      toast.success(status === "cancelled" ? "Order cancelled & restocked" : `Order marked ${status}`);
      load();
    } catch (err) { toast.error(err.message); }
  };

  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const counts = orders.reduce((a, o) => ((a[o.status] = (a[o.status] || 0) + 1), a), {});

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-content">Orders</h1>
          <p className="text-sm text-muted">{orders.length} total order{orders.length !== 1 && "s"}</p>
        </div>
        <button className="btn-primary ml-auto" onClick={openCreate}><Plus size={16} /> New Order</button>
      </div>

      {/* filter tabs */}
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`btn-xs capitalize ${filter === f ? "bg-brand-500 text-white shadow-glow" : "border border-line bg-surface2 text-muted hover:text-content"}`}>
            {f}{f !== "all" && counts[f] ? ` (${counts[f]})` : f === "all" ? ` (${orders.length})` : ""}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.map((o) => {
          const isOpen = expanded === o.id;
          return (
            <div key={o.id} className="card overflow-hidden">
              <button onClick={() => setExpanded(isOpen ? null : o.id)}
                className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-surface2/60 sm:gap-4 sm:px-5">
                {isOpen ? <ChevronDown size={18} className="shrink-0 text-muted" /> : <ChevronRight size={18} className="shrink-0 text-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-content">Order #{o.id} · {o.customer.name}</p>
                  <p className="text-xs text-muted">{new Date(o.created_at).toLocaleString()} · {o.items.length} item(s)</p>
                </div>
                <StatusBadge status={o.status} />
                <span className="w-20 text-right font-semibold text-content sm:w-24">{moneyExact(o.total_amount)}</span>
              </button>

              {isOpen && (
                <div className="border-t border-line bg-surface2/40 px-4 py-4 sm:px-5">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead><tr><th className="th">Product</th><th className="th">SKU</th><th className="th">Qty</th><th className="th">Unit</th><th className="th text-right">Subtotal</th></tr></thead>
                      <tbody className="divide-y divide-line">
                        {o.items.map((it) => (
                          <tr key={it.id}>
                            <td className="td text-content">{it.product.name}</td>
                            <td className="td font-mono text-xs text-brand-400">{it.product.sku}</td>
                            <td className="td">{it.quantity}</td>
                            <td className="td">{moneyExact(it.unit_price)}</td>
                            <td className="td text-right">{moneyExact(it.unit_price * it.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {o.status !== "cancelled" && (
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      {o.status === "pending" && (
                        <button className="btn-xs bg-emerald-500 text-white hover:bg-emerald-600" onClick={() => setStatus(o, "completed")}>
                          <CheckCircle2 size={14} className="-mt-0.5 mr-1 inline" /> Mark completed
                        </button>
                      )}
                      <button className="btn-xs bg-rose-500 text-white hover:bg-rose-600" onClick={() => setStatus(o, "cancelled")}>
                        <Ban size={14} className="-mt-0.5 mr-1 inline" /> Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!loading && shown.length === 0 && (
        <div className="card"><EmptyState icon={ShoppingCart} title={filter === "all" ? "No orders yet" : `No ${filter} orders`} hint="Create an order — stock is validated automatically." /></div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New Order" subtitle="Stock is checked before the order is placed." width="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Customer</label>
            <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="">Select a customer…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.email}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Items</label>
            <div className="space-y-2">
              {lines.map((line, i) => {
                const p = productById(line.product_id);
                return (
                  <div key={i} className="flex items-center gap-2">
                    <select className="input flex-1" value={line.product_id} onChange={(e) => updateLine(i, "product_id", e.target.value)}>
                      <option value="">Select product…</option>
                      {products.map((pr) => (
                        <option key={pr.id} value={pr.id} disabled={pr.stock === 0}>
                          {pr.name} ({pr.stock} in stock) — {moneyExact(pr.price)}
                        </option>
                      ))}
                    </select>
                    <input type="number" min="1" max={p?.stock || undefined} className="input w-20"
                      value={line.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} />
                    <button type="button" onClick={() => removeLine(i)} disabled={lines.length === 1}
                      className="rounded-lg p-2 text-muted transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-40">
                      <X size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
            <button type="button" className="btn-ghost mt-2" onClick={addLine}><Plus size={15} /> Add item</button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-500/10 to-violet-500/10 px-4 py-3">
            <span className="text-sm text-muted">Order total</span>
            <span className="text-lg font-bold text-content">{moneyExact(total)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? "Placing…" : "Place Order"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
