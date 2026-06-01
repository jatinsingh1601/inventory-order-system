import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Package } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../components/Modal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { moneyExact } from "../components/ui.jsx";
import { ProductsAPI } from "../api/client.js";

const blank = { sku: "", name: "", category: "", description: "", price: "", stock: "" };

export default function Products() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = (q = "") => {
    setLoading(true);
    ProductsAPI.list(q).then(setItems).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setTimeout(() => load(search), 300); return () => clearTimeout(t); }, [search]);

  const openCreate = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ sku: p.sku, name: p.name, category: p.category || "", description: p.description || "", price: p.price, stock: p.stock });
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), stock: parseInt(form.stock, 10) };
      if (editing) {
        const { sku, ...rest } = payload;
        await ProductsAPI.update(editing.id, rest);
        toast.success("Product updated");
      } else {
        await ProductsAPI.create(payload);
        toast.success("Product created");
      }
      setOpen(false); load(search);
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const remove = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try { await ProductsAPI.remove(p.id); toast.success("Product deleted"); load(search); }
    catch (err) { toast.error(err.message); }
  };

  const stockBadge = (n) =>
    n <= 5 ? "bg-rose-500/15 text-rose-500" : n <= 10 ? "bg-amber-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500";

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-content">Products</h1>
          <p className="text-sm text-muted">{items.length} item{items.length !== 1 && "s"} in catalog</p>
        </div>
        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search name or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn-primary whitespace-nowrap" onClick={openCreate}><Plus size={16} /> New</button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-surface2">
              <tr><th className="th">SKU</th><th className="th">Name</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((p) => (
                <tr key={p.id} className="transition hover:bg-surface2/60">
                  <td className="td font-mono text-xs text-brand-400">{p.sku}</td>
                  <td className="td font-medium text-content">{p.name}</td>
                  <td className="td text-muted">{p.category || "—"}</td>
                  <td className="td">{moneyExact(p.price)}</td>
                  <td className="td"><span className={`badge ${stockBadge(p.stock)}`}>{p.stock}</span></td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(p)} className="rounded-lg p-2 text-muted transition hover:bg-surface2 hover:text-content"><Pencil size={15} /></button>
                      <button onClick={() => remove(p)} className="rounded-lg p-2 text-muted transition hover:bg-rose-500/15 hover:text-rose-500"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && items.length === 0 && <EmptyState icon={Package} title="No products yet" hint="Create your first product to get started." />}
        {loading && <p className="p-6 text-center text-sm text-muted">Loading…</p>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Product" : "New Product"}
        subtitle={editing ? "SKU is locked once created." : "SKU must be unique."}>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">SKU</label>
              <input className="input disabled:opacity-60" required disabled={!!editing} value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU-XXX-001" />
            </div>
            <div>
              <label className="label">Category</label>
              <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Electronics" />
            </div>
          </div>
          <div>
            <label className="label">Name</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product name" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Price (USD)</label>
              <input className="input" type="number" step="0.01" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Stock</label>
              <input className="input" type="number" min="0" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
