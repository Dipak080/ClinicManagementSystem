import { useState, useRef, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Mail, MessageSquare, Printer, Eye, Loader2, Pencil, Search, Phone, Bold, Italic, Underline, List, ListOrdered, RotateCcw, Calendar, X } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import { useAuth, doctorName, clinicName } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import DevFillButton from "../../components/ui/DevFillButton";
import AttachmentsSection from "../../components/consultation/AttachmentsSection";

// ─── Fallback static lists (used if API is unreachable) ───────────────────────
const FB = {
  complaint:    ["FEVER","COUGH","COLD","VOMITING","LOOSE MOTION","ABDOMINAL PAIN","HEADACHE","CHEST PAIN","BACK PAIN","BODY ACHE","FATIGUE","DIZZINESS","THROAT PAIN","BREATHLESSNESS"],
  severity:     ["mild","moderate","severe","profound"],
  frequency:    ["daily","alternate day","weekly","twice weekly","fort night","monthly"],
  diagnosis:    ["HYPERTENSION","TYPE 2 DIABETES","CKD","ASTHMA","COPD","GERD","IBS","UTI","DENGUE","MALARIA","TYPHOID"],
  diag_duration:["1 Day","3 Days","1 Week","2 Weeks","1 Month","3 Months","6 Months","1 Year"],
  medicine:     ["PARACETAMOL 500MG","AMOXICILLIN 500MG","METFORMIN 500MG","AMLODIPINE 5MG","OMEPRAZOLE 20MG","CETIRIZINE 10MG"],
  dose:         ["1-0-0","0-1-0","0-0-1","1-1-0","1-0-1","1-1-1"],
  when:         ["Before Food","After Food","With Food","Empty Stomach","Bed Time"],
  med_frequency:["Daily","Twice Daily","Thrice Daily","Weekly","SOS","Alternate Day"],
  med_duration: ["1 Day","3 Days","5 Days","1 Week","2 Weeks","1 Month","3 Months"],
  test:         ["TOTAL BLOOD COUNT","HBA1C","TSH","LIPID PROFILE","SERUM CREATININE","ECG","ECHO","X-RAY CHEST","URINE ROUTINE"],
  past_history: ["Hypertension","Type 2 Diabetes","CAD","CKD","Asthma","Hypothyroidism","Epilepsy"],
  advice:       [
    { label:"DIABETIC ADVICE - ENGLISH", text:"Daily brisk walking for 30 minutes. In case of sweating, palpitation take tea, biscuit or chocolate. Do not stop diabetic medicine without doctor consultation." },
    { label:"HYPERTENSION ADVICE",       text:"Reduce salt intake. Avoid stress. Take medicines regularly. Monitor BP daily." },
    { label:"GENERAL ADVICE",            text:"Take plenty of fluids. Rest adequately. Follow up if symptoms worsen. Complete full course of medicines." },
  ],
};

// ─── useMasterData hook ───────────────────────────────────────────────────────
function useMasterData() {
  const [md, setMd] = useState(null); // null = loading

  useEffect(() => {
    api.getMasterAll()
      .then(res => {
        if (res.status && res.data) {
          const d = res.data;
          const vals = (key) => (d[key] || []).map(r => r.value);
          setMd({
            complaints:   vals("complaint"),
            severities:   vals("severity"),
            frequencies:  vals("frequency"),
            diagnoses:    vals("diagnosis"),
            diagDurations:vals("diag_duration"),
            medicines:    vals("medicine"),
            doses:        vals("dose"),
            whens:        vals("when"),
            medFreqs:     vals("med_frequency"),
            medDurations: vals("med_duration"),
            tests:        vals("test"),
            pastHistory:  vals("past_history"),
            adviceButtons:(d.advice || []).map(r => ({ label: r.value, text: r.extra || "" })),
          });
        } else {
          setMd("fallback");
        }
      })
      .catch(() => setMd("fallback"));
  }, []);

  if (!md || md === "fallback") {
    return {
      ready:        md === "fallback",
      complaints:   FB.complaint,
      severities:   FB.severity,
      frequencies:  FB.frequency,
      diagnoses:    FB.diagnosis,
      diagDurations:FB.diag_duration,
      medicines:    FB.medicine,
      doses:        FB.dose,
      whens:        FB.when,
      medFreqs:     FB.med_frequency,
      medDurations: FB.med_duration,
      tests:        FB.test,
      pastHistory:  FB.past_history,
      adviceButtons:FB.advice,
    };
  }

  return { ready: true, ...md };
}

const uid            = () => Date.now() + Math.random();
const emptyComplaint = () => ({ id: uid(), complaint:"", frequency:"", severity:"", duration:"", date:"" });
const emptyDiagnosis = () => ({ id: uid(), diagnosis:"", duration:"", date:"" });
const emptyMedicine  = () => ({ id: uid(), medicine:"", dose:"", when:"", frequency:"", duration:"", notes:"" });

// ─── (past visits are now loaded dynamically from API) ────────────────────────

// ─── Icons ────────────────────────────────────────────────────────────────────
const SearchIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M12 5v14M5 12h14"/>
  </svg>
);
const ChevronDown = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 9 6 6 6-6"/>
  </svg>
);
const SaveIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

// ─── AnchoredFullPanel ────────────────────────────────────────────────────────
function AnchoredFullPanel({ cardRef, children, onClose }) {
  const [style,   setStyle]   = useState(null);
  const [panelH,  setPanelH]  = useState(272);
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const compute = () => {
      if (!cardRef?.current) return;
      const r      = cardRef.current.getBoundingClientRect();
      const viewH  = window.innerHeight;
      const HEADER = 32;
      const MARGIN = 8;
      const MIN_H  = 150;
      const MAX_H  = 280;

      const spaceBelow = viewH - r.bottom - MARGIN;
      const spaceAbove = r.top  - MARGIN;

      let top, contentH;
      if (spaceBelow >= MIN_H || spaceBelow >= spaceAbove) {
        top      = r.bottom;
        contentH = Math.min(MAX_H, Math.max(MIN_H, spaceBelow - HEADER));
      } else {
        contentH = Math.min(MAX_H, Math.max(MIN_H, spaceAbove - HEADER));
        top      = r.top - HEADER - contentH;
      }

      setStyle({ position: "fixed", top, left: r.left, width: r.width, zIndex: 9999 });
      setPanelH(HEADER + contentH);
    };
    compute();
    window.addEventListener("resize", compute);
    window.addEventListener("scroll", compute, true);
    return () => {
      window.removeEventListener("resize", compute);
      window.removeEventListener("scroll", compute, true);
    };
  }, [cardRef]);

  if (!style) return null;
  return ReactDOM.createPortal(
    <>
      {/* backdrop — clicking outside the panel closes it */}
      <div
        style={{ position: "fixed", inset: 0, zIndex: 9998 }}
        onMouseDown={e => { e.preventDefault(); onCloseRef.current(); }}
      />
      <div ref={ref} style={{ ...style, height: panelH, display: "flex", flexDirection: "column" }}
        className="bg-white border border-slate-200 border-t-2 border-t-blue-500 shadow-2xl">
        <div className="flex items-center justify-between px-3 py-1.5 bg-blue-600 border-b border-blue-700 shrink-0">
          <span className="text-[11px] font-semibold text-blue-100 uppercase tracking-wide">Select</span>
          <button
            onMouseDown={e => { e.preventDefault(); onCloseRef.current(); }}
            className="w-6 h-6 rounded-md flex items-center justify-center bg-red-500 hover:bg-red-600 text-white transition-colors shadow-sm"
          >
            <X size={12}/>
          </button>
        </div>
        <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>
          {children}
        </div>
      </div>
    </>,
    document.body
  );
}

// ─── PickerCol — now with + Add Custom row ────────────────────────────────────
function PickerCol({ label, items, selected, onSelect, highlight, onAddCustom }) {
  const [q, setQ]               = useState("");
  const [customVal, setCustomVal] = useState("");
  const filtered = items.filter(i => i.toLowerCase().includes(q.toLowerCase()));

  const commitCustom = () => {
    const v = customVal.trim();
    if (!v) return;
    onAddCustom?.(v);
    onSelect(v);
    setCustomVal("");
  };

  return (
    <div
      className={`flex flex-col border-r border-slate-200 last:border-r-0 ${highlight ? "bg-blue-50/40" : ""}`}
      style={{ minWidth: 120, flex: 1, minHeight: 0, overflow: "hidden" }}
    >
      {/* header */}
      <div className={`px-3 py-2 border-b border-slate-200 shrink-0 ${highlight ? "bg-blue-600 text-white" : "bg-slate-50"}`}>
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${highlight ? "text-white" : "text-slate-500"}`}>{label}</p>
        <div className={`flex items-center gap-1 mt-1 rounded px-1.5 py-0.5 ${highlight ? "bg-blue-700" : "bg-white border border-slate-200"}`}>
          <SearchIcon />
          <input
            value={q} onChange={e => setQ(e.target.value)}
            placeholder="Search..."
            className={`text-xs outline-none w-full ${highlight ? "bg-transparent text-white placeholder:text-blue-200" : "text-slate-700"}`}
          />
        </div>
      </div>

      {/* list — flex-1 fills all remaining height */}
      <div className="overflow-y-auto" style={{ flex: 1, minHeight: 0, overscrollBehavior: "contain" }}>
        {filtered.length === 0 && <p className="text-xs text-slate-400 px-3 py-2">No results</p>}
        {filtered.map(item => (
          <button
            key={item}
            type="button"
            onMouseDown={e => { e.preventDefault(); onSelect(item); }}
            className={`w-full text-left px-3 py-[7px] text-xs border-b border-slate-50 last:border-b-0 capitalize transition-colors flex items-center justify-between gap-1
              ${selected === item ? "bg-blue-100 text-blue-700 font-semibold" : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"}`}
          >
            <span>{item}</span>
            {selected === item && <CheckIcon />}
          </button>
        ))}
      </div>

      {/* Add custom row — always pinned at bottom */}
      {onAddCustom && (
        <div className="flex items-center gap-1 px-2 py-1.5 border-t border-slate-100 bg-slate-50 shrink-0">
          <input
            value={customVal}
            onChange={e => setCustomVal(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commitCustom(); } }}
            placeholder={`Add new…`}
            className="flex-1 h-7 min-w-0 border border-dashed border-blue-300 rounded-md px-2 text-[11px] outline-none focus:border-blue-500 bg-white text-slate-700 placeholder:text-slate-400"
          />
          <button
            type="button"
            onMouseDown={e => { e.preventDefault(); commitCustom(); }}
            disabled={!customVal.trim()}
            className="h-7 px-2 text-[11px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md flex items-center gap-0.5 transition-colors shrink-0 font-medium"
          >
            <PlusIcon /> Add
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Complaint inline panel ───────────────────────────────────────────────────
function ComplaintInlinePanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Complaint"  items={lists.complaint}  selected={row.complaint}  onSelect={v => onSelect("complaint", v)}  highlight onAddCustom={v => onAddToList("complaint", v.toUpperCase())} />
        <PickerCol label="Frequency"  items={lists.frequency}  selected={row.frequency}  onSelect={v => onSelect("frequency", v)}  onAddCustom={v => onAddToList("frequency", v)} />
        <PickerCol label="Severity"   items={lists.severity}   selected={row.severity}   onSelect={v => onSelect("severity", v)}   onAddCustom={v => onAddToList("severity", v)} />
        <PickerCol label="Duration"   items={lists.duration}   selected={row.duration}   onSelect={v => onSelect("duration", v)}   onAddCustom={v => onAddToList("duration", v)} />
      </div>
    </AnchoredFullPanel>
  );
}

