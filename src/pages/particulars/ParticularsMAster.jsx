import { useState, useEffect, useMemo } from "react";
import {
  Plus, Pencil, Trash2, Check, X, Loader2,
  Tag, Search, IndianRupee, ChevronDown,
} from "lucide-react";
import ReactDOM from "react-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth, useCan } from "../../context/AuthContext";
import { api } from "../../api";
import { useToast } from "../../context/ToastContext";

// ── Constants ─────────────────────────────────────────────────────────────────


function gstBadge(cat) {
  return (
    <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 whitespace-nowrap">
      {cat}
    </span>
  );
}

const fmt = (n) => parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ── Add / Edit Modal ───────────────────────────────────────────────────────────

function ParticularModal({ item, taxes, onClose, onSaved }) {
  const toast  = useToast();
  const isEdit = !!item;

  const [form, setForm] = useState({
    particulars:    item?.particulars    || "",
    description:    item?.description    || "",
    rate:           item?.rate           ?? "",
    gst_category:   item?.gst_category   || "",
    sac:            item?.sac            || "",
    price_editable: item ? !!parseInt(item.price_editable || 0) : false,
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.particulars.trim())           { setError("Particulars name is required."); return; }
    if (form.rate === "" || isNaN(Number(form.rate))) { setError("Enter a valid rate.");   return; }

    setSaving(true); setError("");
    const payload = {
      particulars:    form.particulars.trim(),
      description:    form.description.trim(),
      rate:           parseFloat(form.rate),
      gst_category:   form.gst_category,
      sac:            form.sac.trim(),
      price_editable: form.price_editable ? 1 : 0,
    };

    const res = isEdit
      ? await api.updateParticular(item.id, payload)
      : await api.createParticular(payload);

    setSaving(false);
    if (res.status) {
      toast.show(isEdit ? "Particular updated." : "Particular added.", "success");
      onSaved(res.data);
      onClose();
    } else {
      setError(res.message || "Failed to save.");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-scale-in overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-800">{isEdit ? "Edit Particular" : "Add Particular"}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Billing service or item details</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
            <X size={15}/>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          {/* Particulars Name */}
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">
              Particulars <span className="text-red-400">*</span>
            </label>
            <input
              value={form.particulars}
              onChange={e => set("particulars", e.target.value)}
              placeholder="e.g. Consultation Charge, Lab Test, ECG"
              className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Description</label>
            <textarea
              value={form.description}
              onChange={e => set("description", e.target.value)}
              rows={2}
              placeholder="Optional — brief description of the service"
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 resize-none placeholder:text-slate-400"
            />
          </div>

          {/* Rate */}
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">
              Rate (₹) <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <IndianRupee size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
              <input
                value={form.rate}
                onChange={e => set("rate", e.target.value)}
                type="number" min="0" step="0.01"
                placeholder="0.00"
                className="w-full h-10 border border-slate-200 rounded-xl pl-8 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
            </div>
          </div>

          {/* GST Category + SAC */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">GST Category</label>
              <div className="relative">
                <select
                  value={form.gst_category}
                  onChange={e => set("gst_category", e.target.value)}
                  className="w-full h-10 border border-slate-200 rounded-xl px-3 pr-8 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 bg-white text-slate-700 appearance-none"
                >
                  <option value="">— Select —</option>
                  {taxes.length === 0 && (
                    <option disabled>No taxes in Tax Master</option>
                  )}
                  {taxes.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.name} — {parseFloat(t.percentage).toFixed(2)}%
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
              </div>
              {taxes.length === 0 && (
                <p className="text-[11px] text-amber-500 mt-1">Add taxes in Tax Master to populate this list.</p>
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">
                SAC Code <span className="text-slate-300">(Optional)</span>
              </label>
              <input
                value={form.sac}
                onChange={e => set("sac", e.target.value)}
                placeholder="e.g. 999311"
                maxLength={10}
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
            </div>
          </div>

          {/* Price Editable toggle */}
          <div className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-xl border border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-700">Allow Price Editing in Bill</p>
              <p className="text-[11px] text-slate-400 mt-0.5">When enabled, this rate can be changed while adding to a bill</p>
            </div>
            <button type="button"
              onClick={() => set("price_editable", !form.price_editable)}
              className={`relative rounded-full transition-colors duration-200 flex items-center shrink-0 ${form.price_editable ? "bg-blue-600" : "bg-slate-200"}`}
              style={{ height: 22, width: 40 }}>
              <span className={`absolute w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${form.price_editable ? "translate-x-5" : "translate-x-0.5"}`}/>
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
              {saving
                ? <><Loader2 size={14} className="animate-spin"/> Saving…</>
                : <><Check size={14}/> {isEdit ? "Update" : "Add Particular"}</>}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

// ── Delete Confirm Modal ──────────────────────────────────────────────────────

function DeleteModal({ item, onClose, onDeleted }) {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const res = await api.deleteParticular(item.id);
    setDeleting(false);
    if (res.status) {
      toast.show("Particular deleted.", "info");
      onDeleted(item.id);
      onClose();
    } else {
      toast.show(res.message || "Failed to delete.", "error");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
        <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
          <Trash2 size={20} className="text-red-500"/>
        </div>
        <h3 className="text-base font-semibold text-slate-800 text-center mb-1">Delete Particular?</h3>
        <p className="text-sm text-slate-500 text-center mb-5">
          <span className="font-medium text-slate-700">"{item.particulars}"</span> will be permanently removed.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="flex-1 h-10 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {deleting ? <><Loader2 size={14} className="animate-spin"/> Deleting…</> : <><Trash2 size={14}/> Delete</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ParticularsMAster() {
  const toast = useToast();
  const { user } = useAuth();

  const canAdd    = useCan("particulars", "add");
  const canEdit   = useCan("particulars", "edit");
  const canDelete = useCan("particulars", "delete");

  const [items,    setItems]    = useState([]);
  const [taxes,    setTaxes]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [q,        setQ]        = useState("");
  const [showAdd,  setShowAdd]  = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [delItem,  setDelItem]  = useState(null);

  useEffect(() => {
    Promise.all([
      api.getParticulars(),
      api.getTaxes(),
    ]).then(([pRes, tRes]) => {
      if (pRes.status) setItems(pRes.data ?? []);
      if (tRes.status) setTaxes(tRes.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const handleSaved = (saved) => {
    setItems(prev => {
      const exists = prev.find(x => x.id === saved.id);
      return exists ? prev.map(x => x.id === saved.id ? saved : x) : [...prev, saved];
    });
  };

  const handleDeleted = (id) => setItems(prev => prev.filter(x => x.id !== id));

  const visible = useMemo(() => {
    const lq = q.toLowerCase().trim();
    if (!lq) return items;
    return items.filter(x =>
      x.particulars?.toLowerCase().includes(lq) ||
      x.description?.toLowerCase().includes(lq) ||
      x.gst_category?.toLowerCase().includes(lq) ||
      x.sac?.toLowerCase().includes(lq)
    );
  }, [items, q]);

  return (
    <DashboardLayout>
      {/* Page header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Billing Particulars</h1>
          <p className="text-xs text-slate-400 mt-0.5">{items.length} service{items.length !== 1 ? "s" : ""} in master</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search…"
              className="h-9 pl-8 pr-3 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 placeholder:text-slate-400 w-44"
            />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={12}/>
              </button>
            )}
          </div>
          {canAdd && (
            <button onClick={() => setShowAdd(true)}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm shadow-blue-200">
              <Plus size={15}/> Add Particular
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 w-10">#</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Particulars</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Description</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Rate</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">GST Category</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">SAC</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Price Edit</th>
                {(canEdit || canDelete) && (
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    <Loader2 size={20} className="animate-spin mx-auto mb-2"/>
                    Loading…
                  </td>
                </tr>
              )}

              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                      <Tag size={24} className="text-slate-300"/>
                    </div>
                    <p className="text-slate-400 text-sm">No particulars added yet</p>
                    <p className="text-slate-300 text-xs mt-1">
                      {canAdd ? 'Click "Add Particular" to create your first entry' : "Contact your doctor to add billing particulars"}
                    </p>
                  </td>
                </tr>
              )}

              {!loading && visible.length === 0 && items.length > 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400 text-sm">
                    No results for "<span className="font-medium">{q}</span>"
                  </td>
                </tr>
              )}

              {!loading && visible.map((item, i) => (
                <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4 text-xs text-slate-400">{i + 1}</td>

                  {/* Particulars */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <Tag size={14} className="text-blue-600"/>
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{item.particulars}</span>
                    </div>
                  </td>

                  {/* Description */}
                  <td className="px-5 py-4 max-w-[180px]">
                    {item.description
                      ? <span className="text-xs text-slate-500 line-clamp-2">{item.description}</span>
                      : <span className="text-xs text-slate-300">—</span>
                    }
                  </td>

                  {/* Rate */}
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-slate-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                      <IndianRupee size={11} className="text-emerald-600"/>
                      {fmt(item.rate)}
                    </span>
                  </td>

                  {/* GST Category */}
                  <td className="px-5 py-4">
                    {item.gst_category ? gstBadge(item.gst_category) : <span className="text-xs text-slate-300">—</span>}
                  </td>

                  {/* SAC */}
                  <td className="px-5 py-4">
                    {item.sac
                      ? <span className="text-xs font-mono text-slate-600">{item.sac}</span>
                      : <span className="text-xs text-slate-300">—</span>
                    }
                  </td>

                  {/* Price Editable */}
                  <td className="px-5 py-4">
                    {parseInt(item.price_editable || 0)
                      ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-100">Editable</span>
                      : <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-400">Fixed</span>
                    }
                  </td>

                  {/* Actions */}
                  {(canEdit || canDelete) && (
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        {canEdit && (
                          <button onClick={() => setEditItem(item)}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors">
                            <Pencil size={13}/>
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => setDelItem(item)}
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

        {/* Footer count */}
        {!loading && items.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              {q
                ? <>Showing <span className="font-semibold text-slate-600">{visible.length}</span> of <span className="font-semibold text-slate-600">{items.length}</span></>
                : <><span className="font-semibold text-slate-600">{items.length}</span> total {items.length === 1 ? "entry" : "entries"}</>
              }
            </p>
          </div>
        )}
      </div>

      {showAdd  && <ParticularModal taxes={taxes} onClose={() => setShowAdd(false)}  onSaved={handleSaved}/>}
      {editItem && <ParticularModal taxes={taxes} item={editItem} onClose={() => setEditItem(null)} onSaved={handleSaved}/>}
      {delItem  && <DeleteModal item={delItem} onClose={() => setDelItem(null)} onDeleted={handleDeleted}/>}
    </DashboardLayout>
  );
}
