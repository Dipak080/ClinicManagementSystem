import { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import {
  Search, Plus, X, UserCog, Mail, Phone,
  Users, Trash2, KeyRound, Loader2, Pencil,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import { useCan } from "../../context/AuthContext";
import SharedAvatar from "../../components/ui/Avatar";
import { useToast } from "../../context/ToastContext";
import DevFillButton from "../../components/ui/DevFillButton";

const STATUS_STYLE = {
  Active:   "bg-green-50 text-green-700 border-green-200",
  Inactive: "bg-slate-100 text-slate-500 border-slate-200",
};


/* ─── Add Staff Modal ────────────────────────────────── */
function AddStaffModal({ onClose, onAdd }) {
  const [form,   setForm]   = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "", status: "Active" });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const [errors, setErrors] = useState({});
  const [showPw,   setShowPw]   = useState(false);
  const [showCPw,  setShowCPw]  = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email address";
    if (form.phone && !/^\d{7,15}$/.test(form.phone.replace(/\s+/g, ""))) errs.phone = "Invalid phone number";
    if (form.password && form.password.length < 6) errs.password = "Minimum 6 characters";
    if (form.password && form.confirmPassword !== form.password) errs.confirmPassword = "Passwords do not match";
    return errs;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true); setError(""); setErrors({});
    const payload = {
      name:        form.name,
      email:       form.email,
      phone:       form.phone,
      status:      form.status,
      role:        "Staff",
      permissions: null,
    };
    if (form.password) payload.password = form.password;
    try {
      const res = await api.addStaff(payload);
      setSaving(false);
      if (res.status) { onAdd(res.data); onClose(); }
      else setError(res.message || "Failed to add staff.");
    } catch (err) {
      setSaving(false);
      setError(err?.message || "Cannot connect to server.");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Add New Staff</h2>
            <p className="text-xs text-slate-400 mt-0.5">User type: Staff · permissions can be set after</p>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setForm({
              name: "Ranjit Deka", email: "ranjit@clinic.in",
              phone: "9876543211", password: "123456",
              confirmPassword: "123456", status: "Active",
            })} />
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
              <X size={15} />
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Full Name <span className="text-red-400">*</span></label>
            <input value={form.name} onChange={set("name")} placeholder="e.g. Ranjit Deka"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.name ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Email Address <span className="text-red-400">*</span></label>
            <input type="email" value={form.email} onChange={set("email")} placeholder="staff@clinic.in"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.email ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Phone</label>
            <input value={form.phone} onChange={set("phone")} placeholder="98765XXXXX"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.phone ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">Password <span className="text-slate-300 font-normal">(optional)</span></label>
              <div className="relative">
                <input type={showPw ? "text" : "password"} value={form.password} onChange={set("password")} placeholder="Default: 123456"
                  className={`w-full h-9 border rounded-xl px-3 pr-8 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.password ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <KeyRound size={13} />
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">Confirm Password</label>
              <div className="relative">
                <input type={showCPw ? "text" : "password"} value={form.confirmPassword} onChange={set("confirmPassword")} placeholder="Re-enter password"
                  className={`w-full h-9 border rounded-xl px-3 pr-8 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.confirmPassword ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
                <button type="button" onClick={() => setShowCPw(p => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <KeyRound size={13} />
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Status</label>
            <div className="flex gap-2">
              {["Active", "Inactive"].map(s => (
                <button key={s} type="button" onClick={() => setForm(f => ({ ...f, status: s }))}
                  className={`flex-1 h-9 rounded-xl text-sm font-medium border transition-all ${form.status === s ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Add Staff"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ─── Edit Staff Modal ───────────────────────────────── */
function EditStaffModal({ member, onClose, onSave }) {
  const [form,   setForm]   = useState({
    name:   member.name   || "",
    email:  member.email  || "",
    phone:  member.phone  || "",
    status: member.status || "Active",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const [errors, setErrors] = useState({});
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim())  errs.name  = "Name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email address";
    if (form.phone && !/^\d{7,15}$/.test(form.phone.replace(/\s+/g, ""))) errs.phone = "Invalid phone number";
    return errs;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true); setError(""); setErrors({});
    const res = await api.updateStaff(member.id, form);
    setSaving(false);
    if (res.status) { onSave(member.id, form); onClose(); }
    else setError(res.message || "Failed to update staff.");
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Edit Staff</h2>
            <p className="text-xs text-slate-400 mt-0.5">Update details for {member.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setForm(f => ({
              ...f,
              name: "Ranjit Deka", email: "ranjit@clinic.in",
              phone: "9876543211", status: "Active",
            }))} />
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
              <X size={15} />
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Full Name <span className="text-red-400">*</span></label>
            <input value={form.name} onChange={set("name")} placeholder="e.g. Ranjit Deka"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.name ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Email Address <span className="text-red-400">*</span></label>
            <input type="email" value={form.email} onChange={set("email")} placeholder="staff@clinic.in"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.email ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Phone</label>
            <input value={form.phone} onChange={set("phone")} placeholder="98765XXXXX"
              className={`w-full h-9 border rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all ${errors.phone ? "border-red-300 bg-red-50" : "border-slate-200"}`} />
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Status</label>
            <div className="flex gap-2">
              {["Active", "Inactive"].map(s => (
                <button key={s} type="button" onClick={() => setForm(f => ({ ...f, status: s }))}
                  className={`flex-1 h-9 rounded-xl text-sm font-medium border transition-all ${form.status === s ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ─── Confirm Delete Modal ───────────────────────────── */
function ConfirmDeleteModal({ member, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await onConfirm(member.id);
    onClose();
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-scale-in">
        <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
          <Trash2 size={20} className="text-red-500" />
        </div>
        <h3 className="text-base font-semibold text-slate-800 mb-1">Remove Staff Member?</h3>
        <p className="text-sm text-slate-500 mb-6 leading-relaxed">
          <strong className="text-slate-700">{member.name}</strong> will be marked as inactive.
          The record will not be permanently deleted.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={loading}
            className="flex-1 h-9 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {loading ? <Loader2 size={14} className="animate-spin" /> : "Yes, Remove"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ─── Main Page ──────────────────────────────────────── */
export default function StaffList() {
  const toast     = useToast();
  const canAdd    = useCan("staff", "add");
  const canEdit   = useCan("staff", "edit");
  const canDelete = useCan("staff", "delete");
  const [staff,         setStaff]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [q,             setQ]             = useState("");
  const [showAdd,       setShowAdd]       = useState(false);
  const [editStaff,     setEditStaff]     = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const loadStaff = () =>
    api.getStaff().then(res => {
      if (res.status) setStaff(res.data);
    }).finally(() => setLoading(false));

  useEffect(() => { loadStaff(); }, []);

  const handleAdd = newMember => {
    setStaff(s => [...s, newMember]);
    toast.show("Staff member added.", "success");
  };
  const handleEdit = (id, data) => {
    setStaff(s => s.map(m => m.id === id ? { ...m, ...data } : m));
    toast.show("Staff details updated.", "success");
  };
  const toggleStatus = async member => {
    const newStatus = member.status === "Active" ? "Inactive" : "Active";
    setStaff(s => s.map(m => m.id === member.id ? { ...m, status: newStatus } : m));
    await api.updateStaff(member.id, { status: newStatus });
    toast.show(`${member.name} marked ${newStatus}.`, "info");
  };

  // Soft-delete: mark inactive via update, do not call DELETE endpoint
  const handleSoftDelete = async id => {
    setStaff(s => s.filter(m => m.id !== id));
    await api.updateStaff(id, { status: "Inactive", deleted: 1 });
    toast.show("Staff member removed.", "info");
  };

  const visible = staff.filter(m =>
    m.name.toLowerCase().includes(q.toLowerCase()) ||
    m.email.toLowerCase().includes(q.toLowerCase())
  );

  const counts = {
    total:    staff.length,
    active:   staff.filter(m => m.status === "Active").length,
    inactive: staff.filter(m => m.status === "Inactive").length,
  };

  return (
    <DashboardLayout>
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3 animate-fade-in">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Staff</h1>
          <p className="text-xs text-slate-400 mt-0.5">{staff.length} staff members</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or email…"
              className="h-9 pl-9 pr-4 w-52 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all" />
          </div>
          {canAdd && (
            <button onClick={() => setShowAdd(true)}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm shadow-blue-200">
              <Plus size={15} /> Add Staff
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5 animate-fade-in" style={{ animationDelay: "0.05s" }}>
        {[
          { label: "Total Staff",  value: counts.total,    color: "text-blue-600",  bg: "bg-blue-50",  icon: <Users size={18} />    },
          { label: "Active",       value: counts.active,   color: "text-green-600", bg: "bg-green-50", icon: <UserCog size={18} />  },
          { label: "Inactive",     value: counts.inactive, color: "text-slate-500", bg: "bg-slate-100",icon: <KeyRound size={18} /> },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg} ${s.color}`}>{s.icon}</div>
            <div>
              <p className="text-xs text-slate-400">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>
                {loading ? <span className="inline-block w-8 h-6 bg-slate-100 animate-pulse rounded" /> : s.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Staff Member</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Contact</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={4} className="text-center py-12 text-slate-400">
                  <Loader2 size={20} className="animate-spin mx-auto mb-2" />Loading staff…
                </td></tr>
              )}
              {!loading && visible.length === 0 && (
                <tr><td colSpan={4} className="text-center py-12 text-slate-400 text-sm">No staff members found</td></tr>
              )}
              {!loading && visible.map((member, i) => (
                <tr key={member.id}
                  className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80 transition-colors animate-fade-in"
                  style={{ animationDelay: `${i * 0.03}s` }}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        <SharedAvatar name={member.name} className="w-9 h-9 rounded-xl text-xs" />
                        {member.status === "Active" && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full ring-2 ring-white" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-700">{member.name}</p>
                        <p className="text-xs text-slate-400">Staff · #{String(member.id).padStart(4, "0")}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600"><Mail size={11} className="text-slate-400" />{member.email}</div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5"><Phone size={11} />{member.phone || "—"}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <button onClick={() => toggleStatus(member)} disabled={!canEdit}
                      className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all ${
                        !canEdit ? "opacity-70 cursor-not-allowed" : "hover:border-slate-400"
                      } ${STATUS_STYLE[member.status] || STATUS_STYLE.Active}`}>
                      {member.status || "Active"}
                    </button>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {canEdit && (
                        <button onClick={() => setEditStaff(member)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors">
                          <Pencil size={13} />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => setDeleteConfirm(member)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
                        <Trash2 size={13} />
                      </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && <AddStaffModal onClose={() => setShowAdd(false)} onAdd={handleAdd} />}
      {editStaff && <EditStaffModal member={editStaff} onClose={() => setEditStaff(null)} onSave={handleEdit} />}
{deleteConfirm && (
        <ConfirmDeleteModal
          member={deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleSoftDelete}
        />
      )}
    </DashboardLayout>
  );
}
