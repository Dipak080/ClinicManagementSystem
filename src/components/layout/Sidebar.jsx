import { useState, useRef } from "react";
import {
  LayoutDashboard, Users, CalendarDays, BookOpen,
  FileBarChart, Settings, Stethoscope, UserCog, ReceiptText, CalendarCheck, Shield, Tag, Percent, X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ReactDOM from "react-dom";
import { useAuth, doctorName, can, hasAnyPermission } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

export const NAV_GROUPS = [
  [
    { name: "Dashboard",     path: "/dashboard",    icon: LayoutDashboard, key: "dashboard"    },
    { name: "Patients",      path: "/patients",     icon: Users,           key: "patients"     },
    { name: "Appointments",  path: "/appointments", icon: BookOpen,        key: "appointments" },
    { name: "Consultations", path: "/consultations", icon: CalendarDays,   key: "appointments" },
    { name: "Follow-ups",   path: "/followups",    icon: CalendarCheck,   key: "followups"    },
  ],
  [
    { name: "Reports",      path: "/reports",      icon: FileBarChart, key: "reports"      },
    { name: "Billing",      path: "/billing",      icon: ReceiptText,  key: "billing"      },
    { name: "Particulars",  path: "/particulars",  icon: Tag,          key: "particulars"  },
    { name: "GST Rates",    path: "/tax",          icon: Percent,      key: "tax"          },
  ],
  [
    { name: "Staff",       path: "/staff",    icon: UserCog, key: "staff"    },
    { name: "Permissions", path: "/roles",    icon: Shield,  key: "roles"    },
    { name: "Settings",    path: "/settings", icon: Settings,key: "settings" },
  ],
];

// ── Portal tooltip (used in narrow variants) ──────────────────────────────────
function Tooltip({ label, anchorRef, visible }) {
  if (!visible || !anchorRef.current) return null;
  const rect = anchorRef.current.getBoundingClientRect();
  const top  = rect.top + rect.height / 2;
  return ReactDOM.createPortal(
    <div style={{ position:"fixed", left:76, top, transform:"translateY(-50%)", zIndex:99999 }}
      className="pointer-events-none flex items-center gap-1.5">
      <div className="w-2 h-2 bg-[#151f35] border-l border-b border-white/10 rotate-45 -mr-1.5 shrink-0" />
      <div className="px-3 py-1.5 bg-[#151f35] border border-white/10 text-white text-xs font-medium rounded-lg shadow-xl whitespace-nowrap">
        {label}
      </div>
    </div>,
    document.body
  );
}

// ── Icon nav item (used in icon / slim variants) ───────────────────────────────
function IconNavItem({ item, active, size = 18 }) {
  const [hovered, setHovered] = useState(false);
  const ref  = useRef(null);
  const Icon = item.icon;
  return (
    <div ref={ref} className="relative w-full flex items-center justify-center py-[3px]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-blue-500 rounded-r-full" />}
      <Link to={item.path}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-150
          ${active ? "bg-blue-600 shadow-lg shadow-blue-900/50 text-white" : "text-slate-500 hover:bg-white/8 hover:text-slate-200"}`}>
        <Icon size={size} />
      </Link>
      <Tooltip label={item.name} anchorRef={ref} visible={hovered} />
    </div>
  );
}

// ── Full nav item (used in full-dark / light variants) ────────────────────────
function FullNavItem({ item, active, theme = "dark" }) {
  const Icon = item.icon;
  const darkActive  = "bg-blue-600 text-white shadow-sm shadow-blue-900/30";
  const darkIdle    = "text-slate-400 hover:bg-white/8 hover:text-slate-200";
  const lightActive = "bg-blue-50 text-blue-600 font-semibold";
  const lightIdle   = "text-slate-600 hover:bg-slate-100 hover:text-slate-800";

  return (
    <Link to={item.path}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-0.5 text-sm font-medium transition-all
        ${active ? (theme === "dark" ? darkActive : lightActive) : (theme === "dark" ? darkIdle : lightIdle)}`}>
      <Icon size={16} />
      <span>{item.name}</span>
    </Link>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────
function useNavHelpers() {
  const location = useLocation();
  const { user } = useAuth();
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");
  const canSee = (key) => {
    return hasAnyPermission(user, key);
  };
  return { user, isActive, canSee };
}

// ── Variant: Icon (default, 68px dark) ────────────────────────────────────────
function IconSidebar() {
  const { user, isActive, canSee } = useNavHelpers();
  const [avatarHovered, setAvatarHovered] = useState(false);
  const avatarRef = useRef(null);

  return (
    <aside className="w-[68px] h-screen bg-[#0B1120] fixed left-0 top-0 hidden md:flex flex-col items-center z-50 border-r border-white/5">
      <div className="h-[70px] w-full flex items-center justify-center border-b border-white/5 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/50">
          <Stethoscope size={18} className="text-white" />
        </div>
      </div>
      <nav className="flex-1 w-full flex flex-col items-center pt-4 pb-2 overflow-y-auto">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.filter(item => canSee(item.key));
          if (!visible.length) return null;
          return (
            <div key={gi} className="w-full flex flex-col items-center gap-0.5">
              {gi !== 0 && <div className="w-8 h-px bg-white/8 my-3" />}
              {visible.map(item => <IconNavItem key={item.path} item={item} active={isActive(item.path)} />)}
            </div>
          );
        })}
      </nav>
      <UserAvatar user={user} sidebarLeft={68} theme="dark" />
    </aside>
  );
}