// ─── Diagnosis inline panel ───────────────────────────────────────────────────
function DiagnosisInlinePanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Diagnosis"  items={lists.diagnosis}  selected={row.diagnosis} onSelect={v => onSelect("diagnosis", v)} highlight onAddCustom={v => onAddToList("diagnosis", v.toUpperCase())} />
        <PickerCol label="Duration"   items={lists.diagDur}    selected={row.duration}  onSelect={v => onSelect("duration", v)}  onAddCustom={v => onAddToList("diagDur", v)} />
      </div>
    </AnchoredFullPanel>
  );
}

// ─── Medicine inline panel ────────────────────────────────────────────────────
function MedicineInlinePanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Medicine"   items={lists.medicine}   selected={row.medicine}   onSelect={v => onSelect("medicine", v)}  highlight onAddCustom={v => onAddToList("medicine", v.toUpperCase())} />
        <PickerCol label="Dose"       items={lists.dose}       selected={row.dose}        onSelect={v => onSelect("dose", v)}      onAddCustom={v => onAddToList("dose", v)} />
        <PickerCol label="When"       items={lists.when}       selected={row.when}        onSelect={v => onSelect("when", v)}      onAddCustom={v => onAddToList("when", v)} />
        <PickerCol label="Frequency"  items={lists.medFreq}    selected={row.frequency}   onSelect={v => onSelect("frequency", v)} onAddCustom={v => onAddToList("medFreq", v)} />
        <PickerCol label="Duration"   items={lists.medDur}     selected={row.duration}    onSelect={v => onSelect("duration", v)}  onAddCustom={v => onAddToList("medDur", v)} />
      </div>
    </AnchoredFullPanel>
  );
}

// ─── Add Row Modal ─────────────────────────────────────────────────────────────
function AddRowModal({ title, columns, onAdd, onClose, onAddToList }) {
  const [draft, setDraft] = useState(() => {
    const d = {};
    columns.forEach(c => { d[c.key] = ""; });
    return d;
  });
  const [customVals, setCustomVals] = useState(() => {
    const d = {};
    columns.forEach(c => { d[c.key] = ""; });
    return d;
  });

  const set = (k, v) => setDraft(p => ({ ...p, [k]: v }));
  const setCustom = (k, v) => setCustomVals(p => ({ ...p, [k]: v }));

  const commitCustom = (col) => {
    const v = customVals[col.key].trim();
    if (!v) return;
    const finalVal = col.uppercase !== false ? v.toUpperCase() : v;
    onAddToList?.(col.listKey, finalVal);
    set(col.key, finalVal);
    setCustom(col.key, "");
  };

  const canAdd = columns.some(c => draft[c.key]);

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:rounded-2xl shadow-2xl z-10 overflow-hidden" style={{ maxWidth: 860 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white"><PlusIcon /></div>
            <h3 className="text-sm font-semibold text-slate-800">Add {title}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors"><XIcon /></button>
        </div>

        {/* Column pickers */}
        <div className="flex overflow-x-auto" style={{ maxHeight: 340 }}>
          {columns.map((col, ci) => (
            <div key={col.key} className={`flex flex-col border-r border-slate-200 last:border-r-0 ${ci === 0 ? "bg-blue-50/30" : ""}`} style={{ minWidth: 150, flex: 1 }}>
              <div className={`px-3 py-2 border-b border-slate-200 sticky top-0 ${ci === 0 ? "bg-blue-600 text-white" : "bg-slate-50"}`}>
                <p className={`text-[11px] font-semibold uppercase tracking-wide ${ci === 0 ? "text-white" : "text-slate-500"}`}>{col.label}</p>
                {draft[col.key] && (
                  <p className={`text-[11px] mt-0.5 truncate font-medium ${ci === 0 ? "text-blue-200" : "text-blue-600"}`}>✓ {draft[col.key]}</p>
                )}
              </div>
              <div className="overflow-y-auto flex-1">
                {col.items.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => set(col.key, draft[col.key] === item ? "" : item)}
                    className={`w-full text-left px-3 py-2 text-xs border-b border-slate-50 last:border-b-0 capitalize transition-colors flex items-center justify-between gap-1
                      ${draft[col.key] === item ? "bg-blue-100 text-blue-700 font-semibold" : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"}`}
                  >
                    <span>{item}</span>
                    {draft[col.key] === item && <CheckIcon />}
                  </button>
                ))}
              </div>
              {/* Add custom row inside modal */}
              <div className="flex items-center gap-1 px-2 py-1.5 border-t border-slate-100 bg-slate-50 sticky bottom-0">
                <input
                  value={customVals[col.key]}
                  onChange={e => setCustom(col.key, e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commitCustom(col); } }}
                  placeholder="Add new…"
                  className="flex-1 h-7 min-w-0 border border-dashed border-blue-300 rounded-md px-2 text-[11px] outline-none focus:border-blue-500 bg-white text-slate-700 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => commitCustom(col)}
                  disabled={!customVals[col.key].trim()}
                  className="h-7 px-2 text-[11px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md flex items-center gap-0.5 transition-colors shrink-0 font-medium"
                >
                  <PlusIcon /> Add
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Selected summary */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex flex-wrap gap-2 items-center">
          {columns.map(col => draft[col.key] ? (
            <span key={col.key} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-600 text-white font-medium">
              <span className="opacity-70">{col.label}:</span> {draft[col.key]}
              <button onClick={() => set(col.key, "")} className="ml-0.5 opacity-70 hover:opacity-100"><XIcon /></button>
            </span>
          ) : null)}
          {!canAdd && <span className="text-xs text-slate-400">Select at least one field</span>}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-200">
          <button onClick={onClose} className="h-9 px-4 text-sm border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50">Cancel</button>
          <button
            onClick={() => { if (canAdd) { onAdd(draft); onClose(); } }}
            disabled={!canAdd}
            className="h-9 px-5 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl font-medium flex items-center gap-1.5 transition-colors"
          >
            <PlusIcon /> Add Row
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Save Template Modal ──────────────────────────────────────────────────────
function SaveTemplateModal({ section, data, onSave, onClose }) {
  const [name, setName] = useState("");
  const inputRef = useRef(null);
  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 50); }, []);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ id: uid(), name: name.trim(), data, createdAt: new Date().toLocaleDateString() });
    onClose();
  };

  const previewItems = Array.isArray(data)
    ? data.filter(r => Object.entries(r).some(([k, v]) => k !== "id" && k !== "date" && v))
    : null;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 z-10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><SaveIcon /></div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Save Template</h3>
            <p className="text-xs text-slate-400">{section} · {Array.isArray(data) ? previewItems.length : 1} item(s)</p>
          </div>
          <button onClick={onClose} className="ml-auto text-slate-300 hover:text-slate-600"><XIcon /></button>
        </div>

        {previewItems && previewItems.length > 0 && (
          <div className="bg-slate-50 rounded-xl p-3 mb-4 max-h-28 overflow-y-auto">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1.5">Preview</p>
            {previewItems.map((r, i) => {
              const main = r.complaint || r.diagnosis || r.medicine || "—";
              const details = [r.frequency, r.severity, r.duration, r.dose, r.when].filter(Boolean);
              return (
                <div key={i} className="text-xs text-slate-600 leading-5">
                  <span className="font-medium">{main}</span>
                  {details.length > 0 && <span className="text-slate-400"> · {details.join(", ")}</span>}
                </div>
              );
            })}
          </div>
        )}
        {!Array.isArray(data) && (
          <div className="bg-slate-50 rounded-xl p-3 mb-4 max-h-20 overflow-y-auto">
            <p className="text-xs text-slate-600 leading-relaxed">{String(data).slice(0, 200)}{String(data).length > 200 ? "…" : ""}</p>
          </div>
        )}

        <label className="text-xs font-medium text-slate-600 block mb-1.5">Template Name <span className="text-red-400">*</span></label>
        <input
          ref={inputRef}
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSave()}
          placeholder="e.g. Fever Protocol, Diabetic Follow-up..."
          className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 mb-4"
        />

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="h-9 px-4 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={!name.trim()}
            className="h-9 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors">
            <SaveIcon /><span>Save</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Templates Dropdown ───────────────────────────────────────────────────────
