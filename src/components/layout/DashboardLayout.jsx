import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar, { NAV_GROUPS } from "./Sidebar";
import { useTheme } from "../../context/ThemeContext";
import { useAuth, can, hasAnyPermission } from "../../context/AuthContext";

// Content margin per sidebar variant — zero on mobile, sidebar width on md+
const SIDEBAR_WIDTH = {
  icon:   "md:ml-[68px]",
  slim:   "md:ml-[48px]",
  full:   "md:ml-[220px]",
  light:  "md:ml-[220px]",
  topnav: "",
};

// ── Horizontal nav strip for Top Navigation layout ────────────────────────────
function TopNavStrip() {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");
  const canSee = (key) => {
    return hasAnyPermission(user, key);
  };

  const items = NAV_GROUPS.flat().filter(item => canSee(item.key));

  return (
    <div className="bg-white border-b border-slate-100 px-4 sm:px-6 flex items-center gap-1 h-11 sticky top-[70px] z-30 overflow-x-auto scrollbar-none">
      {items.map(item => {
        const Icon = item.icon;
        const active = isActive(item.path);
        return (
          <Link key={item.path} to={item.path}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
              ${active
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}>
            <Icon size={13} />
            {item.name}
          </Link>
        );
      })}
    </div>
  );
}

export default function DashboardLayout({ children }) {
  const { dashLayout } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const contentMargin = SIDEBAR_WIDTH[dashLayout] || SIDEBAR_WIDTH.icon;

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      <div className={`flex-1 min-w-0 ${contentMargin}`}>
        <Navbar onMenuToggle={() => setMobileOpen(p => !p)} />
        {dashLayout === "topnav" && <TopNavStrip />}
        <div className="p-3 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