// ── Variant: Slim (48px dark) ─────────────────────────────────────────────────
function SlimSidebar() {
  const { user, isActive, canSee } = useNavHelpers();
  const [avatarHovered, setAvatarHovered] = useState(false);
  const avatarRef = useRef(null);

  return (
    <aside className="w-[48px] h-screen bg-[#0B1120] fixed left-0 top-0 hidden md:flex flex-col items-center z-50 border-r border-white/5">
      <div className="h-[70px] w-full flex items-center justify-center border-b border-white/5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
          <Stethoscope size={14} className="text-white" />
        </div>
      </div>
      <nav className="flex-1 w-full flex flex-col items-center pt-3 pb-2 overflow-y-auto gap-0.5">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.filter(item => canSee(item.key));
          if (!visible.length) return null;
          return (
            <div key={gi} className="w-full flex flex-col items-center gap-0.5">
              {gi !== 0 && <div className="w-6 h-px bg-white/8 my-2" />}
              {visible.map(item => (
                <SlimNavItem key={item.path} item={item} active={isActive(item.path)} />
              ))}
            </div>
          );
        })}
      </nav>
      <div className="shrink-0 pb-3 w-full flex flex-col items-center gap-2">
        <div className="w-6 h-px bg-white/8" />
        {user?.avatar
          ? <img src={user.avatar} alt="user" className="w-7 h-7 rounded-lg object-cover ring-1 ring-white/10" />
          : <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-[10px] font-bold">
              {(doctorName(user)[0] || "D").toUpperCase()}
            </div>
        }
      </div>
    </aside>
  );
}

function SlimNavItem({ item, active }) {
  const [hovered, setHovered] = useState(false);
  const ref = useRef(null);
  const Icon = item.icon;
  return (
    <div ref={ref} className="relative w-full flex items-center justify-center py-[2px]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-5 bg-blue-500 rounded-r-full" />}
      <Link to={item.path}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all
          ${active ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-white/8 hover:text-slate-300"}`}>
        <Icon size={15} />
      </Link>
      <Tooltip label={item.name} anchorRef={ref} visible={hovered} />
    </div>
  );
}

// ── Variant: Full Dark (220px dark, icons + labels) ───────────────────────────
function FullDarkSidebar() {
  const { user, isActive, canSee } = useNavHelpers();
  return (
    <aside className="w-[220px] h-screen bg-[#0B1120] fixed left-0 top-0 hidden md:flex flex-col z-50 border-r border-white/5">
      <div className="h-[70px] flex items-center px-5 gap-3 border-b border-white/5 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/50 shrink-0">
          <Stethoscope size={16} className="text-white" />
        </div>
        <span className="text-white font-bold text-sm tracking-tight">DocPanel</span>
      </div>
      <nav className="flex-1 px-3 pt-4 pb-2 overflow-y-auto">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.filter(item => canSee(item.key));
          if (!visible.length) return null;
          return (
            <div key={gi}>
              {gi !== 0 && <div className="h-px bg-white/8 mx-1 my-3" />}
              {visible.map(item => <FullNavItem key={item.path} item={item} active={isActive(item.path)} theme="dark" />)}
            </div>
          );
        })}
      </nav>
      <UserAvatarFull user={user} theme="dark" />
    </aside>
  );
}

// ── Variant: Light Sidebar (220px white, icons + labels) ─────────────────────
function LightSidebar() {
  const { user, isActive, canSee } = useNavHelpers();
  return (
    <aside className="w-[220px] h-screen bg-white fixed left-0 top-0 hidden md:flex flex-col z-50 border-r border-slate-200">
      <div className="h-[70px] flex items-center px-5 gap-3 border-b border-slate-100 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md shrink-0">
          <Stethoscope size={16} className="text-white" />
        </div>
        <span className="text-slate-800 font-bold text-sm tracking-tight">DocPanel</span>
      </div>
      <nav className="flex-1 px-3 pt-4 pb-2 overflow-y-auto">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.filter(item => canSee(item.key));
          if (!visible.length) return null;
          return (
            <div key={gi}>
              {gi !== 0 && <div className="h-px bg-slate-100 mx-1 my-3" />}
              {visible.map(item => <FullNavItem key={item.path} item={item} active={isActive(item.path)} theme="light" />)}
            </div>
          );
        })}
      </nav>
      <UserAvatarFull user={user} theme="light" />
    </aside>
  );
}