function TemplatesDropdown({ anchorEl, templates, onLoad, onDelete, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({});

  useEffect(() => {
    if (!anchorEl) return;
    const r = anchorEl.getBoundingClientRect();
    const right = window.innerWidth - r.right;
    setPos({ position:"fixed", top: r.bottom + 4, right, zIndex: 200000, minWidth: 220 });
  }, [anchorEl]);

  useEffect(() => {
    const fn = (e) => {
      if (ref.current && !ref.current.contains(e.target) && anchorEl && !anchorEl.contains(e.target)) onClose();
    };
    setTimeout(() => document.addEventListener("mousedown", fn), 0);
    return () => document.removeEventListener("mousedown", fn);
  }, [anchorEl, onClose]);

  return ReactDOM.createPortal(
    <div ref={ref} style={pos} className="bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50">
        <span className="text-xs font-semibold text-slate-600">Saved Templates</span>
        <span className="text-xs text-slate-400">{templates.length}</span>
      </div>
      {templates.length === 0 ? (
        <div className="px-4 py-5 text-center">
          <p className="text-xs text-slate-400">No templates yet</p>
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto">
          {templates.map(t => (
            <div key={t.id} className="flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 border-b border-slate-50 last:border-b-0 group">
              <button onMouseDown={e => { e.preventDefault(); onLoad(t); onClose(); }} className="flex-1 text-left">
                <p className="text-sm font-medium text-slate-700">{t.name}</p>
                <p className="text-xs text-slate-400">{t.createdAt}</p>
              </button>
              <button onMouseDown={e => { e.preventDefault(); onDelete(t.id); }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 hover:text-red-500 text-slate-400 transition-all">
                <TrashIcon />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}

// ─── Rich Text Advice Editor ──────────────────────────────────────────────────
function AdviceEditor({ value, onChange }) {
  const ref        = useRef(null);
  const skipUpdate = useRef(false);

  // Sync external value changes (e.g. template load) into the DOM
  useEffect(() => {
    if (ref.current && !skipUpdate.current) {
      if (ref.current.innerHTML !== (value || "")) {
        ref.current.innerHTML = value || "";
      }
    }
    skipUpdate.current = false;
  }, [value]);

  const exec = (cmd) => {
    ref.current?.focus();
    document.execCommand(cmd, false, null);
    skipUpdate.current = true;
    onChange(ref.current?.innerHTML || "");
  };

  const handleInput = () => {
    skipUpdate.current = true;
    onChange(ref.current?.innerHTML || "");
  };

  const tools = [
    { icon: <Bold size={13} />,         cmd: "bold",                 title: "Bold (Ctrl+B)"       },
    { icon: <Italic size={13} />,       cmd: "italic",               title: "Italic (Ctrl+I)"     },
    { icon: <Underline size={13} />,    cmd: "underline",            title: "Underline (Ctrl+U)"  },
    { sep: true },
    { icon: <List size={13} />,         cmd: "insertUnorderedList",  title: "Bullet list"         },
    { icon: <ListOrdered size={13} />,  cmd: "insertOrderedList",    title: "Numbered list"       },
    { sep: true },
    { icon: <RotateCcw size={13} />,    cmd: "removeFormat",         title: "Clear formatting"    },
  ];

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-50 transition-all">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-slate-100 bg-slate-50 flex-wrap">
        {tools.map((t, i) => t.sep
          ? <div key={i} className="w-px h-4 bg-slate-200 mx-1" />
          : (
            <button key={t.cmd} type="button"
              onMouseDown={e => { e.preventDefault(); exec(t.cmd); }}
              title={t.title}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors">
              {t.icon}
            </button>
          )
        )}
      </div>
      {/* Editable area */}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder="Enter advice for patient..."
        className="min-h-[90px] px-3 py-2.5 text-sm text-slate-700 outline-none leading-relaxed [&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5 [&_b]:font-bold [&_i]:italic [&_u]:underline empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400"
      />
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, templates, onSaveTemplate, onLoadTemplate, onDeleteTemplate, onAddRow }) {
  const [showTemplatesDD, setShowTemplatesDD] = useState(false);
  const [showSaveModal,   setShowSaveModal]   = useState(false);
  const templatesBtn = useRef(null);

  return (
    <>
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <button className="text-xs text-slate-400 hover:text-blue-600 transition-colors whitespace-nowrap">← Load Previous</button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {onAddRow && (
            <button onClick={onAddRow}
              className="h-7 px-2.5 text-xs border border-dashed border-blue-400 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-1 transition-colors">
              <PlusIcon /> Add Row
            </button>
          )}
          <button onClick={() => setShowSaveModal(true)}
            className="h-7 px-2.5 text-xs border border-slate-200 rounded-lg text-slate-500 hover:text-blue-600 hover:border-blue-300 flex items-center gap-1 transition-colors">
            <SaveIcon /> Save Template
          </button>
          <button ref={templatesBtn} onClick={() => setShowTemplatesDD(p => !p)}
            className={`h-7 px-2.5 text-xs border rounded-lg flex items-center gap-1 transition-colors ${showTemplatesDD ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
            Templates <ChevronDown />
            {templates.length > 0 && (
              <span className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${showTemplatesDD ? "bg-white text-blue-600" : "bg-blue-600 text-white"}`}>
                {templates.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {showSaveModal && (
        <SaveTemplateModal
          section={title}
          data={onSaveTemplate()}
          onSave={(t) => { onSaveTemplate(t); setShowSaveModal(false); }}
          onClose={() => setShowSaveModal(false)}
        />
      )}
      {showTemplatesDD && (
        <TemplatesDropdown
          anchorEl={templatesBtn.current}
          templates={templates}
          onLoad={onLoadTemplate}
          onDelete={onDeleteTemplate}
          onClose={() => setShowTemplatesDD(false)}
        />
      )}
    </>
  );
}

// ─── Edit Patient Modal ───────────────────────────────────────────────────────
function EditPatientModal({ patient, onClose, onSave }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name:     patient?.name     || "",
    phone:    patient?.phone    || "",
    gender:   patient?.gender   || "",
    age:      patient?.age      || "",
    age_unit: patient?.age_unit || "Years",
    city:     patient?.city     || "",
    address:  patient?.address  || "",
    pin:      patient?.pin      || "",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) { setError("Name and phone are required."); return; }
    setSaving(true);
    setError("");
    try {
      const res = await api.updatePatient(patient.id, form);
      if (res.status) {
        toast.show("Patient updated.", "success");
        onSave({ ...patient, ...form });
        onClose();
      } else {
        setError(res.message || "Failed to update.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Edit Patient Details</h3>
            <p className="text-xs text-slate-400 mt-0.5">Update information for {patient?.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setForm(f => ({
              ...f,
              name: "Aman Sharma", phone: "9876543212",
              gender: "M", age: "28", age_unit: "Years",
              city: "Guwahati", address: "123, Main Street", pin: "781001",
            }))} />
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
              <XIcon />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3.5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name *</label>
              <input value={form.name} onChange={e => set("name", e.target.value)}
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone *</label>
              <input value={form.phone} onChange={e => set("phone", e.target.value)} type="tel"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
              <div className="flex gap-1.5">
                {["M", "F", "Other"].map(g => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`flex-1 h-10 text-xs rounded-xl border font-medium transition-all ${form.gender === g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Age</label>
              <div className="flex gap-1.5">
                <input value={form.age} onChange={e => set("age", e.target.value)} type="number" min="0" placeholder="Age"
                  className="w-16 h-10 border border-slate-200 rounded-xl px-2.5 text-sm outline-none focus:border-blue-400" />
                <select value={form.age_unit} onChange={e => set("age_unit", e.target.value)}
                  className="flex-1 h-10 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 bg-white text-slate-700">
                  {["Years", "Months", "Days"].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
              <input value={form.city} onChange={e => set("city", e.target.value)}
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
              <input value={form.pin} onChange={e => set("pin", e.target.value)} type="number"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
            <input value={form.address} onChange={e => set("address", e.target.value)}
              className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400" />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save Changes"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Past Visits Section (dynamic) ───────────────────────────────────────────
function PastVisitsSection({ patientId }) {
  const [visits,    setVisits]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [collapsed, setCollapsed] = useState({});

  useEffect(() => {
    if (!patientId) { setLoading(false); return; }
    setLoading(true);
    api.getConsultations(patientId)
      .then(res => { if (res.status) setVisits(res.data || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [patientId]);

  const toggle = id => setCollapsed(p => ({ ...p, [id]: !p[id] }));

  const fmtDate = (ds) => {
    if (!ds) return { display: "—", day: "—", month: "—" };
    const d   = new Date(ds);
    const MO  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return {
      display: `${String(d.getDate()).padStart(2,"0")}-${MO[d.getMonth()]}-${d.getFullYear()}`,
      day:     String(d.getDate()).padStart(2,"0"),
      month:   MO[d.getMonth()],
    };
  };

  if (loading) return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 flex items-center justify-center">
      <Loader2 size={20} className="animate-spin text-blue-500 mr-2" />
      <span className="text-xs text-slate-400">Loading visit history…</span>
    </div>
  );

  if (!visits.length) return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
      <h2 className="text-sm font-semibold text-slate-800 mb-1">Past Visits</h2>
      <p className="text-xs text-slate-400">No previous visits recorded for this patient.</p>
    </div>
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-800">Past Visits</h2>
        <span className="text-xs text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
          {visits.length} visit{visits.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div>
        {visits.map((visit, idx) => {
          const { display, day, month } = fmtDate(visit.consultation_date);
          const vitals = [
            visit.height    && `Height ${visit.height} cm`,
            visit.weight    && `Weight ${visit.weight} kg`,
            (visit.bp_systolic || visit.bp_diastolic) && `BP ${visit.bp_systolic ?? "?"}/${visit.bp_diastolic ?? "?"} mmHg`,
            visit.pulse     && `Pulse ${visit.pulse} bpm`,
            visit.temperature && `Temp ${visit.temperature}°F`,
          ].filter(Boolean);
          const complaints = (visit.complaints || []).filter(c => c.complaint);
          const diagnoses  = (visit.diagnoses  || []).filter(d => d.diagnosis);
          const medicines  = (visit.medicines  || []).filter(m => m.medicine);
          const tests      = Array.isArray(visit.tests) ? visit.tests : [];

          return (
            <div key={visit.id} className={`flex ${idx !== visits.length - 1 ? "border-b border-slate-100" : ""}`}>

              {/* Date strip */}
              <div className="w-[56px] shrink-0 flex flex-col items-center pt-3 pb-2 border-r border-slate-100 bg-slate-50/60">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center shadow-sm shadow-blue-200">
                  <span className="text-sm font-bold leading-none">{day}</span>
                  <span className="text-[9px] font-medium opacity-80 mt-0.5 leading-none">{month}</span>
                </div>
                {idx < visits.length - 1 && <div className="w-px flex-1 bg-slate-200 mt-2 min-h-[20px]" />}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">{display}</span>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">By: {visit.doctor_name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button className="h-6 px-2 text-[11px] border border-slate-200 rounded-md text-slate-500 hover:bg-white hover:border-slate-400 flex items-center gap-1 transition-colors">
                      <Printer size={9} /> Print
                    </button>
                    <button onClick={() => toggle(visit.id)}
                      className="h-6 w-6 border border-slate-200 rounded-md text-slate-400 hover:bg-white flex items-center justify-center transition-colors ml-0.5">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        style={{ transform: collapsed[visit.id] ? "rotate(-90deg)" : "none", transition: "transform 0.2s" }}>
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {!collapsed[visit.id] && (
                  <div className="px-4 py-3 space-y-3">

                    {vitals.length > 0 && (
                      <div className="flex flex-wrap items-center gap-y-1 text-xs">
                        <span className="font-semibold text-slate-600 mr-2">Vitals:</span>
                        {vitals.map((v, i) => (
                          <span key={i} className="flex items-center text-slate-600">
                            {i > 0 && <span className="text-slate-300 mx-2">|</span>}
                            {v}
                          </span>
                        ))}
                      </div>
                    )}

                    {complaints.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1">Chief Complaints:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {complaints.map((c, i) => (
                            <span key={i} className="text-[11px] px-2 py-0.5 bg-orange-50 text-orange-700 border border-orange-100 rounded-md">{c.complaint}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {diagnoses.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1.5">Diagnosis:</p>
                        <div className="border border-slate-100 rounded-lg overflow-hidden">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-100">
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-8">#</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400">Diagnosis</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-28">Duration</th>
                              </tr>
                            </thead>
                            <tbody>
                              {diagnoses.map((d, i) => (
                                <tr key={i} className="border-b border-slate-50 last:border-b-0">
                                  <td className="py-1.5 px-3 text-slate-400">{i + 1}</td>
                                  <td className="py-1.5 px-3 font-medium text-slate-700">{d.diagnosis}</td>
                                  <td className="py-1.5 px-3 text-slate-500">{d.duration || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {medicines.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1.5">Rx:</p>
                        <div className="border border-slate-100 rounded-lg overflow-hidden overflow-x-auto">
                          <table className="w-full text-xs" style={{ minWidth: 480 }}>
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-100">
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400">Medicine</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-20">Dose</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-28">Timing</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-20">Freq</th>
                                <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-24">Duration</th>
                              </tr>
                            </thead>
                            <tbody>
                              {medicines.map((m, i) => (
                                <tr key={i} className="border-b border-slate-50 last:border-b-0">
                                  <td className="py-1.5 px-3 font-medium text-slate-700">{m.medicine}</td>
                                  <td className="py-1.5 px-3 text-slate-600">{m.dose || "—"}</td>
                                  <td className="py-1.5 px-3 text-slate-600">{m.timing || "—"}</td>
                                  <td className="py-1.5 px-3 text-slate-600">{m.frequency || "—"}</td>
                                  <td className="py-1.5 px-3 text-slate-500">{m.duration || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {visit.advice && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1">Advice:</p>
                        <div className="text-xs text-slate-600 leading-[1.6] [&_ul]:list-disc [&_ul]:ml-4 [&_ol]:list-decimal [&_ol]:ml-4 [&_b]:font-bold [&_i]:italic [&_u]:underline"
                          dangerouslySetInnerHTML={{ __html: visit.advice }} />
                      </div>
                    )}

                    {tests.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1">Tests Requested:</p>
                        <p className="text-xs text-slate-600">{tests.join(", ")}</p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Preview helpers ─────────────────────────────────────────────────────────
function PreviewSection({ title, children }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{title}</p>
      {children}
    </div>
  );
}

function PreviewModal({ onClose, data, drName, clName, user }) {
  const {
    vitals, pastHistoryItems, complaints, diagnoses,
    medicines, advice, diet, selectedTests,
    nextVisitCount, nextVisitUnit, nextVisitDate,
  } = data;

  const hasVitals        = Object.values(vitals).some(v => v);
  const filledComplaints = complaints.filter(r => r.complaint);
  const filledDiagnoses  = diagnoses.filter(r => r.diagnosis);
  const filledMedicines  = medicines.filter(r => r.medicine);
  const nextVisitText    = nextVisitDate
    ? `On ${new Date(nextVisitDate).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" })}`
    : nextVisitCount ? `In ${nextVisitCount} ${nextVisitUnit}` : null;

  const isEmpty = !hasVitals && !pastHistoryItems.length && !filledComplaints.length
    && !filledDiagnoses.length && !filledMedicines.length && !advice && !diet && !selectedTests.length;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col z-10">

        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50 shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Consultation Preview</h2>
            <p className="text-xs text-slate-400 mt-0.5">{new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})} · {drName}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="h-8 px-3 text-xs border border-slate-200 rounded-lg flex items-center gap-1.5 text-slate-600 hover:bg-white transition-colors">
              <Printer size={12} /> Print
            </button>
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-white transition-colors">
              <XIcon />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">

          {/* Clinic header */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">{clName}</p>
              <p className="text-xs text-slate-500">{drName}{user?.specialization ? ` · ${user.specialization}` : ""}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-xs font-semibold text-slate-700">22 May 2026</p>
              <p className="text-xs text-slate-400">Consultation Note</p>
            </div>
          </div>

          {isEmpty && (
            <div className="py-10 text-center text-slate-400">
              <p className="text-sm">Nothing to preview yet.</p>
              <p className="text-xs mt-1">Fill in the consultation form and try again.</p>
            </div>
          )}

          {/* Vitals */}
          {hasVitals && (
            <PreviewSection title="Vitals">
              <div className="flex flex-wrap gap-2">
                {[
                  vitals.height && `Height: ${vitals.height} cm`,
                  vitals.weight && `Weight: ${vitals.weight} kg`,
                  vitals.pulse  && `Pulse: ${vitals.pulse} bpm`,
                  (vitals.bpS || vitals.bpD) && `BP: ${vitals.bpS}/${vitals.bpD} mmHg`,
                  vitals.temp   && `Temp: ${vitals.temp}°F`,
                ].filter(Boolean).map((v, i) => (
                  <span key={i} className="text-xs text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">{v}</span>
                ))}
              </div>
            </PreviewSection>
          )}

          {/* Past History */}
          {pastHistoryItems.length > 0 && (
            <PreviewSection title="Past History">
              <div className="flex flex-wrap gap-1.5">
                {pastHistoryItems.map((item, i) => (
                  <span key={i} className="text-xs px-2.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-full">{item}</span>
                ))}
              </div>
            </PreviewSection>
          )}

          {/* Complaints */}
          {filledComplaints.length > 0 && (
            <PreviewSection title="Chief Complaints">
              <div className="space-y-1">
                {filledComplaints.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-500 text-[10px] flex items-center justify-center font-bold shrink-0">{i + 1}</span>
                    <span className="font-medium text-slate-700">{r.complaint}</span>
                    {[r.frequency, r.severity, r.duration].filter(Boolean).map((v, j) => (
                      <span key={j} className="text-slate-400">· {v}</span>
                    ))}
                  </div>
                ))}
              </div>
            </PreviewSection>
          )}

          {/* Diagnosis */}
          {filledDiagnoses.length > 0 && (
            <PreviewSection title="Diagnosis">
              <div className="border border-slate-100 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-7">#</th>
                      <th className="text-left py-1.5 px-3 font-medium text-slate-400">Diagnosis</th>
                      <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-28">Duration</th>
                      <th className="text-left py-1.5 px-3 font-medium text-slate-400 w-28">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filledDiagnoses.map((r, i) => (
                      <tr key={i} className="border-b border-slate-50 last:border-b-0">
                        <td className="py-1.5 px-3 text-slate-400">{i + 1}</td>
                        <td className="py-1.5 px-3 font-semibold text-slate-700 uppercase">{r.diagnosis}</td>
                        <td className="py-1.5 px-3 text-slate-500">{r.duration || "—"}</td>
                        <td className="py-1.5 px-3 text-slate-500">{r.date || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PreviewSection>
          )}

          {/* Rx */}
          {filledMedicines.length > 0 && (
            <PreviewSection title="Rx">
              <div className="border border-slate-100 rounded-lg overflow-hidden overflow-x-auto">
                <table className="w-full text-xs" style={{ minWidth: 460 }}>
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {["#","Medicine","Dose","When","Frequency","Duration"].map(h => (
                        <th key={h} className="text-left py-1.5 px-3 font-medium text-slate-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filledMedicines.map((r, i) => (
                      <tr key={i} className="border-b border-slate-50 last:border-b-0">
                        <td className="py-1.5 px-3 text-slate-400">{i + 1}</td>
                        <td className="py-1.5 px-3 font-medium text-slate-700">{r.medicine}</td>
                        <td className="py-1.5 px-3 text-slate-600">{r.dose}</td>
                        <td className="py-1.5 px-3 text-slate-600">{r.when}</td>
                        <td className="py-1.5 px-3 text-slate-600">{r.frequency}</td>
                        <td className="py-1.5 px-3 text-slate-500">{r.duration || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filledMedicines.some(r => r.notes) && (
                <div className="mt-2 space-y-0.5">
                  {filledMedicines.filter(r => r.notes).map((r, i) => (
                    <p key={i} className="text-xs text-slate-500 italic">* {r.medicine}: {r.notes}</p>
                  ))}
                </div>
              )}
            </PreviewSection>
          )}

          {/* Advice */}
          {advice && (
            <PreviewSection title="Advice">
              <div className="text-xs text-slate-700 leading-[1.75] [&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5 [&_b]:font-bold [&_i]:italic [&_u]:underline"
                dangerouslySetInnerHTML={{ __html: advice }} />
            </PreviewSection>
          )}
          {/* Diet & Exercise */}
          {diet && (
            <PreviewSection title="Diet & Exercise">
              <div className="text-xs text-slate-700 leading-[1.75] [&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5 [&_b]:font-bold [&_i]:italic [&_u]:underline"
                dangerouslySetInnerHTML={{ __html: diet }} />
            </PreviewSection>
          )}

          {/* Tests */}
          {selectedTests.length > 0 && (
            <PreviewSection title="Tests Requested">
              <div className="flex flex-wrap gap-1.5">
                {selectedTests.map((t, i) => (
                  <span key={i} className="text-xs px-2.5 py-0.5 bg-purple-50 border border-purple-100 text-purple-700 rounded-full">{t}</span>
                ))}
              </div>
            </PreviewSection>
          )}

          {/* Next Visit */}
          {nextVisitText && (
            <PreviewSection title="Next Visit">
              <p className="text-xs font-semibold text-blue-600">{nextVisitText}</p>
            </PreviewSection>
          )}

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50 shrink-0">
          <p className="text-xs text-slate-400">Preview only · unsaved</p>
          <button onClick={onClose} className="h-8 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium transition-colors">Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const greenInput = "w-full h-[34px] border border-green-300 bg-green-50 rounded-lg px-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-200 cursor-pointer";
const plainInput = "w-full h-[34px] border border-slate-200 bg-white rounded-lg px-2 text-sm outline-none cursor-pointer focus:border-blue-400 focus:ring-1 focus:ring-blue-100 capitalize";
const TH = ({ w, children }) => <th className={`pb-2 font-medium text-slate-400 text-xs text-left border-b border-slate-100 pr-2 whitespace-nowrap ${w||""}`}>{children}</th>;
const TD = ({ children, center }) => <td className={`py-1 pr-2 align-middle ${center?"text-center":""}`}>{children}</td>;

// ─── Inline Patient Search Panel ─────────────────────────────────────────────
function PatientSearchPanel({ onSelect }) {
  const [q, setQ]           = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const v = q.trim();
    if (v.length < 2) { setResults([]); return; }
    setLoading(true);
    const t = setTimeout(() => {
      api.getPatients(v)
        .then(res => setResults(res.status && res.data?.length ? res.data.slice(0, 6) : []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4 animate-fade-in">
      <h2 className="text-sm font-semibold text-slate-800 mb-3">Link Patient</h2>
      <div className="relative mb-3">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        {loading && <Loader2 size={13} className="animate-spin absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />}
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search patient by name or phone…"
          className="w-full h-10 pl-9 pr-4 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
        />
      </div>
      {results.length > 0 && (
        <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-50 animate-scale-in">
          {results.map(pt => (
            <button
              key={pt.id}
              type="button"
              onClick={() => onSelect(pt)}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-blue-50 transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {(pt.name?.[0] || "P").toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{pt.name}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <Phone size={10}/>{pt.phone}{pt.gender ? ` · ${pt.gender}` : ""}{pt.age ? ` · ${pt.age} ${pt.age_unit||"yrs"}` : ""}
                </p>
              </div>
              <span className="text-xs text-blue-600 font-medium shrink-0">Select →</span>
            </button>
          ))}
        </div>
      )}
      {q.length >= 2 && !loading && results.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-3">No patients found for "{q}"</p>
      )}
      {q.length < 2 && (
        <p className="text-xs text-slate-400">Type at least 2 characters to search, or use "New Patient" in the top bar.</p>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AddAppointment() {
  const toast     = useToast();
  const location  = useLocation();
  const navigate  = useNavigate();

  // ── Master data from DB ───────────────────────────────────────────────────
  const master = useMasterData();

  const [complaintList,  setComplaintList]  = useState([]);
  const [frequencyList,  setFrequencyList]  = useState([]);
  const [severityList,   setSeverityList]   = useState([]);
  const [durationList,   setDurationList]   = useState(["__day","__week","__month","__year"]);
  const [diagnosisList,  setDiagnosisList]  = useState([]);
  const [diagDurList,    setDiagDurList]    = useState([]);
  const [medicineList,   setMedicineList]   = useState([]);
  const [doseList,       setDoseList]       = useState([]);
  const [whenList,       setWhenList]       = useState([]);
  const [medFreqList,    setMedFreqList]    = useState([]);
  const [medDurList,     setMedDurList]     = useState([]);
  const [allTests,       setAllTests]       = useState([]);
  const [adviceButtons,  setAdviceButtons]  = useState([]);
  const [pastHistoryList,setPastHistoryList] = useState([]);

  // Seed lists from master data once loaded
  useEffect(() => {
    if (!master.ready) return;
    setComplaintList(master.complaints);
    setFrequencyList(master.frequencies);
    setSeverityList(master.severities);
    setDiagnosisList(master.diagnoses);
    setDiagDurList(master.diagDurations);
    setMedicineList(master.medicines);
    setDoseList(master.doses);
    setWhenList(master.whens);
    setMedFreqList(master.medFreqs);
    setMedDurList(master.medDurations);
    setAllTests(master.tests);
    setAdviceButtons(master.adviceButtons);
    setPastHistoryList(master.pastHistory);
  }, [master.ready]);

  // Helper: add to local list + persist to DB
  const addToList = useCallback((listKey, value) => {
    const apiTypeMap = {
      complaint: "complaint", frequency: "frequency", severity: "severity",
      diagnosis: "diagnosis", diagDur:   "diag_duration",
      medicine:  "medicine",  dose:      "dose", when: "when",
      medFreq:   "med_frequency", medDur: "med_duration",
    };
    const setters = {
      complaint: setComplaintList, frequency: setFrequencyList, severity: setSeverityList,
      duration:  setDurationList,  diagnosis: setDiagnosisList, diagDur:  setDiagDurList,
      medicine:  setMedicineList,  dose:      setDoseList,      when:     setWhenList,
      medFreq:   setMedFreqList,   medDur:    setMedDurList,
    };
    setters[listKey]?.(prev => prev.includes(value) ? prev : [...prev, value]);
    const apiType = apiTypeMap[listKey];
    if (apiType) api.addMaster({ type: apiType, value }).catch(() => {});
  }, []);

  // ── Template persistence helpers ──────────────────────────────────────────
  const saveTemplateToAPI = useCallback((section, saved, setFn) => {
    setFn(p => [saved, ...p]);
    api.saveTemplate({ section, name: saved.name, data: saved.data })
      .then(res => {
        if (res?.status) setFn(p => p.map(t => t.id === saved.id ? { ...t, id: res.data.id } : t));
      }).catch(() => {});
  }, []);

  const deleteTemplateFromAPI = useCallback((id, setFn) => {
    setFn(p => p.filter(t => t.id !== id));
    if (Number.isInteger(id)) api.deleteTemplate(id).catch(() => {});
  }, []);

  // Load all templates once on mount
  useEffect(() => {
    const mapRow = r => ({
      id:        r.id,
      name:      r.name,
      data:      (() => { try { return JSON.parse(r.data); } catch { return r.data; } })(),
      createdAt: new Date(r.created_at).toLocaleDateString(),
    });
    Promise.all([
      api.getTemplates("complaint"),
      api.getTemplates("diagnosis"),
      api.getTemplates("medicine"),
      api.getTemplates("advice"),
      api.getTemplates("test"),
    ]).then(([c, d, m, a, t]) => {
      if (c?.status) setComplaintTemplates(c.data.map(mapRow));
      if (d?.status) setDiagnosisTemplates(d.data.map(mapRow));
      if (m?.status) setMedicineTemplates(m.data.map(mapRow));
      if (a?.status) setAdviceTemplates(a.data.map(mapRow));
      if (t?.status) setTestTemplates(t.data.map(mapRow));
    }).catch(() => {});
  }, []);

  // Bundle current lists for passing into panels
  const lists = { complaint: complaintList, frequency: frequencyList, severity: severityList, duration: durationList, diagnosis: diagnosisList, diagDur: diagDurList, medicine: medicineList, dose: doseList, when: whenList, medFreq: medFreqList, medDur: medDurList };

  // ── Vitals ─────────────────────────────────────────────────────────────────
  const [vitals, setVitals] = useState({ height:"", weight:"", pulse:"", bpS:"", bpD:"", temp:"" });
  const setV = (k, v) => setVitals(p => ({ ...p, [k]: v }));

  // ── Complaints ─────────────────────────────────────────────────────────────
  const [complaints, setComplaints]               = useState([emptyComplaint()]);
  const [activeComplaintRow, setActiveComplaintRow] = useState(null);
  const [complaintTemplates, setComplaintTemplates] = useState([]);
  const [showAddComplaint, setShowAddComplaint]     = useState(false);
  const complaintCardRef = useRef(null);

  const updateComplaint = (id, f, v) => setComplaints(p => p.map(r => r.id===id ? {...r,[f]:v} : r));
  const deleteComplaint = (id) => { setComplaints(p => { const x=p.filter(r=>r.id!==id); return x.length?x:[emptyComplaint()]; }); if(activeComplaintRow===id) setActiveComplaintRow(null); };

  const handleComplaintSelect = useCallback((field, val) => {
    if (!activeComplaintRow) return;
    setComplaints(p => {
      const u = p.map(r => r.id===activeComplaintRow ? {...r,[field]:val} : r);
      if (field==="complaint" && p[p.length-1].id===activeComplaintRow) return [...u, emptyComplaint()];
      return u;
    });
  }, [activeComplaintRow]);

  const activeComplaintRowData = complaints.find(r => r.id === activeComplaintRow);

  // ── Diagnosis ──────────────────────────────────────────────────────────────
  const [diagnoses, setDiagnoses]         = useState([emptyDiagnosis()]);
  const [activeDiagRow, setActiveDiagRow] = useState(null);
  const [diagnosisTemplates, setDiagnosisTemplates] = useState([]);
  const [showAddDiag, setShowAddDiag]     = useState(false);
  const diagCardRef = useRef(null);

  const updateDiagnosis = (id, f, v) => setDiagnoses(p => p.map(r => r.id===id ? {...r,[f]:v} : r));
  const deleteDiagnosis = (id) => { setDiagnoses(p => { const x=p.filter(r=>r.id!==id); return x.length?x:[emptyDiagnosis()]; }); if(activeDiagRow===id) setActiveDiagRow(null); };

  const handleDiagnosisSelect = useCallback((field, val) => {
    if (!activeDiagRow) return;
    setDiagnoses(p => {
      const u = p.map(r => r.id===activeDiagRow ? {...r,[field]:val} : r);
      if (field==="diagnosis" && p[p.length-1].id===activeDiagRow) return [...u, emptyDiagnosis()];
      return u;
    });
  }, [activeDiagRow]);

  const activeDiagRowData = diagnoses.find(r => r.id === activeDiagRow);

  // ── Medicines ──────────────────────────────────────────────────────────────
  const [medicines, setMedicines]         = useState([emptyMedicine()]);
  const [activeMedRow, setActiveMedRow]   = useState(null);
  const [medicineTemplates, setMedicineTemplates] = useState([]);
  const [showAddMed, setShowAddMed]       = useState(false);
  const medCardRef = useRef(null);

  const updateMedicine = (id, f, v) => setMedicines(p => p.map(r => r.id===id ? {...r,[f]:v} : r));
  const deleteMedicine = (id) => { setMedicines(p => { const x=p.filter(r=>r.id!==id); return x.length?x:[emptyMedicine()]; }); if(activeMedRow===id) setActiveMedRow(null); };

  const handleMedicineSelect = useCallback((field, val) => {
    if (!activeMedRow) return;
    setMedicines(p => {
      const u = p.map(r => r.id===activeMedRow ? {...r,[field]:val} : r);
      if (field==="medicine" && p[p.length-1].id===activeMedRow) return [...u, emptyMedicine()];
      return u;
    });
  }, [activeMedRow]);

  const activeMedRowData = medicines.find(r => r.id === activeMedRow);

  // ── Past History ───────────────────────────────────────────────────────────
  const [pastHistoryItems, setPastHistoryItems] = useState([]);
  const [showPastHistoryInput, setShowPastHistoryInput] = useState(false);
  const [pastHistoryDraft, setPastHistoryDraft] = useState("");
  const pastHistoryInputRef = useRef(null);

  const commitPastHistory = () => {
    const v = pastHistoryDraft.trim();
    if (!v) return;
    setPastHistoryItems(p => [...p, v]);
    if (!pastHistoryList.includes(v)) {
      setPastHistoryList(p => [...p, v]);
      api.addMaster({ type: "past_history", value: v }).catch(() => {});
    }
    setPastHistoryDraft("");
    setShowPastHistoryInput(false);
  };

  // ── Advice / Diet / Exercise ────────────────────────────────────────────────
  const [advice, setAdvice] = useState("");
  const [diet,   setDiet]   = useState("");
  const [adviceTemplates, setAdviceTemplates] = useState([]);
  const [dietTemplates,   setDietTemplates]   = useState([]);

  // ── Tests ──────────────────────────────────────────────────────────────────
  const [testQuery,     setTestQuery]     = useState("");
  const [selectedTests, setSelectedTests] = useState([]);
  const [testTemplates, setTestTemplates] = useState([]);
  const [newTestName,   setNewTestName]   = useState("");

  const toggleTest = (t) => setSelectedTests(p => p.includes(t) ? p.filter(x=>x!==t) : [...p, t]);
  const filteredTests = allTests.filter(t => t.toLowerCase().includes(testQuery.toLowerCase()));

  const commitAddTest = () => {
    const v = newTestName.trim().toUpperCase();
    if (!v) return;
    if (!allTests.includes(v)) {
      setAllTests(p => [...p, v]);
      api.addMaster({ type: "test", value: v }).catch(() => {});
    }
    if (!selectedTests.includes(v)) setSelectedTests(p => [...p, v]);
    setNewTestName("");
  };

  // ── Next Visit ─────────────────────────────────────────────────────────────
  const [nextVisitCount, setNextVisitCount] = useState("");
  const [nextVisitUnit,  setNextVisitUnit]  = useState("Days");
  const [nextVisitDate,  setNextVisitDate]  = useState("");

  // ── Consultation Date ─────────────────────────────────────────────────────
  const [consultationDate, setConsultationDate] = useState(new Date().toISOString().split("T")[0]);

  // ── Auth / doctor info ────────────────────────────────────────────────────
  const { user }   = useAuth();
  const drName     = doctorName(user);
  const clName     = clinicName(user);

  // ── Patient (editable) ────────────────────────────────────────────────────
  const [currentPatient,   setCurrentPatient]   = useState(location.state?.patient ?? null);
  const [showEditPatient,  setShowEditPatient]   = useState(false);
  const patient = currentPatient; // alias kept for existing references

  // ── Appointment link (from /appointments Consult Now) ────────────────────
  const appointmentId = location.state?.appointment_id ?? null;

  // Pre-fill past history from most recent consultation when patient is linked
  useEffect(() => {
    if (!currentPatient?.id) return;
    api.getConsultations(currentPatient.id)
      .then(res => {
        if (!res.status || !res.data?.length) return;
        const history = Array.isArray(res.data[0].past_history) ? res.data[0].past_history : [];
        if (history.length > 0) setPastHistoryItems(history);
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPatient?.id]);

  // Auto-fill vitals only when a record exists for the exact consultation date
  useEffect(() => {
    if (!currentPatient?.id || !consultationDate) return;
    api.getVitals(currentPatient.id, consultationDate)
      .then(res => {
        if (res.status && res.data) {
          setVitals({
            height: res.data.height ?? "",
            weight: res.data.weight ?? "",
            pulse:  res.data.pulse  ?? "",
            bpS:    res.data.bpS    ?? "",
            bpD:    res.data.bpD    ?? "",
            temp:   res.data.temp   ?? "",
          });
        } else {
          setVitals({ height: "", weight: "", pulse: "", bpS: "", bpD: "", temp: "" });
        }
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPatient?.id, consultationDate]);

  // ── Attachments (queued for upload after save) ────────────────────────────
  const [pendingAttachments, setPendingAttachments] = useState([]);

  // ── Save ───────────────────────────────────────────────────────────────────
  const [saving,      setSaving]      = useState(false);
  const [saveStatus,  setSaveStatus]  = useState(null); // "ok" | "error"

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveStatus(null);
    try {
      // If came from appointments and patient not yet in DB, create them first
      let effectivePatient = patient;
      if (appointmentId && patient && !patient.id && patient.name) {
        try {
          const pRes = await api.createPatient({
            name:     patient.name,
            phone:    patient.phone    || "",
            gender:   patient.gender   || "",
            age:      patient.age      || "",
            age_unit: patient.age_unit || "Years",
            city:     patient.city     || "",
            address:  patient.address  || "",
            pin:      patient.pin      || "",
          });
          if (pRes.status && pRes.data) {
            effectivePatient = pRes.data;
            setCurrentPatient(pRes.data);
          }
        } catch { /* non-fatal — continue without id */ }
      }

      const payload = {
        patient_id:        effectivePatient?.id ?? null,
        doctor_name:       drName,
        consultation_date: consultationDate,
        vitals: {
          height:       vitals.height,
          weight:       vitals.weight,
          pulse:        vitals.pulse,
          bp_systolic:  vitals.bpS,
          bp_diastolic: vitals.bpD,
          temperature:  vitals.temp,
        },
        past_history:  pastHistoryItems,
        complaints:    complaints.filter(r => r.complaint),
        diagnoses:     diagnoses.filter(r => r.diagnosis),
        medicines:     medicines.filter(r => r.medicine),
        advice,
        diet,
        tests:         selectedTests,
        next_visit_date:  nextVisitDate  || null,
        next_visit_count: nextVisitCount || null,
        next_visit_unit:  nextVisitCount ? nextVisitUnit : null,
        appointment_id:   appointmentId || null,
      };
      const res = await api.saveConsultation(payload);
      if (res.status) {
        // Upload queued attachments to the new consultation
        if (pendingAttachments.length > 0 && res.consultation_id) {
          for (const item of pendingAttachments) {
            try { await api.uploadAttachment(res.consultation_id, item.file); } catch { /* non-fatal */ }
          }
        }

        toast.show("Consultation saved successfully.", "success");

        if (res.bill_created) {
          toast.show("Bill auto-created for visit charge.", "info");
        } else if (res.is_free) {
          toast.show("Free follow-up visit. No bill generated.", "success");
        }

        navigate("/consultations");
      } else {
        setSaveStatus("error");
        toast.show(res.message || "Failed to save consultation.", "error");
      }
    } catch {
      setSaveStatus("error");
      toast.show("Network error. Check API connection.", "error");
    } finally {
      setSaving(false);
    }
  };

  // ── Preview ────────────────────────────────────────────────────────────────
  const [showPreview, setShowPreview] = useState(false);
  const previewData = {
    vitals, pastHistoryItems, complaints, diagnoses,
    medicines, advice, diet, selectedTests,
    nextVisitCount, nextVisitUnit, nextVisitDate,
  };

  return (
    <DashboardLayout>
      <style>{`
        @media (max-width: 768px) {
          .rx-table th:nth-child(n+4), .rx-table td:nth-child(n+4) { display: none; }
          .comp-table th:nth-child(n+4), .comp-table td:nth-child(n+4) { display: none; }
        }
        .row-active { background: #eff6ff !important; }
      `}</style>

      {/* ── Top bar ── */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 sm:px-6 py-4 flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-slate-800">Consultation</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {drName}
              {patient?.name && <span className="ml-2 text-blue-600 font-medium">· {patient.name}</span>}
            </p>
          </div>
          <label className="flex items-center gap-1.5 h-9 px-3 bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer transition-colors">
            <Calendar size={13} className="text-blue-100 shrink-0"/>
            <input
              type="date"
              value={consultationDate}
              onChange={e => setConsultationDate(e.target.value)}
              className="bg-transparent text-white text-xs font-medium outline-none cursor-pointer w-[108px] [color-scheme:dark]"
            />
          </label>
        </div>
        <button
          onClick={() => setShowPreview(true)}
          className="h-9 px-4 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 flex items-center gap-2 text-slate-600"
        >
          <Eye size={14} /> Preview
        </button>
      </div>

      <div className="space-y-3">

        {/* ── Patient Info Banner ── */}
        {currentPatient ? (
          <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
                {(currentPatient.name?.[0] || "P").toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{currentPatient.name}</p>
                <p className="text-xs text-slate-400">
                  {currentPatient.phone}
                  {currentPatient.gender && ` · ${currentPatient.gender}`}
                  {currentPatient.age    && ` · ${currentPatient.age} ${currentPatient.age_unit || "yrs"}`}
                  {currentPatient.city   && ` · ${currentPatient.city}`}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowEditPatient(true)}
              className="h-8 px-3 border border-slate-200 rounded-xl text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Pencil size={11} /> Edit Patient
            </button>
          </div>
        ) : (
          <PatientSearchPanel onSelect={p => {
            setCurrentPatient(p);
            if (p.vitals) setVitals(p.vitals);
          }} />
        )}

        {/* ── Vitals ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-800">Vitals</h2>
            <DevFillButton onFill={() => setVitals({ height: "166", weight: "65", pulse: "72", bpS: "120", bpD: "80", temp: "98.6" })} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {[{l:"Height",k:"height",u:"cm",w:"70px",ph:"166"},{l:"Weight",k:"weight",u:"kg",w:"70px",ph:""},{l:"Pulse",k:"pulse",u:"bpm",w:"70px",ph:""}].map(({l,k,u,w,ph})=>(
              <div key={k} className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 whitespace-nowrap">{l}</span>
                <input style={{width:w}} placeholder={ph} className="h-[30px] border border-slate-200 rounded-lg px-2 text-sm outline-none focus:border-blue-400 placeholder:text-slate-300" value={vitals[k]} onChange={e=>setV(k,e.target.value)} />
                <span className="text-xs text-slate-400 border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50">{u}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500">BP</span>
              <input style={{width:"55px"}} className="h-[30px] border border-slate-200 rounded-lg px-2 text-sm outline-none focus:border-blue-400" value={vitals.bpS} onChange={e=>setV("bpS",e.target.value)} />
              <span className="text-xs text-slate-400">/</span>
              <input style={{width:"55px"}} className="h-[30px] border border-slate-200 rounded-lg px-2 text-sm outline-none focus:border-blue-400" value={vitals.bpD} onChange={e=>setV("bpD",e.target.value)} />
              <span className="text-xs text-slate-400 border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50">mmHg</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 whitespace-nowrap">Temp</span>
              <input style={{width:"70px"}} className="h-[30px] border border-slate-200 rounded-lg px-2 text-sm outline-none focus:border-blue-400" value={vitals.temp} onChange={e=>setV("temp",e.target.value)} />
              <span className="text-xs text-slate-400 border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50">F</span>
            </div>
          </div>
        </div>

        {/* ── Past History ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-slate-800">Past History</h2>
            <button
              type="button"
              onClick={() => { setShowPastHistoryInput(true); setTimeout(() => pastHistoryInputRef.current?.focus(), 50); }}
              className="w-6 h-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors"
            >
              <PlusIcon />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {pastHistoryItems.map((item, i) => (
              <span key={i} className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-medium">
                {item}
                <button
                  type="button"
                  onClick={() => setPastHistoryItems(p => p.filter((_, idx) => idx !== i))}
                  className="ml-0.5 text-blue-400 hover:text-red-500 transition-colors"
                >
                  <XIcon />
                </button>
              </span>
            ))}

            {showPastHistoryInput && (
              <div className="flex items-center gap-1">
                <input
                  ref={pastHistoryInputRef}
                  value={pastHistoryDraft}
                  onChange={e => setPastHistoryDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") { e.preventDefault(); commitPastHistory(); }
                    if (e.key === "Escape") { setShowPastHistoryInput(false); setPastHistoryDraft(""); }
                  }}
                  placeholder="Type and press Enter…"
                  className="h-7 border border-blue-400 rounded-full px-3 text-xs outline-none focus:ring-1 focus:ring-blue-200 bg-white text-slate-700 placeholder:text-slate-400"
                  style={{ minWidth: 180 }}
                />
                <button
                  type="button"
                  onClick={commitPastHistory}
                  disabled={!pastHistoryDraft.trim()}
                  className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-full flex items-center gap-0.5 font-medium transition-colors"
                >
                  <CheckIcon /> Add
                </button>
                <button
                  type="button"
                  onClick={() => { setShowPastHistoryInput(false); setPastHistoryDraft(""); }}
                  className="h-7 px-2 text-xs text-slate-400 hover:text-slate-600 rounded-full transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}

            {pastHistoryItems.length === 0 && !showPastHistoryInput && (
              <p className="text-xs text-slate-400">No past history recorded. Click + to add.</p>
            )}
          </div>

          {/* Quick-pick chips from master data */}
          {pastHistoryList.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-2">Quick add</p>
              <div className="flex flex-wrap gap-1.5">
                {pastHistoryList
                  .filter(h => !pastHistoryItems.includes(h))
                  .map(h => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setPastHistoryItems(p => [...p, h])}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                    >
                      + {h}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Complaints ── */}
        <div ref={complaintCardRef} className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Complaints"
            templates={complaintTemplates}
            onSaveTemplate={(saved) => { if (!saved) return complaints; saveTemplateToAPI("complaint", saved, setComplaintTemplates); }}
            onLoadTemplate={(t) => { setComplaints([...t.data.map(r => ({...r, id: uid()})), emptyComplaint()]); }}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setComplaintTemplates)}
            onAddRow={() => setShowAddComplaint(true)}
          />
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-sm border-collapse comp-table" style={{ minWidth: 480 }}>
              <thead><tr>
                <TH w="w-6">#</TH>
                <TH>Complaint</TH>
                <TH w="w-28">Frequency</TH>
                <TH w="w-24">Severity</TH>
                <TH w="w-24">Duration</TH>
                <TH w="w-28">Date</TH>
                <TH w="w-6"></TH>
              </tr></thead>
              <tbody>
                {complaints.map((row, i) => (
                  <tr key={row.id} className={`border-b border-slate-100 last:border-b-0 transition-colors ${activeComplaintRow===row.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                    <TD><span className="text-slate-400 text-xs">{i+1}</span></TD>
                    <TD>
                      <input className={greenInput} value={row.complaint} autoComplete="off" readOnly placeholder="Click to select…"
                        onClick={() => { setActiveComplaintRow(row.id); setActiveDiagRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input readOnly value={row.frequency} placeholder="" className={plainInput}
                        onClick={() => { setActiveComplaintRow(row.id); setActiveDiagRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input readOnly value={row.severity} placeholder="" className={plainInput}
                        onClick={() => { setActiveComplaintRow(row.id); setActiveDiagRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input readOnly value={row.duration} placeholder="" className={plainInput}
                        onClick={() => { setActiveComplaintRow(row.id); setActiveDiagRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input type="date" value={row.date} onChange={e => updateComplaint(row.id,"date",e.target.value)}
                        className="w-full h-[34px] border border-slate-200 rounded-lg px-2 text-xs outline-none" />
                    </TD>
                    <TD center>
                      {row.complaint && (
                        <button onClick={() => deleteComplaint(row.id)} className="text-slate-300 hover:text-red-500 text-xl leading-none transition-colors">×</button>
                      )}
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {activeComplaintRow && activeComplaintRowData && (
            <ComplaintInlinePanel
              cardRef={complaintCardRef}
              row={activeComplaintRowData}
              onSelect={handleComplaintSelect}
              onClose={() => setActiveComplaintRow(null)}
              lists={lists}
              onAddToList={addToList}
            />
          )}
        </div>

        {/* ── Diagnosis ── */}
        <div ref={diagCardRef} className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Diagnosis"
            templates={diagnosisTemplates}
            onSaveTemplate={(saved) => { if (!saved) return diagnoses; saveTemplateToAPI("diagnosis", saved, setDiagnosisTemplates); }}
            onLoadTemplate={(t) => { setDiagnoses([...t.data.map(r => ({...r, id: uid()})), emptyDiagnosis()]); }}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setDiagnosisTemplates)}
            onAddRow={() => setShowAddDiag(true)}
          />
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-sm border-collapse" style={{ minWidth: 380 }}>
              <thead><tr>
                <TH w="w-6">#</TH><TH>Diagnosis</TH><TH w="w-36">Duration</TH><TH w="w-32">Date</TH><TH w="w-6"></TH>
              </tr></thead>
              <tbody>
                {diagnoses.map((row,i) => (
                  <tr key={row.id} className={`border-b border-slate-100 last:border-b-0 transition-colors ${activeDiagRow===row.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                    <TD><span className="text-slate-400 text-xs">{i+1}</span></TD>
                    <TD>
                      <input className={greenInput} value={row.diagnosis} readOnly placeholder="Click to select…"
                        onClick={() => { setActiveDiagRow(row.id); setActiveComplaintRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input readOnly value={row.duration} placeholder="" className={plainInput}
                        onClick={() => { setActiveDiagRow(row.id); setActiveComplaintRow(null); setActiveMedRow(null); }} />
                    </TD>
                    <TD>
                      <input type="date" value={row.date} onChange={e => updateDiagnosis(row.id,"date",e.target.value)}
                        className="w-full h-[34px] border border-slate-200 rounded-lg px-2 text-xs outline-none" />
                    </TD>
                    <TD center>
                      {row.diagnosis && <button onClick={() => deleteDiagnosis(row.id)} className="text-slate-300 hover:text-red-500 text-xl leading-none transition-colors">×</button>}
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {activeDiagRow && activeDiagRowData && (
            <DiagnosisInlinePanel
              cardRef={diagCardRef}
              row={activeDiagRowData}
              onSelect={handleDiagnosisSelect}
              onClose={() => setActiveDiagRow(null)}
              lists={lists}
              onAddToList={addToList}
            />
          )}
        </div>

        {/* ── Rx ── */}
        <div ref={medCardRef} className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Rx"
            templates={medicineTemplates}
            onSaveTemplate={(saved) => { if (!saved) return medicines; saveTemplateToAPI("medicine", saved, setMedicineTemplates); }}
            onLoadTemplate={(t) => { setMedicines([...t.data.map(r => ({...r, id: uid()})), emptyMedicine()]); }}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setMedicineTemplates)}
            onAddRow={() => setShowAddMed(true)}
          />
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-sm border-collapse rx-table" style={{ minWidth: 600 }}>
              <thead><tr>
                <TH w="w-6">#</TH><TH>Medicine</TH><TH w="w-20">Dose</TH><TH w="w-24">When</TH><TH w="w-24">Frequency</TH><TH w="w-20">Duration</TH><TH w="w-32">Notes</TH><TH w="w-6"></TH>
              </tr></thead>
              <tbody>
                {medicines.map((row,i) => (
                  <tr key={row.id} className={`border-b border-slate-100 last:border-b-0 transition-colors ${activeMedRow===row.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                    <TD><span className="text-slate-400 text-xs">{i+1}</span></TD>
                    <TD>
                      <input className={greenInput} value={row.medicine} readOnly placeholder="Click to select…"
                        onClick={() => { setActiveMedRow(row.id); setActiveComplaintRow(null); setActiveDiagRow(null); }} />
                    </TD>
                    {["dose","when","frequency","duration"].map(f => (
                      <TD key={f}>
                        <input readOnly value={row[f]} placeholder="" className={plainInput}
                          onClick={() => { setActiveMedRow(row.id); setActiveComplaintRow(null); setActiveDiagRow(null); }} />
                      </TD>
                    ))}
                    <TD>
                      <input value={row.notes} placeholder="" onChange={e => updateMedicine(row.id,"notes",e.target.value)}
                        className="w-full h-[34px] border border-slate-200 rounded-lg px-2 text-sm outline-none focus:border-blue-400" />
                    </TD>
                    <TD center>
                      {row.medicine && <button onClick={() => deleteMedicine(row.id)} className="text-slate-300 hover:text-red-500 text-xl leading-none transition-colors">×</button>}
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {activeMedRow && activeMedRowData && (
            <MedicineInlinePanel
              cardRef={medCardRef}
              row={activeMedRowData}
              onSelect={handleMedicineSelect}
              onClose={() => setActiveMedRow(null)}
              lists={lists}
              onAddToList={addToList}
            />
          )}
        </div>

        {/* ── Advice ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Advice"
            templates={adviceTemplates}
            onSaveTemplate={(saved) => { if (!saved) return advice || "(empty)"; saveTemplateToAPI("advice", saved, setAdviceTemplates); }}
            onLoadTemplate={(t) => setAdvice(t.data || "")}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setAdviceTemplates)}
          />
          <AdviceEditor value={advice} onChange={setAdvice} />
        </div>

        {/* ── Diet & Exercise ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Diet & Exercise"
            templates={dietTemplates}
            onSaveTemplate={(saved) => { if (!saved) return diet || "(empty)"; saveTemplateToAPI("diet", saved, setDietTemplates); }}
            onLoadTemplate={(t) => setDiet(t.data || "")}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setDietTemplates)}
          />
          <AdviceEditor value={diet} onChange={setDiet} />
        </div>

        {/* ── Tests Requested ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <SectionHeader
            title="Tests Requested"
            templates={testTemplates}
            onSaveTemplate={(saved) => { if (!saved) return selectedTests; saveTemplateToAPI("test", saved, setTestTemplates); }}
            onLoadTemplate={(t) => setSelectedTests(Array.isArray(t.data) ? t.data : [])}
            onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setTestTemplates)}
          />

          {/* Search + add-custom test in one row */}
          <div className="flex gap-2 mb-3">
            <input
              className="flex-1 h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"
              placeholder="Search tests…"
              value={testQuery}
              onChange={e => setTestQuery(e.target.value)}
            />
            <input
              value={newTestName}
              onChange={e => setNewTestName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commitAddTest(); }}
              placeholder="Add new test…"
              className="flex-1 h-9 border border-dashed border-blue-400 rounded-xl px-3 text-sm outline-none focus:border-blue-500 bg-white"
            />
            <button
              onClick={commitAddTest}
              disabled={!newTestName.trim()}
              className="h-9 px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm rounded-xl flex items-center gap-1 font-medium transition-colors"
            >
              <PlusIcon /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {filteredTests.map(t => (
              <button key={t} onClick={() => toggleTest(t)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${selectedTests.includes(t) ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 bg-white hover:bg-slate-50"}`}>
                {t}
              </button>
            ))}
          </div>
          {selectedTests.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2">Selected:</p>
              <div className="flex flex-wrap gap-2">
                {selectedTests.map(t => (
                  <span key={t} className="text-xs px-3 py-1 rounded-full bg-blue-600 text-white flex items-center gap-1">
                    {t}<button onClick={() => toggleTest(t)} className="ml-0.5 hover:opacity-70">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Attachments ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <AttachmentsSection
            consultationId={null}
            pendingFiles={pendingAttachments}
            onPendingChange={setPendingAttachments}
          />
        </div>

        {/* ── Next Visit ── */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-800 mb-3">Next Visit</h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* Number input */}
            <input
              type="number"
              min="1"
              value={nextVisitCount}
              onChange={e => { setNextVisitCount(e.target.value); setNextVisitDate(""); }}
              placeholder="No of"
              className="h-9 w-24 border border-slate-200 rounded-lg px-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
            />

            {/* Unit toggle buttons */}
            {["Days","Weeks","Months"].map(u => (
              <button
                key={u}
                type="button"
                onClick={() => { setNextVisitUnit(u); setNextVisitDate(""); }}
                className={`h-9 px-4 text-sm rounded-lg border font-medium transition-colors ${nextVisitUnit === u && nextVisitCount ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                {u}
              </button>
            ))}

            <span className="text-sm text-slate-400 px-1">Or</span>

            {/* Direct date picker */}
            <div className="relative flex items-center">
              <input
                type="date"
                value={nextVisitDate}
                onChange={e => { setNextVisitDate(e.target.value); setNextVisitCount(""); }}
                className="h-9 border border-slate-200 rounded-lg pl-3 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 text-slate-600"
              />
            </div>
          </div>

          {/* Resolved summary */}
          {(nextVisitDate || (nextVisitCount && nextVisitUnit)) && (
            <p className="mt-2 text-xs text-blue-600 font-medium">
              {nextVisitDate
                ? `Next visit on ${new Date(nextVisitDate).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}`
                : `Next visit in ${nextVisitCount} ${nextVisitUnit}`}
            </p>
          )}
        </div>

        {/* ── Save Bar ── */}
        <div className={`rounded-xl px-5 py-4 flex items-center justify-between gap-4 flex-wrap transition-colors ${saveStatus === "ok" ? "bg-green-600" : saveStatus === "error" ? "bg-red-500" : "bg-blue-600"}`}>
          <div>
            {saveStatus === "ok"  && <p className="text-sm font-semibold text-white">Consultation saved successfully!</p>}
            {saveStatus === "error" && <p className="text-sm font-semibold text-white">Save failed. Check API connection.</p>}
            {!saveStatus && <p className="text-sm font-semibold text-white">Ready to save?</p>}
            <p className="text-xs text-blue-100 mt-0.5">
              {patient?.name ? `Patient: ${patient.name}` : "No patient linked"} · {drName}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setSaveStatus(null)}
              className="h-9 px-4 border border-blue-400 rounded-xl text-sm font-medium text-blue-100 hover:bg-blue-700 transition-colors"
            >
              Discard
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="h-9 px-5 bg-white hover:bg-blue-50 disabled:opacity-60 text-blue-600 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 transition-colors"
            >
              <SaveIcon /> {saving ? "Saving…" : "Save Consultation"}
            </button>
          </div>
        </div>

        {/* ── Past Visits ── */}
        {currentPatient?.id && <PastVisitsSection patientId={currentPatient.id} />}

      </div>

      {/* ── Add Row Modals ── */}
      {showAddComplaint && (
        <AddRowModal
          title="Complaint"
          columns={[
            { key:"complaint", label:"Complaint", items:complaintList, listKey:"complaint" },
            { key:"frequency", label:"Frequency",  items:frequencyList, listKey:"frequency" },
            { key:"severity",  label:"Severity",   items:severityList,  listKey:"severity" },
            { key:"duration",  label:"Duration",   items:durationList,  listKey:"duration" },
          ]}
          onAdd={(draft) => {
            setComplaints(p => {
              const last = p[p.length - 1];
              if (!last.complaint) return [...p.slice(0,-1), {...last,...draft}, emptyComplaint()];
              return [...p, {...emptyComplaint(),...draft}, emptyComplaint()];
            });
          }}
          onClose={() => setShowAddComplaint(false)}
          onAddToList={addToList}
        />
      )}

      {showAddDiag && (
        <AddRowModal
          title="Diagnosis"
          columns={[
            { key:"diagnosis", label:"Diagnosis", items:diagnosisList, listKey:"diagnosis" },
            { key:"duration",  label:"Duration",  items:diagDurList,   listKey:"diagDur" },
          ]}
          onAdd={(draft) => {
            setDiagnoses(p => {
              const last = p[p.length - 1];
              if (!last.diagnosis) return [...p.slice(0,-1), {...last,...draft}, emptyDiagnosis()];
              return [...p, {...emptyDiagnosis(),...draft}];
            });
          }}
          onClose={() => setShowAddDiag(false)}
          onAddToList={addToList}
        />
      )}

      {showAddMed && (
        <AddRowModal
          title="Medicine"
          columns={[
            { key:"medicine",  label:"Medicine",  items:medicineList,  listKey:"medicine" },
            { key:"dose",      label:"Dose",       items:doseList,      listKey:"dose" },
            { key:"when",      label:"When",       items:whenList,      listKey:"when" },
            { key:"frequency", label:"Frequency",  items:medFreqList,   listKey:"medFreq" },
            { key:"duration",  label:"Duration",   items:medDurList,    listKey:"medDur" },
          ]}
          onAdd={(draft) => {
            setMedicines(p => {
              const last = p[p.length - 1];
              if (!last.medicine) return [...p.slice(0,-1), {...last,...draft}, emptyMedicine()];
              return [...p, {...emptyMedicine(),...draft}];
            });
          }}
          onClose={() => setShowAddMed(false)}
          onAddToList={addToList}
        />
      )}

      {showPreview && (
        <PreviewModal data={previewData} onClose={() => setShowPreview(false)} drName={drName} clName={clName} user={user} />
      )}

      {showEditPatient && currentPatient && (
        <EditPatientModal
          patient={currentPatient}
          onClose={() => setShowEditPatient(false)}
          onSave={(updated) => { setCurrentPatient(updated); setShowEditPatient(false); }}
        />
      )}

    </DashboardLayout>
  );
}
