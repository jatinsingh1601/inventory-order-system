import { useEffect, useState } from "react";
import { Plus, Search, Trash2, Users, Mail, Phone, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../components/Modal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { CustomersAPI } from "../api/client.js";

const blank = { name: "", email: "", phone: "", address: "" };
const AVATAR = [
  "from-brand-500 to-violet-500", "from-sky-500 to-cyan-500", "from-emerald-500 to-teal-500",
  "from-fuchsia-500 to-pink-500", "from-amber-500 to-orange-500",
];

export default function Customers() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = (q = "") => {
    setLoading(true);
    CustomersAPI.list(q).then(setItems).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setTimeout(() => load(search), 300); return () => clearTimeout(t); }, [search]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await CustomersAPI.create(form);
      toast.success("Customer added");
      setOpen(false); setForm(blank); load(search);
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const remove = async (c) => {
    if (!confirm(`Delete "${c.name}"?`)) return;
    try { await CustomersAPI.remove(c.id); toast.success("Customer deleted"); load(search); }
    catch (err) { toast.error(err.message); }
  };

  const initials = (n) => n.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-content">Customers</h1>
          <p className="text-sm text-muted">{items.length} customer{items.length !== 1 && "s"}</p>
        </div>
        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn-primary whitespace-nowrap" onClick={() => { setForm(blank); setOpen(true); }}><Plus size={16} /> New</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c, i) => (
          <div key={c.id} className="card card-hover group p-5">
            <div className="flex items-start justify-between">
              <div className={`grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br ${AVATAR[i % AVATAR.length]} font-bold text-white shadow-glow`}>
                {initials(c.name)}
              </div>
              <button onClick={() => remove(c)} className="rounded-lg p-2 text-muted opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-500">
                <Trash2 size={15} />
              </button>
            </div>
            <p className="mt-3 font-semibold text-content">{c.name}</p>
            <div className="mt-2 space-y-1.5 text-sm text-muted">
              <p className="flex items-center gap-2"><Mail size={14} className="shrink-0" /> <span className="truncate">{c.email}</span></p>
              {c.phone && <p className="flex items-center gap-2"><Phone size={14} className="shrink-0" /> {c.phone}</p>}
              {c.address && <p className="flex items-center gap-2"><MapPin size={14} className="shrink-0" /> <span className="truncate">{c.address}</span></p>}
            </div>
          </div>
        ))}
      </div>

      {!loading && items.length === 0 && <div className="card"><EmptyState icon={Users} title="No customers yet" hint="Add a customer to start placing orders." /></div>}

      <Modal open={open} onClose={() => setOpen(false)} title="New Customer" subtitle="Email must be unique.">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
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
