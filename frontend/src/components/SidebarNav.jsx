import { useRef, useState } from "react";
import { NavLink } from "react-router-dom";

// macOS-dock style magnification.
// The icon nearest the cursor scales up the most; neighbours scale down with a
// gaussian falloff. Inactive icons have NO background tile (so nothing looks
// like a stray white box) — only the glyph grows, with a soft colored glow at
// peak size and a springy ease-out when the cursor leaves.
const AMP = 0.7;   // peak extra scale -> 1.7x right under the cursor
const SIGMA = 40;  // px spread of the magnification lens

export default function SidebarNav({ items }) {
  const [pointerY, setPointerY] = useState(null);
  const refs = useRef([]);

  const scaleFor = (i) => {
    const el = refs.current[i];
    if (!el || pointerY == null) return 1;
    const r = el.getBoundingClientRect();
    const center = r.top + r.height / 2;
    const d = pointerY - center;
    return 1 + AMP * Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
  };

  return (
    <nav
      onMouseMove={(e) => setPointerY(e.clientY)}
      onMouseLeave={() => setPointerY(null)}
      className="flex flex-1 flex-col gap-1.5"
    >
      {items.map(({ to, label, icon: Icon, end }, i) => {
        const scale = scaleFor(i);
        const magnified = scale > 1.15;
        return (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `group relative flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "text-content" : "text-muted hover:text-content"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {/* active highlight pill (sits behind everything) */}
                {isActive && (
                  <span className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-brand-500/15 to-violet-500/10 ring-1 ring-inset ring-brand-500/25" />
                )}
                <span
                  ref={(el) => (refs.current[i] = el)}
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "center center",
                    transition:
                      pointerY == null
                        ? "transform .32s cubic-bezier(.34,1.56,.64,1)" // springy settle
                        : "transform .05s linear",
                    filter: magnified ? "drop-shadow(0 6px 14px rgba(99,102,241,.45))" : "none",
                  }}
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                    isActive ? "text-brand-500" : "text-muted group-hover:text-content"
                  }`}
                >
                  <Icon size={18} strokeWidth={2.1} />
                </span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
