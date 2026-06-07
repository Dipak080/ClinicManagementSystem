import { useState, useEffect, useMemo } from "react";
import {
  Search, IndianRupee, Loader2, Plus, X,
  Pencil, Trash2, Check, Printer, Tag,
  ChevronDown, Receipt, Lock,
} from "lucide-react";
import ReactDOM from "react-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import Avatar from "../../components/ui/Avatar";
import { fmtDate } from "../../utils/format";
import { useToast } from "../../context/ToastContext";
import PrintBillModal from "../../components/billing/PrintBillModal";
import { useAuth, useCan } from "../../context/AuthContext";

// ── Helpers ────────────────────────────────────────────────────────────────────

const TABS = ["All", "Paid"];

const fmtMoney = (n) =>
  parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const parseItems = (raw) => {
  try {
    const arr = Array.isArray(raw) ? raw : (raw ? JSON.parse(raw) : []);
    return arr.map((x, i) => ({ ...x, _key: x._key || `k_${i}_${Math.random()}` }));
  } catch { return []; }
};

const calcItem = (item, gstOn, taxType = "exclusive") => {
  const rowTotal = parseFloat(item.rate || 0) * parseFloat(item.qty || 1);
  const pct = gstOn ? parseFloat(item.gst_pct || 0) : 0;
  if (pct === 0) return { sub: rowTotal, gst: 0, total: rowTotal };
  if (taxType === "inclusive") {
    const gst = rowTotal * pct / (100 + pct);
    return { sub: rowTotal - gst, gst, total: rowTotal };
  }
  const gst = rowTotal * pct / 100;
  return { sub: rowTotal, gst, total: rowTotal + gst };
};

const totals = (items, gstOn, taxType = "exclusive") =>
  items.reduce((acc, it) => {
    const c = calcItem(it, gstOn, taxType);
    return { sub: acc.sub + c.sub, gst: acc.gst + c.gst, total: acc.total + c.total };
  }, { sub: 0, gst: 0, total: 0 });

// ── Item row inside BillingModal ───────────────────────────────────────────────

function ItemRow({ item, gstOn, taxType = "exclusive", rateEditable, onChange, onRemove }) {
  const { sub, gst, total } = calcItem(item, gstOn, taxType);
  const isManual = !item.particular_id;
  return (
    <tr className="border-b border-slate-100 last:border-0 group">
      {/* Name */}
      <td className="px-2 py-1.5 border-0">
        {isManual
          ? <input value={item.name || ""} onChange={e => onChange("name", e.target.value)}
              placeholder="Service name"
              className="w-full h-7 border border-slate-200 rounded-lg px-2 text-xs outline-none focus:border-blue-400"/>
          : <p className="text-xs font-medium text-slate-700 leading-tight">{item.name}</p>
        }
      </td>
      {/* Rate */}
      <td className="px-2 py-1.5 w-24 border-0">
        <input value={item.rate ?? ""} onChange={e => onChange("rate", e.target.value)}
          type="number" min="0" step="0.01" disabled={!rateEditable}
          className={`w-full h-7 border rounded-lg px-2 text-xs text-right outline-none
            ${rateEditable
              ? "border-slate-200 focus:border-blue-400 text-slate-700"
              : "border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed"}`}
        />
      </td>
      {/* Qty */}
      <td className="px-2 py-1.5 w-14 border-0">
        <input value={item.qty ?? 1} onChange={e => onChange("qty", e.target.value)}
          type="number" min="1" step="1"
          className="w-full h-7 border border-slate-200 rounded-lg px-2 text-xs text-center outline-none focus:border-blue-400"/>
      </td>
      {/* GST */}
      {gstOn && (
        <td className="px-2 py-1.5 w-12 text-center border-0">
          {parseFloat(item.gst_pct || 0) > 0
            ? <span className="text-[11px] font-semibold text-blue-600">{item.gst_pct}%</span>
            : <span className="text-[11px] text-slate-300">—</span>
          }
        </td>
      )}
      {/* Total */}
      <td className="px-2 py-1.5 w-24 text-right border-0">
        <p className="text-xs font-semibold text-slate-700">₹{fmtMoney(total)}</p>
        {gstOn && gst > 0 && (
          <p className="text-[10px] text-blue-500">
            {taxType === "inclusive" ? `incl. ₹${fmtMoney(gst)} tax` : `+₹${fmtMoney(gst)} tax`}
          </p>
        )}
      </td>
      {/* Remove */}
      <td className="px-1 py-1.5 w-7 border-0">
        <button onClick={onRemove}
          className="w-6 h-6 rounded flex items-center justify-center text-slate-300 hover:text-red-400 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100">
          <X size={11}/>
        </button>
      </td>
    </tr>
  );
}

