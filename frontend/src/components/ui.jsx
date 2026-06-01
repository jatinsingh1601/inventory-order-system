// Small shared UI helpers used across pages.
import { TrendingUp, TrendingDown } from "lucide-react";

export const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
    .format(n || 0);

export const moneyExact = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

export const STATUS_STYLES = {
  pending: "bg-amber-500/15 text-amber-500 ring-1 ring-amber-500/25",
  completed: "bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/25",
  cancelled: "bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/25",
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge capitalize ${STATUS_STYLES[status] || "bg-surface2 text-muted"}`}>
      {status}
    </span>
  );
}

export function Delta({ value }) {
  const up = value >= 0;
  return (
    <span className={`chip ${up ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {Math.abs(value)}%
    </span>
  );
}

export function timeAgo(iso) {
  const d = new Date(iso);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}
