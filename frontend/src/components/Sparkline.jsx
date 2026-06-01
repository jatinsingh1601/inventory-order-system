import { Area, AreaChart, ResponsiveContainer } from "recharts";

// Tiny inline trend line for KPI cards. `data` = array of numbers.
export default function Sparkline({ data, color = "#6366f1", id }) {
  const points = (data || []).map((v, i) => ({ i, v }));
  if (points.length < 2) return null;
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={points} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
        <defs>
          <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2}
          fill={`url(#spark-${id})`} isAnimationActive animationDuration={900} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
