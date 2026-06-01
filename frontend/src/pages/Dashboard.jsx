import { useEffect, useState } from "react";
import {
  Package, Users, ShoppingCart, DollarSign, Warehouse, AlertTriangle,
  ShoppingBag, UserPlus, PackagePlus, Crown, Activity,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import toast from "react-hot-toast";
import { DashboardAPI } from "../api/client.js";
import { useTheme } from "../theme.jsx";
import { money, moneyExact, Delta, StatusBadge, timeAgo } from "../components/ui.jsx";
import { useCountUp } from "../hooks/useCountUp.js";
import Sparkline from "../components/Sparkline.jsx";

const ACT_ICON = { order: ShoppingBag, product: PackagePlus, customer: UserPlus };

function KpiCard({ icon: Icon, label, target, format, delta, gradient, spark, sparkColor, index = 0 }) {
  const n = useCountUp(target);
  return (
    <div className="card card-hover group animate-rise p-5 sm:p-6" style={{ animationDelay: `${index * 80}ms` }}>
      <div className="flex items-center justify-between">
        <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-glow transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
          <Icon size={18} />
        </span>
        {delta !== undefined && <Delta value={delta} />}
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-content">{format(n)}</p>
      <p className="mt-0.5 text-sm text-muted">{label}</p>
      <div className="-mx-1 mt-2 h-9">
        {spark ? <Sparkline data={spark} color={sparkColor} id={label} />
               : <div className="mt-auto h-px w-full bg-line/60" />}
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, tint, value, label, className = "" }) {
  return (
    <div className={`card card-hover group flex items-center gap-3 p-4 ${className}`}>
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tint} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
        <Icon size={18} />
      </span>
      <div>
        <p className="text-lg font-bold text-content">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}

function Panel({ title, icon: Icon, action, children, className = "", bodyClass = "" }) {
  return (
    <div className={`card flex flex-col p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-content">
          {Icon && <Icon size={16} className="text-brand-400" />} {title}
        </h3>
        {action}
      </div>
      <div className={`flex-1 ${bodyClass}`}>{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const { theme } = useTheme();
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    DashboardAPI.get().then(setS).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  }, []);

  if (loading) return <DashSkeleton />;
  if (!s) return null;

  const axis = theme === "dark" ? "#94a3b8" : "#64748b";
  const grid = theme === "dark" ? "rgba(255,255,255,.06)" : "rgba(15,23,42,.07)";
  const tip = {
    background: theme === "dark" ? "#121627" : "#ffffff",
    border: `1px solid ${theme === "dark" ? "#272e49" : "#e2e7f0"}`,
    borderRadius: 12, color: theme === "dark" ? "#e8ebf5" : "#111827", fontSize: 12,
  };

  const revSpark = s.trend.map((t) => t.revenue);
  const ordSpark = s.trend.map((t) => t.orders);
  const sb = s.status_breakdown;
  const donut = [
    { name: "Completed", value: sb.completed, color: "#10b981" },
    { name: "Pending", value: sb.pending, color: "#f59e0b" },
    { name: "Cancelled", value: sb.cancelled, color: "#f43f5e" },
  ].filter((d) => d.value > 0);
  const totalOrders = sb.completed + sb.pending + sb.cancelled || 1;

  return (
    <div className="space-y-6 animate-fadeIn md:space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-content">Welcome back 👋</h1>
        <p className="text-sm text-muted">Here's what's happening across your inventory and orders.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <KpiCard index={0} icon={DollarSign} label="Revenue" target={s.total_revenue}
          format={(n) => money(n)} delta={s.revenue_change_pct}
          gradient="from-emerald-500 to-teal-500" spark={revSpark} sparkColor="#10b981" />
        <KpiCard index={1} icon={ShoppingCart} label="Total Orders" target={s.total_orders}
          format={(n) => Math.round(n)} delta={s.orders_change_pct}
          gradient="from-brand-500 to-violet-500" spark={ordSpark} sparkColor="#8b5cf6" />
        <KpiCard index={2} icon={Users} label="Customers" target={s.total_customers}
          format={(n) => Math.round(n)} delta={s.customers_change_pct}
          gradient="from-sky-500 to-cyan-500" />
        <KpiCard index={3} icon={Package} label="Products" target={s.total_products}
          format={(n) => Math.round(n)} delta={s.products_change_pct}
          gradient="from-fuchsia-500 to-pink-500" />
      </div>

      {/* secondary strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5">
        <MiniStat icon={Warehouse} tint="bg-amber-500/15 text-amber-500" value={money(s.inventory_value)} label="Inventory value" />
        <MiniStat icon={AlertTriangle} tint="bg-rose-500/15 text-rose-500" value={s.low_stock_count} label="Low-stock items" />
        <MiniStat icon={ShoppingBag} tint="bg-emerald-500/15 text-emerald-500" value={sb.completed} label="Completed orders" className="col-span-2 sm:col-span-1" />
      </div>

      {/* Revenue + status */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Revenue Trend · last 14 days" icon={DollarSign} className="lg:col-span-3">
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={s.trend} margin={{ left: -18, right: 6, top: 6 }}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
              <XAxis dataKey="label" stroke={axis} fontSize={11} tickLine={false} axisLine={false} interval={1} />
              <YAxis stroke={axis} fontSize={11} tickLine={false} axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`)} />
              <Tooltip contentStyle={tip} formatter={(v) => [moneyExact(v), "Revenue"]} cursor={{ stroke: "#6366f1", strokeWidth: 1 }} />
              <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2.5} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Order Status" icon={Activity} className="lg:col-span-2">
          <div className="flex h-full items-center gap-4">
            <div className="relative h-[160px] w-[160px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={donut} dataKey="value" innerRadius={52} outerRadius={74} paddingAngle={3} stroke="none">
                    {donut.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tip} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-content">{s.total_orders}</span>
                <span className="text-[11px] text-muted">orders</span>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              {[["Completed", sb.completed, "#10b981"], ["Pending", sb.pending, "#f59e0b"], ["Cancelled", sb.cancelled, "#f43f5e"]].map(([l, v, c]) => (
                <div key={l} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} /> {l}
                  </span>
                  <span className="font-semibold text-content">{v} · {Math.round((v / totalOrders) * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {/* Orders trend + top products */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Orders Trend · last 14 days" icon={ShoppingCart} className="lg:col-span-3">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={s.trend} margin={{ left: -22, right: 6, top: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
              <XAxis dataKey="label" stroke={axis} fontSize={11} tickLine={false} axisLine={false} interval={1} />
              <YAxis stroke={axis} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} domain={[0, (max) => max + 1]} />
              <Tooltip contentStyle={tip} cursor={{ fill: "rgba(99,102,241,.1)" }} formatter={(v) => [v, "Orders"]} />
              <Bar dataKey="orders" fill="#8b5cf6" radius={[5, 5, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Top Selling Products" icon={Crown} className="lg:col-span-2">
          <div className="flex h-full flex-col justify-between gap-3">
            {s.top_products.length === 0 && <p className="py-8 text-center text-sm text-muted">No sales yet.</p>}
            {s.top_products.map((p, i) => {
              const max = s.top_products[0].units_sold || 1;
              return (
                <div key={p.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-[11px] font-bold ${i === 0 ? "bg-amber-400 text-amber-950" : "bg-surface2 text-muted"}`}>{i + 1}</span>
                      <span className="truncate font-medium text-content">{p.name}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-muted">{p.units_sold} sold</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface2">
                    <div className="bar-grow h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
                      style={{ width: `${(p.units_sold / max) * 100}%`, animationDelay: `${i * 90}ms` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* Recent orders + activity */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Recent Orders" icon={ShoppingCart} className="lg:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Status</th><th className="th text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-line">
                {s.recent_orders.map((o) => (
                  <tr key={o.id}>
                    <td className="td font-mono text-xs text-brand-400">#{o.id}</td>
                    <td className="td font-medium text-content">{o.customer_name}</td>
                    <td className="td"><StatusBadge status={o.status} /></td>
                    <td className="td text-right font-semibold">{moneyExact(o.total)}</td>
                  </tr>
                ))}
                {s.recent_orders.length === 0 && <tr><td className="td text-muted" colSpan={4}>No orders yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Recent Activity" icon={Activity} className="lg:col-span-2" bodyClass="flex flex-col justify-between">
          <ol className="relative space-y-3.5 pl-1">
            {s.recent_activity.map((a, i) => {
              const Icon = ACT_ICON[a.kind] || Activity;
              return (
                <li key={i} className="-mx-2 flex gap-3 rounded-lg px-2 py-1 transition hover:bg-surface2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface2 text-brand-400"><Icon size={15} /></span>
                  <div className="min-w-0">
                    <p className="truncate text-sm text-content">{a.text}</p>
                    <p className="text-xs text-muted">{timeAgo(a.timestamp)}</p>
                  </div>
                </li>
              );
            })}
            {s.recent_activity.length === 0 && <p className="text-sm text-muted">Nothing yet.</p>}
          </ol>
        </Panel>
      </div>

      {/* Low stock */}
      <Panel title="Low Stock Alerts" icon={AlertTriangle}
        action={<span className="badge bg-rose-500/15 text-rose-500">{s.low_stock_count} items</span>}>
        {s.low_stock_items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">All products are well stocked. 🎉</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.low_stock_items.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-line bg-surface2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-content">{p.name}</p>
                  <p className="font-mono text-[11px] text-muted">{p.sku}</p>
                </div>
                <span className={`badge ${p.stock <= 5 ? "bg-rose-500/15 text-rose-500" : "bg-amber-500/15 text-amber-500"}`}>{p.stock} left</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function DashSkeleton() {
  return (
    <div className="space-y-5">
      <div className="skeleton h-8 w-56 rounded-lg" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-36 rounded-2xl" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="skeleton h-72 rounded-2xl lg:col-span-3" />
        <div className="skeleton h-72 rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}
