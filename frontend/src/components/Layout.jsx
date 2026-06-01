import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Package, Users, ShoppingCart, Boxes, Github, Sun, Moon,
} from "lucide-react";
import { useTheme } from "../theme.jsx";
import Background from "./Background.jsx";
import SidebarNav from "./SidebarNav.jsx";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/products", label: "Products", icon: Package },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/orders", label: "Orders", icon: ShoppingCart },
];

function ThemeToggle({ className = "" }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={`relative grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface2 text-content transition hover:bg-line/40 ${className}`}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

export default function Layout({ children }) {
  const loc = useLocation();
  const current = nav.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));

  return (
    <div className="flex min-h-screen">
      <Background />
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface/60 p-5 backdrop-blur-xl md:flex">
        <div className="mb-8 flex items-center gap-3">
          <div className="group grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-glow transition-transform duration-500 hover:rotate-[18deg]">
            <Boxes size={22} className="text-white" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-content">StockFlow</p>
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live · Inventory & Orders
            </p>
          </div>
        </div>

        <SidebarNav items={nav} />

        <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-surface2 px-3 py-2">
          <span className="text-xs text-muted">Theme</span>
          <ThemeToggle />
        </div>
        <a href="https://github.com" target="_blank" rel="noreferrer"
          className="mt-3 flex items-center gap-2 px-1 text-xs text-muted hover:text-content">
          <Github size={14} /> View source
        </a>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface/70 px-4 py-3 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <Boxes size={20} className="text-brand-500" />
            <span className="font-bold text-content">StockFlow</span>
          </div>
          <h1 className="hidden text-lg font-bold text-content md:block">{current?.label}</h1>

          <div className="ml-auto flex items-center gap-1.5">
            <nav className="flex gap-1 md:hidden">
              {nav.map(({ to, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end}
                  className={({ isActive }) =>
                    `rounded-lg p-2 ${isActive ? "bg-brand-500/20 text-brand-400" : "text-muted"}`}>
                  <Icon size={18} />
                </NavLink>
              ))}
            </nav>
            <ThemeToggle className="md:hidden" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          <div key={loc.pathname} className="animate-rise">{children}</div>
        </main>
      </div>
    </div>
  );
}