// ── BillingModal ───────────────────────────────────────────────────────────────

function BillingModal({ bill, consultations, particulars, taxes, gstOn, billingSettings, onClose, onSaved }) {
  const toast  = useToast();
  const isEdit = !!bill;

  const initItems = () => parseItems(bill?.items);

  const [form, setForm] = useState({
    consultation_id: bill?.consultation_id || "",
    patient_name:    bill?.patient_name    || "",
    visit_type:      bill?.visit_type      || "OPD",
    notes:           bill?.notes           || "",
  });
  const [items,        setItems]        = useState(initItems);
  const [manualAmt,    setManualAmt]    = useState(
    initItems().length === 0 ? (bill?.amount || "") : ""
  );
  const [showPicker,   setShowPicker]   = useState(false);
  const [picker,       setPicker]       = useState({ particular_id: "", name: "", rate: "", qty: 1, unit: "", gst_category: "", gst_pct: 0, price_editable: 0, description: "" });
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState("");
  const [particularSearch,        setParticularSearch]        = useState("");
  const [showParticularDropdown, setShowParticularDropdown] = useState(false);

  const filteredParticulars = useMemo(() => {
    if (!particularSearch.trim()) return particulars;
    return particulars.filter(p =>
      p.particulars.toLowerCase().includes(particularSearch.toLowerCase())
    );
  }, [particulars, particularSearch]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Rate editable logic
  const canEditRate = (item) => {
    if (!item.particular_id) return true;
    if (billingSettings && !billingSettings.bill_particular_editable) return false;
    return !!parseInt(item.price_editable || 0);
  };

  const taxType = bill ? (bill.tax_type || "exclusive") : (billingSettings?.tax_type || "exclusive");

  // Totals
  const T         = useMemo(() => totals(items, gstOn, taxType), [items, gstOn, taxType]);
  const grandTotal = items.length > 0 ? T.total : parseFloat(manualAmt || 0);

  // Picker: select a particular
  const pickerSelect = (particularId) => {
    const p = particulars.find(x => String(x.id) === String(particularId));
    if (!p) { setPicker({ particular_id: "", name: "", rate: "", qty: 1, unit: "", gst_category: "", gst_pct: 0, price_editable: 0, description: "" }); return; }
    const tax = taxes.find(t => t.name === p.gst_category);
    setPicker({
      particular_id: p.id,
      name:          p.particulars,
      description:   p.description || "",
      rate:          p.rate,
      qty:           1,
      unit:          p.unit || "",
      gst_category:  p.gst_category || "",
      gst_pct:       tax ? parseFloat(tax.percentage) : 0,
      price_editable: parseInt(p.price_editable || 0),
    });
  };

  const pickerRateEditable = () => {
    if (!picker.particular_id) return true;
    if (billingSettings && !billingSettings.bill_particular_editable) return false;
    return !!picker.price_editable;
  };

  const pickerTotal = useMemo(() => {
    return calcItem({ ...picker, rate: picker.rate, qty: picker.qty }, gstOn, taxType);
  }, [picker, gstOn, taxType]);

  const handlePickerAdd = () => {
    if (!picker.name?.trim() && !picker.particular_id) return;
    setItems(prev => [...prev, { ...picker, _key: `k_${Date.now()}` }]);
    setShowPicker(false);
    setParticularSearch("");
    setShowParticularDropdown(false);
    setPicker({ particular_id: "", name: "", rate: "", qty: 1, unit: "", gst_category: "", gst_pct: 0, price_editable: 0, description: "" });
  };

  const handleAddManual = () => {
    setItems(prev => [...prev, { _key: `km_${Date.now()}`, particular_id: null, name: "", rate: "", qty: 1, unit: "", gst_category: "", gst_pct: 0, price_editable: 1, description: "" }]);
    setShowPicker(false);
  };

  const updateItem = (key, field, value) =>
    setItems(prev => prev.map(it => it._key === key ? { ...it, [field]: value } : it));

  const removeItem = (key) => setItems(prev => prev.filter(it => it._key !== key));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient_name.trim()) { setError("Patient name is required."); return; }
    if (grandTotal <= 0)           { setError("Total amount must be greater than zero."); return; }

    setSaving(true); setError("");
    const payload = {
      consultation_id: form.consultation_id || null,
      patient_name:    form.patient_name.trim(),
      visit_type:      form.visit_type || null,
      items:           items,
      amount:          grandTotal,
      paid:            grandTotal,
      notes:           form.notes.trim(),
      tax_type:        taxType,
    };
    const res = isEdit
      ? await api.updateBilling(bill.id, payload)
      : await api.createBilling(payload);
    setSaving(false);
    if (res.status) {
      toast.show(isEdit ? "Bill updated." : "Bill created.", "success");
      onSaved();
      onClose();
    } else {
      setError(res.message || "Failed to save.");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full flex flex-col overflow-hidden animate-scale-in"
        style={{ maxWidth: 680, maxHeight: "92vh" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-800">{isEdit ? "Edit Bill" : "New Bill"}</h2>
            {gstOn && <p className="text-xs text-blue-500 mt-0.5">GST enabled — tax will be calculated per item</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50"><X size={15}/></button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="px-6 py-4 space-y-4">
            {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

            {/* Consultation link — at top */}
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">Link Consultation <span className="text-slate-300">(optional)</span></label>
              <div className="relative">
                <select value={form.consultation_id} onChange={e => {
                  const c = consultations.find(c => String(c.id) === e.target.value);
                  set("consultation_id", e.target.value);
                  if (c && c.patient_name) set("patient_name", c.patient_name);
                }} className="w-full h-9 border border-slate-200 rounded-xl px-3 pr-8 text-sm outline-none focus:border-blue-400 bg-white text-slate-700 appearance-none">
                  <option value="">— None —</option>
                  {consultations.slice(0, 50).map(c => (
                    <option key={c.id} value={c.id}>#{String(c.consultation_seq ?? c.id).padStart(4,"0")} · {c.patient_name || "Walk-in"} · {fmtDate(c.consultation_date)}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
              </div>
            </div>

            {/* Patient + Visit Type */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1.5 block">Patient Name <span className="text-red-400">*</span></label>
                <input value={form.patient_name} onChange={e => set("patient_name", e.target.value)}
                  placeholder="Patient name"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1.5 block">Visit Type</label>
                {isEdit && bill?.consultation_id ? (
                  <div className="w-full h-9 border border-slate-100 bg-slate-50 rounded-xl px-3 text-sm text-slate-400 flex items-center cursor-not-allowed">
                    {form.visit_type || "OPD"}
                    <span className="ml-auto text-[10px] text-slate-300">auto</span>
                  </div>
                ) : (
                  <div className="relative">
                    <select value={form.visit_type} onChange={e => set("visit_type", e.target.value)}
                      className="w-full h-9 border border-slate-200 rounded-xl px-3 pr-8 text-sm outline-none focus:border-blue-400 bg-white text-slate-700 appearance-none">
                      <option value="OPD">OPD</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="IPD">IPD</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Procedure">Procedure</option>
                      <option value="Lab Test">Lab Test</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                  </div>
                )}
              </div>
            </div>

            {/* Bill Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Bill Items</p>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => { setShowPicker(p => !p); setParticularSearch(""); setShowParticularDropdown(false); }}
                    className="h-7 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg flex items-center gap-1.5 transition-colors">
                    <Tag size={11}/> Add Particular
                  </button>
                  <button type="button" onClick={handleAddManual}
                    className="h-7 px-3 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs rounded-lg flex items-center gap-1.5 transition-colors">
                    <Plus size={11}/> Manual Row
                  </button>
                </div>
              </div>

              {/* Picker */}
              {showPicker && (
                <div className="border border-blue-200 bg-blue-50/60 rounded-xl p-3 mb-2">
                  <p className="text-xs font-medium text-blue-700 mb-2">Select a particular to add</p>
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <label className="text-[11px] text-slate-500 mb-1 block">Particular</label>
                      <div className="relative">
                        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"/>
                        <input
                          type="text"
                          placeholder="Search service…"
                          value={particularSearch}
                          autoComplete="off"
                          onChange={e => { setParticularSearch(e.target.value); setShowParticularDropdown(true); }}
                          onFocus={() => setShowParticularDropdown(true)}
                          onBlur={() => setTimeout(() => setShowParticularDropdown(false), 150)}
                          className="w-full h-8 border border-slate-200 rounded-lg pl-7 pr-2.5 text-xs outline-none focus:border-blue-400 bg-white"
                        />
                        {showParticularDropdown && filteredParticulars.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-0.5 bg-white border border-slate-200 rounded-lg shadow-xl z-[9999] max-h-40 overflow-y-auto">
                            {filteredParticulars.slice(0, 30).map(p => (
                              <button key={p.id} type="button"
                                onMouseDown={() => {
                                  pickerSelect(p.id);
                                  setParticularSearch(p.particulars);
                                  setShowParticularDropdown(false);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-50 text-slate-700 border-b border-slate-50 last:border-0 flex items-center justify-between gap-2">
                                <span className="truncate">{p.particulars}</span>
                                {p.rate && <span className="text-slate-400 shrink-0">₹{p.rate}</span>}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <label className="text-[11px] text-slate-500 mb-1 block">Qty</label>
                      <input value={picker.qty} onChange={e => setPicker(f => ({ ...f, qty: e.target.value }))}
                        type="number" min="1"
                        className="w-full h-8 border border-slate-200 rounded-lg px-2 text-xs text-center outline-none focus:border-blue-400"/>
                    </div>
                    <div className="col-span-3">
                      <label className="text-[11px] text-slate-500 mb-1 block">Rate ₹</label>
                      <input value={picker.rate} onChange={e => setPicker(f => ({ ...f, rate: e.target.value }))}
                        type="number" min="0" step="0.01" disabled={!pickerRateEditable()}
                        className={`w-full h-8 border rounded-lg px-2 text-xs text-right outline-none
                          ${pickerRateEditable() ? "border-slate-200 focus:border-blue-400" : "border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed"}`}/>
                    </div>
                    <div className="col-span-2 flex gap-1">
                      <button type="button" onClick={handlePickerAdd} disabled={!picker.particular_id}
                        className="flex-1 h-8 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs rounded-lg flex items-center justify-center font-medium transition-colors">
                        Add
                      </button>
                      <button type="button" onClick={() => { setShowPicker(false); setParticularSearch(""); setShowParticularDropdown(false); }}
                        className="h-8 w-8 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-50">
                        <X size={11}/>
                      </button>
                    </div>
                  </div>
                  {gstOn && picker.gst_category && (
                    <p className="text-[11px] text-blue-600 mt-1.5">
                      {picker.gst_category} ({picker.gst_pct}%) — Item total: <strong>₹{fmtMoney(pickerTotal.total)}</strong>
                      {pickerTotal.gst > 0 && <> incl. ₹{fmtMoney(pickerTotal.gst)} GST</>}
                    </p>
                  )}
                </div>
              )}

              {/* Items table */}
              {items.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="text-left px-2 py-2 text-xs font-semibold text-slate-500 border-0">Service</th>
                        <th className="text-right px-2 py-2 text-xs font-semibold text-slate-500 w-24 border-0">Rate ₹</th>
                        <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 w-14 border-0">Qty</th>
                        {gstOn && <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 w-12 border-0">GST</th>}
                        <th className="text-right px-2 py-2 text-xs font-semibold text-slate-500 w-24 border-0">Total</th>
                        <th className="w-7"/>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(item => (
                        <ItemRow key={item._key} item={item} gstOn={gstOn} taxType={taxType}
                          rateEditable={canEditRate(item)}
                          onChange={(field, val) => updateItem(item._key, field, val)}
                          onRemove={() => removeItem(item._key)}/>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-200 rounded-xl py-8 text-center">
                  <Receipt size={22} className="text-slate-300 mx-auto mb-2"/>
                  <p className="text-xs text-slate-400">No items added yet</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Use "Add Particular" or "Manual Row" to add services</p>
                </div>
              )}

              {/* Summary */}
              <div className="mt-3 space-y-1">
                {items.length > 0 ? (
                  <>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Subtotal</span>
                      <span>₹{fmtMoney(T.sub)}</span>
                    </div>
                    {gstOn && T.gst > 0 && (
                      <div className="flex justify-between text-xs text-blue-600">
                        <span>GST Total</span>
                        <span>₹{fmtMoney(T.gst)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-slate-800 border-t border-slate-200 pt-1.5 mt-1.5">
                      <span>Grand Total</span>
                      <span>₹{fmtMoney(T.total)}</span>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1.5 block">Total Amount (₹) <span className="text-red-400">*</span></label>
                    <input value={manualAmt} onChange={e => setManualAmt(e.target.value)}
                      type="number" min="0" placeholder="0.00"
                      className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1.5 block">Notes</label>
              <input value={form.notes} onChange={e => set("notes", e.target.value)}
                placeholder="e.g. Consultation + ECG"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
            <p className="text-xs text-green-600 bg-green-50 border border-green-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
              <Check size={12}/> Bill will be saved as <strong>Paid in Full</strong>
            </p>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex gap-3 shrink-0 bg-slate-50/50">
            <button type="button" onClick={onClose}
              className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-white transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
              {saving ? <><Loader2 size={14} className="animate-spin"/> Saving…</> : <><Check size={14}/> {isEdit ? "Update Bill" : "Create Bill"}</>}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}


// ── Main Page ──────────────────────────────────────────────────────────────────

export default function InvoiceList() {
  const toast     = useToast();
  const { user }  = useAuth();
  const canView   = useCan("billing", "view");
  const canAdd    = useCan("billing", "add");
  const canEdit   = useCan("billing", "edit");
  const canDelete = useCan("billing", "delete");

  const [billing,          setBilling]          = useState([]);
  const [consultations,    setConsultations]    = useState([]);
  const [particulars,      setParticulars]      = useState([]);
  const [taxes,            setTaxes]            = useState([]);
  const [clinicData,       setClinicData]       = useState({});
  const [billingSettings,  setBillingSettings]  = useState({ bill_particular_editable: true });
  const [templateSettings, setTemplateSettings] = useState({ bill_template: 1, bill_header: "", bill_footer: "" });
  const [loading,          setLoading]          = useState(true);
  const [tab,              setTab]              = useState("All");
  const [q,                setQ]                = useState("");
  const [showAdd,          setShowAdd]          = useState(false);
  const [editBill,         setEditBill]         = useState(null);
  const [printBill,        setPrintBill]        = useState(null);
  const doctorUserId = user?.doctor_id || user?.id;

  const gstOn = !!(clinicData?.gst_enabled);

  const loadBilling = () =>
    api.getBilling().then(res => { if (res.status) setBilling(res.data ?? []); });

  useEffect(() => {
    Promise.all([
      api.getBilling(),
      api.getAllConsultations(),
      api.getParticulars(),
      api.getTaxes(),
      doctorUserId ? api.getClinicSettings(doctorUserId)        : Promise.resolve({}),
      doctorUserId ? api.getClinicBillTemplate(doctorUserId)    : Promise.resolve({}),
      doctorUserId ? api.getClinicBillingSettings(doctorUserId) : Promise.resolve({}),
    ]).then(([bRes, cRes, pRes, tRes, clRes, tmRes, bsRes]) => {
      if (bRes.status)  setBilling(bRes.data ?? []);
      if (cRes.status)  setConsultations(cRes.data ?? []);
      if (pRes.status)  setParticulars(pRes.data ?? []);
      if (tRes.status)  setTaxes(tRes.data ?? []);
      if (clRes.status) setClinicData(clRes.data ?? {});
      if (tmRes.status) setTemplateSettings(tmRes.data ?? {});
      if (bsRes.status) setBillingSettings(bsRes.data ?? {});
    }).finally(() => setLoading(false));
  }, [doctorUserId]);

  const handleDelete = async id => {
    if (!window.confirm("Delete this bill?")) return;
    const res = await api.deleteBilling(id);
    if (res.status) {
      setBilling(prev => prev.filter(b => b.id !== id));
      toast.show("Bill deleted.", "info");
    } else {
      toast.show(res.message || "Failed to delete.", "error");
    }
  };

  const visible = useMemo(() =>
    billing.filter(inv =>
      (tab === "All" || inv.status === tab) &&
      (inv.patient_name || "").toLowerCase().includes(q.toLowerCase())
    ), [billing, tab, q]);

  const totalRevenue  = billing.reduce((s, i) => s + parseFloat(i.paid || 0), 0);
  const paidCount     = billing.filter(i => i.status === "Paid").length;
  const counts        = { All: billing.length, Paid: paidCount };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          {clinicData?.clinic_logo ? (
            <img src={clinicData.clinic_logo} alt="clinic" className="w-11 h-11 rounded-xl object-contain border border-slate-200 shrink-0"/>
          ) : (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white text-base font-bold shrink-0">
              {(clinicData?.clinic_name || "C")[0].toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Billing & Invoices</h1>
            <p className="text-xs text-slate-400 mt-0.5">{billing.length} total bills{gstOn && <span className="ml-2 text-blue-500 font-medium">· GST Active</span>}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search patient…"
              className="h-9 pl-9 pr-4 w-52 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"/>
          </div>
          {canAdd && (
            <button onClick={() => setShowAdd(true)}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm shadow-blue-200">
              <Plus size={15}/> Add Bill
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: "Total Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, icon: IndianRupee, color: "text-green-600",   bg: "bg-green-50"   },
          { label: "Total Bills",   value: billing.length,                              icon: Receipt,     color: "text-blue-600",   bg: "bg-blue-50"    },
          { label: "Paid",          value: paidCount,                                   icon: Check,       color: "text-emerald-600", bg: "bg-emerald-50" },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg} shrink-0`}>
              <s.icon size={18} className={s.color}/>
            </div>
            <div>
              <p className="text-xs text-slate-400">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>
                {loading ? <span className="inline-block w-12 h-5 bg-slate-100 animate-pulse rounded"/> : s.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 pt-4 pb-0 border-b border-slate-100">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap
                ${tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              {t}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${tab === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                {counts[t] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Invoice No</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Patient</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Items / Notes</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Date</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Amount</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Paid</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">
                  <Loader2 size={20} className="animate-spin mx-auto mb-2"/>Loading…
                </td></tr>
              )}
              {!loading && visible.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400 text-sm">No bills found</td></tr>
              )}
              {!loading && visible.map(inv => {
                const amount = parseFloat(inv.amount || 0);
                const isPaid = inv.status === "Paid";
                const items  = parseItems(inv.items);
                const taxType = billingSettings?.tax_type || "exclusive";
                const billTax = gstOn && items.length > 0 ? totals(items, gstOn, taxType).gst : 0;

                return (
                  <tr key={inv.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/50 transition-colors">
                    {/* Invoice No */}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {inv.invoice_no
                        ? <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-1 rounded-lg">{inv.invoice_no}</span>
                        : <span className="text-xs text-slate-300">—</span>
                      }
                    </td>
                    {/* Patient */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={inv.patient_name || "?"} className="w-8 h-8 rounded-lg text-xs"/>
                        <div>
                          <p className="text-sm font-medium text-slate-700">{inv.patient_name || "—"}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            {inv.visit_type && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 font-medium border border-blue-100">{inv.visit_type}</span>
                            )}
                            {inv.consultation_id && (
                              <p className="text-xs text-slate-400">Consult #{String(inv.consultation_seq ?? inv.consultation_id).padStart(4,"0")}</p>
                            )}
                            {inv.creator_name && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-500 font-medium border border-slate-200" title={`ID: ${inv.created_by}`}>
                                Billed by: {inv.creator_name} ({inv.creator_role})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Items / Notes */}
                    <td className="px-5 py-3.5 max-w-[200px]">
                      {items.length > 0 ? (
                        <div className="space-y-0.5">
                          {items.slice(0, 2).map((it, i) => (
                            <p key={i} className="text-xs text-slate-600 truncate">{it.name} × {it.qty}</p>
                          ))}
                          {items.length > 2 && <p className="text-[11px] text-slate-400">+{items.length - 2} more</p>}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 truncate">{inv.notes || "—"}</p>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">{fmtDate(inv.created_at)}</td>

                    {/* Amount */}
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-700">₹{fmtMoney(amount)}</p>
                      {billTax > 0 && (
                        <p className="text-[11px] text-blue-500 mt-0.5">
                          {taxType === "inclusive" ? `incl. ₹${fmtMoney(billTax)} tax` : `+₹${fmtMoney(billTax)} tax`}
                        </p>
                      )}
                    </td>

                    {/* Paid */}
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium bg-green-50 text-green-700 border border-green-200">
                        <Check size={10}/> Paid
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {canView && (
                          <button onClick={() => setPrintBill(inv)} title="Print"
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition-colors">
                            <Printer size={13}/>
                          </button>
                        )}
                        {canEdit && (
                          +inv.is_visit === 1
                            ? (
                              <span
                                title="Visit-charge bill · auto-generated, not editable"
                                className="w-8 h-8 rounded-lg border border-slate-100 flex items-center justify-center text-slate-300 cursor-not-allowed select-none"
                              >
                                <Lock size={12}/>
                              </span>
                            )
                            : (
                              <button onClick={() => setEditBill(inv)} title="Edit bill"
                                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-colors">
                                <Pencil size={13}/>
                              </button>
                            )
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete(inv.id)} title="Delete"
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
                            <Trash2 size={13}/>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!loading && billing.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-600">{visible.length}</span> of <span className="font-semibold text-slate-600">{billing.length}</span> bills
            </p>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAdd && (
        <BillingModal
          consultations={consultations} particulars={particulars} taxes={taxes}
          gstOn={gstOn} billingSettings={billingSettings}
          onClose={() => setShowAdd(false)} onSaved={loadBilling}
        />
      )}
      {editBill && (
        <BillingModal
          bill={editBill}
          consultations={consultations} particulars={particulars} taxes={taxes}
          gstOn={gstOn} billingSettings={billingSettings}
          onClose={() => setEditBill(null)} onSaved={loadBilling}
        />
      )}
      {printBill && (
        <PrintBillModal
          bill={printBill} clinic={clinicData}
          templateSettings={templateSettings}
          gstOn={gstOn}
          taxType={printBill?.tax_type || "exclusive"}
          onClose={() => setPrintBill(null)}
        />
      )}
    </DashboardLayout>
  );
}
