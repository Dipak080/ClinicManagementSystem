import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Check, X, Loader2, Percent } from "lucide-react";
import ReactDOM from "react-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import { useToast } from "../../context/ToastContext";
import { useCan } from "../../context/AuthContext";

// ─── Add / Edit Modal ──────────────────────────────────────────────────────────
function TaxModal({ tax, onClose, onSaved }) {
  const toast  = useToast();
  const isEdit = !!tax;
  const [form,   setForm]   = useState({ name: tax?.name || "", percentage: tax?.percentage ?? "" });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.name.trim())                        { setError("Tax name is required.");     return; }
    if (form.percentage === "" || isNaN(Number(form.percentage))) { setError("Enter a valid percentage."); return; }
    setSaving(true); setError("");
    const payload = { name: form.name.trim(), percentage: parseFloat(form.percentage) };
    const res = isEdit ? await api.updateTax(tax.id, payload) : await api.createTax(payload);
    setSaving(false);
    if (res.status) {
      toast.show(isEdit ? "Tax updated." : "Tax created.", "success");
      onSaved(res.data);
      onClose();
    } else {
      setError(res.message || "Failed to save.");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-slate-800">{isEdit ? "Edit Tax" : "Add Tax"}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
            <X size={15}/>
          </button>
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Tax Name <span className="text-red-400">*</span></label>
            <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. GST, IGST, CGST"
              className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Tax Percentage (%) <span className="text-red-400">*</span></label>
            <div className="relative">
              <input value={form.percentage} onChange={e => set("percentage", e.target.value)}
                type="number" min="0" max="100" step="0.01" placeholder="e.g. 18"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 pr-9 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">%</span>
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
              {saving ? <><Loader2 size={14} className="animate-spin"/> Saving…</> : <><Check size={14}/> {isEdit ? "Update" : "Add Tax"}</>}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function TaxMaster() {
  const toast     = useToast();
  const canAdd    = useCan("tax", "add");
  const canEdit   = useCan("tax", "edit");
  const canDelete = useCan("tax", "delete");
  const [taxes,   setTaxes]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showAdd, setShowAdd]   = useState(false);
  const [editTax, setEditTax]   = useState(null);

  useEffect(() => {
    api.getTaxes().then(res => {
      if (res.status) setTaxes(res.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const handleSaved = (saved) => {
    setTaxes(prev => {
      const exists = prev.find(t => t.id === saved.id);
      return exists ? prev.map(t => t.id === saved.id ? saved : t) : [...prev, saved];
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this tax?")) return;
    const res = await api.deleteTax(id);
    if (res.status) {
      setTaxes(prev => prev.filter(t => t.id !== id));
      toast.show("Tax deleted.", "info");
    } else {
      toast.show(res.message || "Failed to delete.", "error");
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Tax Master</h1>
          <p className="text-xs text-slate-400 mt-0.5">{taxes.length} tax {taxes.length === 1 ? "entry" : "entries"}</p>
        </div>
        {canAdd && (
          <button onClick={() => setShowAdd(true)}
            className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm shadow-blue-200">
            <Plus size={15}/> Add Tax
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500">#</th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500">Tax Name</th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500">Percentage</th>
              {(canEdit || canDelete) && (
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500">Actions</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={4} className="text-center py-12 text-slate-400">
                <Loader2 size={20} className="animate-spin mx-auto mb-2"/>Loading…
              </td></tr>
            )}
            {!loading && taxes.length === 0 && (
              <tr><td colSpan={4} className="text-center py-16">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <Percent size={24} className="text-slate-300"/>
                </div>
                <p className="text-slate-400 text-sm">No taxes added yet</p>
                <p className="text-slate-300 text-xs mt-1">Click "Add Tax" to create your first tax entry</p>
              </td></tr>
            )}
            {!loading && taxes.map((tax, i) => (
              <tr key={tax.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 text-xs text-slate-400">{i + 1}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                      <Percent size={14} className="text-blue-600"/>
                    </div>
                    <span className="text-sm font-medium text-slate-700">{tax.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg">
                    {parseFloat(tax.percentage).toFixed(2)}
                    <span className="text-blue-500 text-xs">%</span>
                  </span>
                </td>
                {(canEdit || canDelete) && (
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      {canEdit && (
                        <button onClick={() => setEditTax(tax)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors">
                          <Pencil size={13}/>
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => handleDelete(tax.id)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
                          <Trash2 size={13}/>
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && <TaxModal onClose={() => setShowAdd(false)} onSaved={handleSaved}/>}
      {editTax  && <TaxModal tax={editTax} onClose={() => setEditTax(null)} onSaved={handleSaved}/>}
    </DashboardLayout>
  );
}