// ── Shared user avatar (bottom of wide sidebar) ───────────────────────────────
function UserAvatarFull({ user, theme }) {
  const border  = theme === "dark" ? "border-t border-white/5"   : "border-t border-slate-100";
  const nameClr = theme === "dark" ? "text-white"                : "text-slate-800";
  const roleClr = theme === "dark" ? "text-slate-400"            : "text-slate-500";

  return (
    <div className={`shrink-0 px-4 py-4 ${border} flex items-center gap-3`}>
      {user?.avatar
        ? <img src={user.avatar} alt="user" className="w-8 h-8 rounded-xl object-cover ring-2 ring-white/10 shrink-0" />
        : <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {(doctorName(user)[0] || "D").toUpperCase()}
          </div>
      }
      <div className="min-w-0">
        <p className={`text-xs font-semibold truncate ${nameClr}`}>{doctorName(user)}</p>
        <p className={`text-[10px] truncate ${roleClr}`}>{user?.specialization || user?.role || "Doctor"}</p>
      </div>
    </div>
  );
}

// ── Shared user avatar (bottom of narrow sidebar) ─────────────────────────────
function UserAvatar({ user, sidebarLeft, theme }) {
  const [hovered, setHovered] = useState(false);
  const ref = useRef(null);

  return (
    <div className="shrink-0 pb-4 w-full flex flex-col items-center gap-3">
      <div className="w-8 h-px bg-white/8" />
      <div ref={ref} className="relative cursor-pointer"
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        {user?.avatar
          ? <img src={user.avatar} alt="user" className="w-9 h-9 rounded-xl object-cover ring-2 ring-white/10 hover:ring-blue-500/50 transition-all" />
          : <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white/10 hover:ring-blue-500/50 transition-all">
              {(doctorName(user)[0] || "D").toUpperCase()}
            </div>
        }
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full ring-2 ring-[#0B1120]" />
      </div>
      {ref.current && ReactDOM.createPortal(
        <div style={{
          position:"fixed", left: sidebarLeft + 8,
          top: ref.current.getBoundingClientRect().top + ref.current.getBoundingClientRect().height / 2,
          transform:"translateY(-50%)", zIndex:99999,
          opacity: hovered ? 1 : 0, visibility: hovered ? "visible" : "hidden",
          transition:"opacity 0.15s", pointerEvents:"none",
        }} className="flex items-center gap-1.5">
          <div className="w-2 h-2 bg-[#151f35] border-l border-b border-white/10 rotate-45 -mr-1.5 shrink-0" />
          <div className="px-3 py-2 bg-[#151f35] border border-white/10 rounded-lg shadow-xl whitespace-nowrap">
            <p className="text-white text-xs font-semibold">{doctorName(user)}</p>
            <p className="text-slate-400 text-[10px] mt-0.5">{user?.specialization || user?.role || "Doctor"}</p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// ── Mobile slide-in drawer (visible only on < md) ────────────────────────────
function MobileDrawer({ open, onClose }) {
  const { user, isActive, canSee } = useNavHelpers();

  return ReactDOM.createPortal(
    <div className={`fixed inset-y-0 left-0 w-[260px] bg-[#0B1120] z-50 flex flex-col transform transition-transform duration-300 ease-in-out md:hidden
      ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="h-[70px] flex items-center px-4 gap-3 border-b border-white/5 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/50 shrink-0">
          <Stethoscope size={16} className="text-white" />
        </div>
        <span className="text-white font-bold text-sm tracking-tight flex-1">DocPanel</span>
        <button onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-white/10 transition-colors">
          <X size={16} />
        </button>
      </div>
      <nav className="flex-1 px-3 pt-4 pb-2 overflow-y-auto">
        {NAV_GROUPS.map((group, gi) => {
          const visible = group.filter(item => canSee(item.key));
          if (!visible.length) return null;
          return (
            <div key={gi}>
              {gi !== 0 && <div className="h-px bg-white/8 mx-1 my-3" />}
              {visible.map(item => (
                <div key={item.path} onClick={onClose}>
                  <FullNavItem item={item} active={isActive(item.path)} theme="dark" />
                </div>
              ))}
            </div>
          );
        })}
      </nav>
      <UserAvatarFull user={user} theme="dark" />
    </div>,
    document.body
  );
}

// ── Main export — picks variant from context ──────────────────────────────────
export default function Sidebar({ mobileOpen = false, onMobileClose = () => {} }) {
  const { dashLayout } = useTheme();

  return (
    <>
      {dashLayout !== "topnav" && (
        <MobileDrawer open={mobileOpen} onClose={onMobileClose} />
      )}
      {dashLayout === "topnav"  ? null        :
       dashLayout === "slim"    ? <SlimSidebar />      :
       dashLayout === "full"    ? <FullDarkSidebar />  :
       dashLayout === "light"   ? <LightSidebar />     :
       <IconSidebar />}
    </>
  );
}
