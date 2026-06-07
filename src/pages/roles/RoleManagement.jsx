import { useState, useEffect } from "react";
import {
  Shield, Save, LayoutDashboard, CalendarDays,
  Users, FileBarChart, UserCog, Settings, ReceiptText, CalendarCheck, Percent, Tag,
  Check, Loader2, X, Search, Eye, Plus, Pencil, Trash2,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import SharedAvatar from "../../components/ui/Avatar";
import { useToast } from "../../context/ToastContext";
import { useCan, useAuth } from "../../context/AuthContext";

const FEATURES = [
  { key: "dashboard",    label: "Dashboard",    icon: LayoutDashboard, actions: ["view"] },
  { key: "appointments", label: "Consultations", icon: CalendarDays,    actions: ["view", "add", "edit", "delete"] },
  { key: "patients",     label: "Patients",     icon: Users,           actions: ["view", "add", "edit", "delete"] },
  { key: "reports",      label: "Reports",      icon: FileBarChart,    actions: ["view"] },
  { key: "billing",      label: "Billing",      icon: ReceiptText,     actions: ["view", "add", "edit", "delete"] },
  { key: "followups",    label: "Follow-ups",   icon: CalendarCheck,   actions: ["view", "add", "edit", "delete"] },
  { key: "particulars",  label: "Particulars",  icon: Tag,             actions: ["view", "add", "edit", "delete"] },
  { key: "tax",          label: "GST Rates",    icon: Percent,         actions: ["view", "add", "edit", "delete"] },
  { key: "staff",        label: "Staff",        icon: UserCog,         actions: ["view", "add", "edit", "delete"] },
  { key: "roles",        label: "Permissions",  icon: Shield,          actions: ["view", "edit"] },
  { key: "settings",     label: "Settings",     icon: Settings,        actions: ["view", "edit"] },
];

const ACTION_META = {
  view:   { label: "View",   icon: Eye,    color: "text-blue-600",   bg: "bg-blue-50",   border: "border-blue-200",   check: "bg-blue-600"   },
  add:    { label: "Add",    icon: Plus,   color: "text-green-600",  bg: "bg-green-50",  border: "border-green-200",  check: "bg-green-600"  },
  edit:   { label: "Edit",   icon: Pencil, color: "text-amber-600",  bg: "bg-amber-50",  border: "border-amber-200",  check: "bg-amber-500"  },
  delete: { label: "Delete", icon: Trash2, color: "text-red-600",    bg: "bg-red-50",    border: "border-red-200",    check: "bg-red-600"    },
};

// Normalize any legacy boolean format or missing keys to new {action: bool} format
function normalizePermissions(raw) {
  const out = {};
  FEATURES.forEach(f => {
    const val = raw?.[f.key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      // already new format — fill in missing actions as false
      out[f.key] = {};
      f.actions.forEach(a => { out[f.key][a] = !!val[a]; });
    } else {
      // old boolean or missing — all actions get that value
      const bool = !!val;
      out[f.key] = {};
      f.actions.forEach(a => { out[f.key][a] = bool; });
    }
  });
  return out;
}

function countEnabled(perms) {
  let n = 0;
  Object.values(perms || {}).forEach(v => {
    if (typeof v === "boolean") { if (v) n++; }
    else if (v && typeof v === "object") n += Object.values(v).filter(Boolean).length;
  });
  return n;
}

function ActionCheckbox({ checked, onChange, action, disabled }) {
  const m = ACTION_META[action];
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all select-none
        ${checked
          ? `${m.bg} ${m.border} ${m.color}`
          : "bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300"
        } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
    >
      <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-all
        ${checked ? `${m.check} border-transparent` : "border-slate-300 bg-white"}`}>
        {checked && <Check size={9} className="text-white" strokeWidth={3}/>}
      </div>
      {m.label}
    </button>
  );
}

const Avatar = ({ name = "" }) => <SharedAvatar name={name} className="w-9 h-9 rounded-xl text-xs" />;

export default function RoleManagement() {
  const toast = useToast();
  const { user, updateUser } = useAuth();
  const canEdit = useCan("roles", "edit");
  const [staff,       setStaff]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState(null);
  const [permissions, setPermissions] = useState({});
  const [saving,      setSaving]      = useState(false);
  const [saveOk,      setSaveOk]      = useState(false);
  const [q,           setQ]           = useState("");

  useEffect(() => {
    api.getStaff()
      .then(res => {
        if (res.status) {
          setStaff(res.data || []);
          if (res.data?.length) {
            setSelected(res.data[0]);
            setPermissions(normalizePermissions(res.data[0].permissions));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const selectMember = (member) => {
    setSelected(member);
    setPermissions(normalizePermissions(member.permissions));
    setSaveOk(false);
  };

  const toggleAction = (featureKey, action) => {
    setPermissions(p => ({
      ...p,
      [featureKey]: { ...p[featureKey], [action]: !p[featureKey]?.[action] },
    }));
    setSaveOk(false);
  };

  const toggleFeatureAll = (featureKey, value) => {
    const f = FEATURES.find(x => x.key === featureKey);
    if (!f) return;
    setPermissions(p => ({
      ...p,
      [featureKey]: Object.fromEntries(f.actions.map(a => [a, value])),
    }));
    setSaveOk(false);
  };

  const grantAll = () => {
    const a = {};
    FEATURES.forEach(f => { a[f.key] = Object.fromEntries(f.actions.map(act => [act, true])); });
    setPermissions(a);
    setSaveOk(false);
  };

  const revokeAll = () => {
    const a = {};
    FEATURES.forEach(f => { a[f.key] = Object.fromEntries(f.actions.map(act => [act, false])); });
    setPermissions(a);
    setSaveOk(false);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api.updateStaff(selected.id, { permissions });
      setStaff(prev => prev.map(m => m.id === selected.id ? { ...m, permissions } : m));
      setSelected(prev => ({ ...prev, permissions }));
      setSaveOk(true);
      setTimeout(() => setSaveOk(false), 3000);
      if (res.status) {
        toast.show(`Permissions saved for ${selected.name}.`, "success");
        if (selected.id === user.id) {
          updateUser({ permissions });
        }
      } else {
        toast.show(res.message || "Failed to save permissions.", "error");
      }
    } catch {
      toast.show("Network error.", "error");
    } finally { setSaving(false); }
  };

  const totalActions = FEATURES.reduce((s, f) => s + f.actions.length, 0);
  const enabledCount = Object.values(permissions).reduce((s, v) =>
    s + (typeof v === "object" ? Object.values(v).filter(Boolean).length : (v ? 1 : 0)), 0);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64 gap-2 text-slate-400">
          <Loader2 size={20} className="animate-spin"/> Loading staff…
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3 animate-fade-in">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">User Permissions</h1>
          <p className="text-xs text-slate-400 mt-0.5">Set granular permissions per staff member</p>
        </div>
        {/* Action legend */}
        <div className="flex items-center gap-2 flex-wrap">
          {Object.entries(ACTION_META).map(([key, m]) => (
            <span key={key} className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border ${m.bg} ${m.border} ${m.color} font-medium`}>
              <m.icon size={10}/> {m.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5 animate-fade-in" style={{ animationDelay: "0.05s" }}>

        {/* Left — Staff list */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Staff Members</p>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name…"
                className="w-full h-8 pl-8 pr-3 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-50 text-slate-700 placeholder:text-slate-400 bg-white"/>
              {q && (
                <button onClick={() => setQ("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={12}/>
                </button>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-50">
            {staff.filter(m => m.name.toLowerCase().includes(q.toLowerCase())).map(member => {
              const isActive = selected?.id === member.id;
              const n = countEnabled(member.permissions);
              return (
                <div key={member.id}
                  className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-all group ${isActive ? "bg-blue-50 border-l-2 border-blue-600" : "hover:bg-slate-50 border-l-2 border-transparent"}`}
                  onClick={() => selectMember(member)}>
                  <Avatar name={member.name}/>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${isActive ? "text-blue-700" : "text-slate-700"}`}>{member.name}</p>
                    <p className="text-[10px] text-slate-400">{n} action{n !== 1 ? "s" : ""} allowed · {member.status || "Active"}</p>
                  </div>
                  {isActive && <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0"/>}
                </div>
              );
            })}
            {staff.length === 0 && (
              <div className="px-4 py-10 text-center text-slate-400 text-sm">No staff members yet.</div>
            )}
            {staff.length > 0 && q && !staff.some(m => m.name.toLowerCase().includes(q.toLowerCase())) && (
              <div className="px-4 py-8 text-center text-slate-400 text-sm">No staff match "{q}"</div>
            )}
          </div>
        </div>

        {/* Right — Permissions editor */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <Shield size={32} className="mb-2 opacity-30"/>
              <p className="text-sm">Select a staff member to manage permissions</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={selected.name}/>
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">{selected.name}</h2>
                    <p className="text-xs text-slate-500">{enabledCount} of {totalActions} actions enabled</p>
                  </div>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button onClick={grantAll}
                      className="h-7 px-2.5 text-[11px] border border-slate-200 bg-white rounded-lg text-slate-600 hover:bg-slate-50 transition-colors">
                      Grant All
                    </button>
                    <button onClick={revokeAll}
                      className="h-7 px-2.5 text-[11px] border border-slate-200 bg-white rounded-lg text-slate-600 hover:bg-slate-50 transition-colors">
                      Revoke All
                    </button>
                  </div>
                )}
              </div>

              {/* Permission rows */}
              <div className="divide-y divide-slate-50">
                {FEATURES.map(f => {
                  const Icon = f.icon;
                  const fp   = permissions[f.key] || {};
                  const allOn  = f.actions.every(a => fp[a]);
                  const noneOn = f.actions.every(a => !fp[a]);
                  return (
                    <div key={f.key} className={`px-5 py-3.5 transition-colors ${!noneOn ? "bg-white" : "bg-slate-50/40"}`}>
                      <div className="flex items-start gap-3">
                        {/* Feature icon + name */}
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${!noneOn ? "bg-blue-50" : "bg-slate-100"}`}>
                          <Icon size={16} className={!noneOn ? "text-blue-600" : "text-slate-400"}/>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <p className={`text-sm font-semibold ${!noneOn ? "text-slate-800" : "text-slate-400"}`}>{f.label}</p>
                            {/* All on/off toggle for this feature */}
                            {f.actions.length > 1 && canEdit && (
                              <button
                                type="button"
                                onClick={() => toggleFeatureAll(f.key, !allOn)}
                                className="text-[10px] px-1.5 py-0.5 rounded border border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-colors">
                                {allOn ? "None" : "All"}
                              </button>
                            )}
                          </div>
                          {/* Action checkboxes */}
                          <div className="flex flex-wrap gap-1.5">
                            {f.actions.map(action => (
                              <ActionCheckbox
                                key={action}
                                action={action}
                                checked={!!fp[action]}
                                onChange={() => toggleAction(f.key, action)}
                                disabled={!canEdit}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  Changes apply only to <strong>{selected.name}</strong>.
                </p>
                {canEdit && (
                  <button onClick={handleSave} disabled={saving}
                    className={`h-9 px-5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
                      saveOk ? "bg-green-500 text-white" : "bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                    }`}>
                    {saving  ? <><Loader2 size={13} className="animate-spin"/> Saving…</>
                    : saveOk ? <><Check size={13}/> Saved!</>
                    :          <><Save size={13}/> Save Permissions</>}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
