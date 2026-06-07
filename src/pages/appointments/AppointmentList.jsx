import { useState, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom";
import {
  Search, Calendar, Loader2, Eye, Pencil, X,
  Stethoscope, Pill, FlaskConical, FileText,
  ChevronDown, Trash2, Save, TrendingUp, Activity,
  ClipboardList, Clock, Printer, UserPlus,
  Bold, Italic, Underline, List, ListOrdered, RotateCcw,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth, doctorName, useCan, getDoctorId } from "../../context/AuthContext";
import { api } from "../../api";
import PrintConsultationModal from "../../components/consultation/PrintConsultationModal";
import { SkeletonPatientRow, SkeletonStat } from "../../components/ui/Skeleton";
import SharedAvatar from "../../components/ui/Avatar";
import { fmtDate as sharedFmtDate } from "../../utils/format";
import { useToast } from "../../context/ToastContext";
import AttachmentsSection from "../../components/consultation/AttachmentsSection";

const uid = () => Date.now() + Math.random();

// ─── Fallback lists ────────────────────────────────────────────────────────────
const FB_COMPLAINT = ["FEVER","COUGH","COLD","VOMITING","LOOSE MOTION","ABDOMINAL PAIN","HEADACHE","CHEST PAIN","BACK PAIN","BODY ACHE","FATIGUE","DIZZINESS","THROAT PAIN","BREATHLESSNESS"];
const FB_FREQUENCY = ["daily","alternate day","weekly","twice weekly","fort night","monthly"];
const FB_SEVERITY  = ["mild","moderate","severe","profound"];
const FB_DURATION  = ["1 Day","3 Days","5 Days","1 Week","2 Weeks","1 Month","3 Months","6 Months","1 Year"];
const FB_DIAGNOSIS = ["HYPERTENSION","TYPE 2 DIABETES","CKD","ASTHMA","COPD","GERD","IBS","UTI","DENGUE","MALARIA","TYPHOID"];
const FB_MEDICINE  = ["PARACETAMOL 500MG","AMOXICILLIN 500MG","METFORMIN 500MG","AMLODIPINE 5MG","OMEPRAZOLE 20MG","CETIRIZINE 10MG"];
const FB_DOSE      = ["1-0-0","0-1-0","0-0-1","1-1-0","1-0-1","1-1-1"];
const FB_WHEN      = ["Before Food","After Food","With Food","Empty Stomach","Bed Time"];
const FB_MFREQ     = ["Daily","Twice Daily","Thrice Daily","Weekly","SOS","Alternate Day"];
const FB_MDUR      = ["1 Day","3 Days","5 Days","1 Week","2 Weeks","1 Month","3 Months"];
const FB_TEST      = ["SUGAR AFTER FOOD","SUGAR FASTING","SUGAR RANDOM","HBA1C","TSH","T3","T4","TOTAL BLOOD COUNT","LIVER FITNESS TEST","LFT","BLOOD COUNT","EGFR","LIPID PROFILE","SERUM CREATININE","SERUM ELECTROLYTES","URINE ROUTINE","ECG","ECHO","X-RAY CHEST","TREAD MILL TEST","FUNDUS CAMERA","THYROID TC SCAN","RETINAL EXAMINATION","COMPLETE FOOT EXAMINATION","USG ABDOMEN","CT SCAN BRAIN","MRI BRAIN","URINE CULTURE","BLOOD CULTURE","CRP","ESR","RA FACTOR","URIC ACID","VITAMIN D","VITAMIN B12","IRON STUDIES"];
const FB_ADVICE    = [
  { label:"DIABETIC ADVICE - ENGLISH", text:"Daily brisk walking for 30 minutes. In case of sweating, palpitation take tea, biscuit or chocolate. Do not stop diabetic medicine without doctor consultation." },
  { label:"DIABETIC ADVICE - HINDI",   text:"रोज 30 मिनट चलें। पसीना, धड़कन बढ़ने पर चाय-बिस्किट लें। डॉक्टर से पूछे बिना दवा बंद न करें।" },
  { label:"HYPERTENSION ADVICE",       text:"Reduce salt intake. Avoid stress. Take medicines regularly. Monitor BP daily." },
  { label:"GENERAL ADVICE",            text:"Take plenty of fluids. Rest adequately. Follow up if symptoms worsen. Complete full course of medicines." },
  { label:"ASTHMA ADVICE",             text:"Avoid dust, smoke, and cold air. Use inhaler as prescribed. Follow up regularly." },
  { label:"CARDIAC ADVICE",            text:"Avoid strenuous activity. Take medicines regularly. Monitor BP and pulse. Follow low salt, low fat diet." },
];

// ─── useMasterData ─────────────────────────────────────────────────────────────
function useMasterData() {
  const [md, setMd] = useState(null);
  useEffect(() => {
    api.getMasterAll()
      .then(res => {
        if (res.status && res.data) {
          const d = res.data;
          const vals = key => (d[key] || []).map(r => r.value);
          setMd({
            complaints:  vals("complaint"),
            frequencies: vals("frequency"),
            severities:  vals("severity"),
            durations:   vals("diag_duration"),
            diagnoses:   vals("diagnosis"),
            medicines:   vals("medicine"),
            doses:       vals("dose"),
            whens:       vals("when"),
            medFreqs:    vals("med_frequency"),
            medDurs:     vals("med_duration"),
            tests:        vals("test"),
            pastHistory:  vals("past_history"),
            adviceButtons:(d.advice || []).map(r => ({ label: r.value, text: r.extra || "" })),
          });
        } else setMd("fallback");
      })
      .catch(() => setMd("fallback"));
  }, []);

  const fallback = {
    complaints: FB_COMPLAINT, frequencies: FB_FREQUENCY, severities: FB_SEVERITY,
    durations:  FB_DURATION,  diagnoses:   FB_DIAGNOSIS, medicines:  FB_MEDICINE,
    doses:      FB_DOSE,      whens:       FB_WHEN,      medFreqs:   FB_MFREQ,
    medDurs:    FB_MDUR,      tests:       FB_TEST,      pastHistory: [], adviceButtons: FB_ADVICE,
  };
  return (!md || md === "fallback") ? fallback : md;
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
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><Save size={14}/></div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Save Template</h3>
            <p className="text-xs text-slate-400">{section} · {Array.isArray(data) ? previewItems.length : 1} item(s)</p>
          </div>
          <button onClick={onClose} className="ml-auto text-slate-300 hover:text-slate-600"><X size={15}/></button>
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
        <input ref={inputRef} value={name} onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSave()}
          placeholder="e.g. Fever Protocol, Diabetic Follow-up..."
          className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 mb-4" />
        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="h-9 px-4 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={!name.trim()}
            className="h-9 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors">
            <Save size={12}/> Save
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
    setPos({ position: "fixed", top: r.bottom + 4, right, zIndex: 200000, minWidth: 220 });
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
                <Trash2 size={12}/>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}

// ─── Modal Section Header ──────────────────────────────────────────────────────
function ModalSectionHeader({ title, icon, templates = [], onSaveTemplate, onLoadTemplate, onDeleteTemplate, onAddRow }) {
  const [showDD,   setShowDD]   = useState(false);
  const [showSave, setShowSave] = useState(false);
  const ddBtnRef = useRef(null);

  return (
    <div className="flex items-center justify-between mb-2.5">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">{icon}{title}</p>
      <div className="flex items-center gap-1.5">
        {onSaveTemplate && (
          <button type="button" onClick={() => setShowSave(true)}
            className="h-6 px-2 text-[11px] border border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 hover:border-blue-300 flex items-center gap-1 transition-colors">
            <Save size={10}/> Save Template
          </button>
        )}
        {onLoadTemplate && (
          <button ref={ddBtnRef} type="button" onClick={() => setShowDD(p => !p)}
            className={`h-6 px-2 text-[11px] border rounded-lg flex items-center gap-1 transition-colors ${showDD ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-400 hover:bg-slate-50"}`}>
            Templates <ChevronDown size={9}/>
            {templates.length > 0 && (
              <span className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${showDD ? "bg-white text-blue-600" : "bg-blue-600 text-white"}`}>
                {templates.length}
              </span>
            )}
          </button>
        )}
        {onAddRow && (
          <button type="button" onClick={onAddRow}
            className="h-6 px-2.5 text-[11px] bg-blue-50 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-100 flex items-center gap-1">
            + Add Row
          </button>
        )}
      </div>
      {showSave && onSaveTemplate && (
        <SaveTemplateModal
          section={title}
          data={onSaveTemplate()}
          onSave={(t) => { onSaveTemplate(t); setShowSave(false); }}
          onClose={() => setShowSave(false)}
        />
      )}
      {showDD && onLoadTemplate && (
        <TemplatesDropdown
          anchorEl={ddBtnRef.current}
          templates={templates}
          onLoad={onLoadTemplate}
          onDelete={onDeleteTemplate}
          onClose={() => setShowDD(false)}
        />
      )}
    </div>
  );
}

// ─── Tiny SVG icons ────────────────────────────────────────────────────────────
const SearchIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
  </svg>
);
const CheckIconSm = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const PlusIconSm = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M12 5v14M5 12h14"/>
  </svg>
);

// ─── AnchoredFullPanel ─────────────────────────────────────────────────────────
function AnchoredFullPanel({ cardRef, children, onClose }) {
  const [style,  setStyle]  = useState(null);
  const [panelH, setPanelH] = useState(272);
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

      setStyle({ position: "fixed", top, left: r.left, width: r.width, zIndex: 999999 });
      setPanelH(HEADER + contentH);
    };
    compute();
    window.addEventListener("resize", compute);
    window.addEventListener("scroll", compute, true);
    return () => { window.removeEventListener("resize", compute); window.removeEventListener("scroll", compute, true); };
  }, [cardRef]);

  if (!style) return null;
  return ReactDOM.createPortal(
    <>
      {/* backdrop — clicking outside the panel closes it */}
      <div
        style={{ position: "fixed", inset: 0, zIndex: 999998 }}
        onMouseDown={e => { e.preventDefault(); onCloseRef.current(); }}
      />
      <div ref={ref} style={{ ...style, height: panelH, display: "flex", flexDirection: "column" }}
        className="bg-white border border-slate-200 border-t-2 border-t-blue-500 shadow-2xl animate-scale-in">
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

// ─── PickerCol ─────────────────────────────────────────────────────────────────
function PickerCol({ label, items, selected, onSelect, highlight, onAddCustom }) {
  const [q, setQ] = useState("");
  const [cv, setCv] = useState("");
  const filtered = items.filter(i => i.toLowerCase().includes(q.toLowerCase()));

  const commit = () => {
    const v = cv.trim();
    if (!v) return;
    onAddCustom?.(v);
    onSelect(v);
    setCv("");
  };

  return (
    <div className={`flex flex-col border-r border-slate-200 last:border-r-0 ${highlight ? "bg-blue-50/40" : ""}`} style={{ minWidth: 120, flex: 1, minHeight: 0, overflow: "hidden" }}>
      <div className={`px-3 py-2 border-b border-slate-200 shrink-0 ${highlight ? "bg-blue-600 text-white" : "bg-slate-50"}`}>
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${highlight ? "text-white" : "text-slate-500"}`}>{label}</p>
        <div className={`flex items-center gap-1 mt-1 rounded px-1.5 py-0.5 ${highlight ? "bg-blue-700" : "bg-white border border-slate-200"}`}>
          <SearchIcon />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search..."
            className={`text-xs outline-none w-full ${highlight ? "bg-transparent text-white placeholder:text-blue-200" : "text-slate-700"}`} />
        </div>
      </div>
      <div className="overflow-y-auto" style={{ flex: 1, minHeight: 0, overscrollBehavior: "contain" }}>
        {filtered.length === 0 && <p className="text-xs text-slate-400 px-3 py-2">No results</p>}
        {filtered.map(item => (
          <button key={item} type="button"
            onMouseDown={e => { e.preventDefault(); onSelect(item); }}
            className={`w-full text-left px-3 py-[7px] text-xs border-b border-slate-50 last:border-b-0 capitalize transition-colors flex items-center justify-between gap-1
              ${selected === item ? "bg-blue-100 text-blue-700 font-semibold" : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"}`}>
            <span>{item}</span>
            {selected === item && <CheckIconSm />}
          </button>
        ))}
      </div>
      {onAddCustom && (
        <div className="flex items-center gap-1 px-2 py-1.5 border-t border-slate-100 bg-slate-50 shrink-0">
          <input value={cv} onChange={e => setCv(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
            placeholder="Add new…"
            className="flex-1 h-7 min-w-0 border border-dashed border-blue-300 rounded-md px-2 text-[11px] outline-none focus:border-blue-500 bg-white text-slate-700 placeholder:text-slate-400" />
          <button type="button" onMouseDown={e => { e.preventDefault(); commit(); }} disabled={!cv.trim()}
            className="h-7 px-2 text-[11px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-md flex items-center gap-0.5 transition-colors shrink-0 font-medium">
            <PlusIconSm /> Add
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Complaint picker panel ────────────────────────────────────────────────────
function ComplaintPanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Complaint" items={lists.complaints} selected={row.complaint} onSelect={v => onSelect("complaint", v)} highlight onAddCustom={onAddToList ? v => onAddToList("complaints", v.toUpperCase()) : undefined} />
        <PickerCol label="Frequency" items={lists.frequencies} selected={row.frequency} onSelect={v => onSelect("frequency", v)} onAddCustom={onAddToList ? v => onAddToList("frequencies", v) : undefined} />
        <PickerCol label="Severity"  items={lists.severities}  selected={row.severity}  onSelect={v => onSelect("severity", v)}  onAddCustom={onAddToList ? v => onAddToList("severities", v) : undefined} />
        <PickerCol label="Duration"  items={lists.durations}   selected={row.duration}  onSelect={v => onSelect("duration", v)}  onAddCustom={onAddToList ? v => onAddToList("durations", v) : undefined} />
      </div>
    </AnchoredFullPanel>
  );
}

// ─── Diagnosis picker panel ────────────────────────────────────────────────────
function DiagnosisPanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Diagnosis" items={lists.diagnoses} selected={row.diagnosis} onSelect={v => onSelect("diagnosis", v)} highlight onAddCustom={onAddToList ? v => onAddToList("diagnoses", v.toUpperCase()) : undefined} />
        <PickerCol label="Duration"  items={lists.durations} selected={row.duration}  onSelect={v => onSelect("duration", v)}  onAddCustom={onAddToList ? v => onAddToList("durations", v) : undefined} />
      </div>
    </AnchoredFullPanel>
  );
}

// ─── Medicine picker panel ─────────────────────────────────────────────────────
function MedicinePanel({ cardRef, row, onSelect, onClose, lists, onAddToList }) {
  return (
    <AnchoredFullPanel cardRef={cardRef} onClose={onClose}>
      <div className="flex" style={{ flex: 1, minWidth: 0 }}>
        <PickerCol label="Medicine"  items={lists.medicines} selected={row.medicine}  onSelect={v => onSelect("medicine", v)}  highlight onAddCustom={onAddToList ? v => onAddToList("medicines", v.toUpperCase()) : undefined} />
        <PickerCol label="Dose"      items={lists.doses}     selected={row.dose}      onSelect={v => onSelect("dose", v)}      onAddCustom={onAddToList ? v => onAddToList("doses", v) : undefined} />
        <PickerCol label="When"      items={lists.whens}     selected={row.when}      onSelect={v => onSelect("when", v)}      onAddCustom={onAddToList ? v => onAddToList("whens", v) : undefined} />
        <PickerCol label="Frequency" items={lists.medFreqs}  selected={row.frequency} onSelect={v => onSelect("frequency", v)} onAddCustom={onAddToList ? v => onAddToList("medFreqs", v) : undefined} />
        <PickerCol label="Duration"  items={lists.medDurs}   selected={row.duration}  onSelect={v => onSelect("duration", v)}  onAddCustom={onAddToList ? v => onAddToList("medDurs", v) : undefined} />
      </div>
    </AnchoredFullPanel>
  );
}

const STATUS_STYLE = {
  Today:    { pill: "bg-blue-50 text-blue-600 border border-blue-200",    dot: "bg-blue-500"    },
  Tomorrow: { pill: "bg-amber-50 text-amber-600 border border-amber-200", dot: "bg-amber-400"   },
  Past:     { pill: "bg-slate-50 text-slate-500 border border-slate-200", dot: "bg-slate-400"   },
};
const TABS = ["All", "Today", "Tomorrow"];

const Avatar = ({ name = "" }) => <SharedAvatar name={name} className="w-8 h-8 rounded-lg text-xs" />;

function deriveStatus(dateStr) {
  const today    = new Date().toISOString().split("T")[0];
  const tom      = new Date(); tom.setDate(tom.getDate() + 1);
  const tomorrow = tom.toISOString().split("T")[0];
  if (dateStr === today)    return "Today";
  if (dateStr === tomorrow) return "Tomorrow";
  return "Past";
}

const fmtDate = sharedFmtDate;

function printPrescription(data, row) {
  const esc = s => String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const meds = (data.medicines || []).filter(m => m.medicine);
  const diags = (data.diagnoses || []).filter(d => d.diagnosis);
  const tests = (data.tests || []);
  const w = window.open("", "_blank", "width=800,height=700");
  w.document.write(`<!DOCTYPE html><html><head><title>Prescription</title>
<style>
  body{font-family:Arial,sans-serif;margin:0;padding:20px;color:#1e293b}
  h1{font-size:18px;font-weight:700;margin:0}
  h2{font-size:13px;color:#64748b;font-weight:400;margin:4px 0 0}
  .divider{border:none;border-top:1px solid #e2e8f0;margin:12px 0}
  .section-title{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin:12px 0 6px}
  .tag{display:inline-block;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:2px 8px;font-size:12px;margin:2px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{text-align:left;padding:5px 8px;background:#f8fafc;border:1px solid #e2e8f0;font-weight:600;color:#475569}
  td{padding:5px 8px;border:1px solid #e2e8f0}
  .footer{margin-top:24px;text-align:right;font-size:11px;color:#94a3b8}
  @media print{button{display:none}}
</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start">
  <div><h1>Medical Prescription</h1><h2>Dr. ${esc(row.doctor)}</h2></div>
  <div style="text-align:right;font-size:12px;color:#64748b">
    <div><b>Patient:</b> ${esc(row.patient)}</div>
    <div>${row.gender ? `<b>Gender:</b> ${esc(row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender)} &nbsp;` : ""}${row.age ? `<b>Age:</b> ${esc(row.age)}` : ""}</div>
    <div><b>Date:</b> ${esc(fmtDate(row.date))}</div>
  </div>
</div>
<hr class="divider"/>
${diags.length ? `<p class="section-title">Diagnosis</p><div>${diags.map(d => `<span class="tag">${esc(d.diagnosis)}${d.duration ? ` &mdash; ${esc(d.duration)}` : ""}</span>`).join("")}</div>` : ""}
${meds.length ? `<p class="section-title">Medications (Rx)</p>
<table><thead><tr><th>#</th><th>Medicine</th><th>Dose</th><th>Timing</th><th>Frequency</th><th>Duration</th></tr></thead>
<tbody>${meds.map((m,i) => `<tr><td>${i+1}</td><td><b>${esc(m.medicine)}</b></td><td>${esc(m.dose)}</td><td>${esc(m.timing)}</td><td>${esc(m.frequency)}</td><td>${esc(m.duration)}</td></tr>`).join("")}</tbody></table>` : ""}
${tests.length ? `<p class="section-title">Tests Requested</p><div>${tests.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
${data.advice ? `<p class="section-title">Advice</p><div style="font-size:12px;line-height:1.6;background:#f8fafc;padding:8px 12px;border-radius:6px;border:1px solid #e2e8f0">${data.advice}</div>` : ""}
${data.diet ? `<p class="section-title">Diet &amp; Exercise</p><div style="font-size:12px;line-height:1.6;background:#f8fafc;padding:8px 12px;border-radius:6px;border:1px solid #e2e8f0">${data.diet}</div>` : ""}
${(data.next_visit_date || data.next_visit_count) ? `<p style="margin-top:12px;font-size:12px;color:#2563eb"><b>Next Visit:</b> ${data.next_visit_date ? fmtDate(data.next_visit_date) : `In ${data.next_visit_count} ${data.next_visit_unit}`}</p>` : ""}
<p class="footer">Generated on ${new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })}</p>
<script>window.onload=()=>window.print();<\/script>
</body></html>`);
  w.document.close();
}

// ─── Shared cell styles ────────────────────────────────────────────────────────
const greenInput = "w-full h-[30px] border border-green-300 bg-green-50 rounded-lg px-2 text-xs outline-none cursor-pointer focus:border-green-500 focus:ring-1 focus:ring-green-200 capitalize";
const plainInput = "w-full h-[30px] border border-slate-200 bg-white rounded-lg px-2 text-xs outline-none cursor-pointer focus:border-blue-400 focus:ring-1 focus:ring-blue-100 capitalize";

// ─── Edit Patient Modal ────────────────────────────────────────────────────────
function EditPatientModal({ patient, onClose, onSave }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: patient?.name||"", phone: patient?.phone||"", gender: patient?.gender||"",
    age: patient?.age||"", age_unit: patient?.age_unit||"Years",
    city: patient?.city||"", address: patient?.address||"", pin: patient?.pin||"",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) { setError("Name and phone are required."); return; }
    setSaving(true); setError("");
    try {
      const res = await api.updatePatient(patient.id, form);
      if (res.status) { toast.show("Patient updated.", "success"); onSave({ ...patient, ...form }); onClose(); }
      else setError(res.message || "Failed to update.");
    } catch { setError("Network error."); }
    finally { setSaving(false); }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Edit Patient Details</h3>
            <p className="text-xs text-slate-400 mt-0.5">{patient?.name}</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={15}/></button>
        </div>
        <div className="px-5 py-4 space-y-3.5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name *</label>
              <input value={form.name} onChange={e => set("name", e.target.value)} className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone *</label>
              <input value={form.phone} onChange={e => set("phone", e.target.value)} type="tel" className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
              <div className="flex gap-1.5">
                {["M","F","Other"].map(g => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`flex-1 h-9 text-xs rounded-xl border font-medium transition-all ${form.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>{g}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Age</label>
              <div className="flex gap-1.5">
                <input value={form.age} onChange={e => set("age", e.target.value)} type="number" min="0"
                  className="w-16 h-9 border border-slate-200 rounded-xl px-2 text-sm outline-none focus:border-blue-400"/>
                <select value={form.age_unit} onChange={e => set("age_unit", e.target.value)}
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 bg-white text-slate-700">
                  {["Years","Months","Days"].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
              <input value={form.city} onChange={e => set("city", e.target.value)} className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
              <input value={form.pin} onChange={e => set("pin", e.target.value)} type="number" className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
            <input value={form.address} onChange={e => set("address", e.target.value)} className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={13} className="animate-spin"/> Saving…</> : "Save Changes"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── View Consultation Modal ───────────────────────────────────────────────────
function ViewConsultationModal({ consultationId, row, onClose, onEditPatient, onEditConsultation, onPrint }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getConsultation(consultationId)
      .then(res => { if (res.status) setData(res.data); })
      .finally(() => setLoading(false));
  }, [consultationId]);

  const status = deriveStatus(row.date);
  const st = STATUS_STYLE[status] || STATUS_STYLE.Past;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col z-10 overflow-hidden animate-scale-in">
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <Avatar name={row.patient}/>
            <div>
              <p className="text-sm font-semibold text-slate-800">{row.patient}</p>
              <p className="text-xs text-slate-400">{fmtDate(row.date)} · {row.doctor}{row.gender&&` · ${row.gender}`}{row.age&&` · ${row.age}`}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-3">
            <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium border ${st.pill}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}/>{status}
            </span>
            {onEditConsultation && (
              <button onClick={onEditConsultation} className="h-8 px-3 border border-blue-200 bg-blue-50 rounded-xl text-xs text-blue-600 hover:bg-blue-100 flex items-center gap-1.5 transition-colors">
                <Pencil size={11}/> Edit
              </button>
            )}
            {row.patientId && (
              <button onClick={onEditPatient} className="h-8 px-3 border border-slate-200 rounded-xl text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition-colors">
                <Pencil size={11}/> Edit Patient
              </button>
            )}
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50"><X size={14}/></button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {loading && <div className="flex items-center justify-center py-10 gap-2 text-slate-400"><Loader2 size={18} className="animate-spin"/> Loading…</div>}
          {!loading && data && (
            <>
              {(data.height||data.weight||data.pulse||data.bp_systolic||data.temperature) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Vitals</p>
                  <div className="flex flex-wrap gap-2">
                    {[data.height&&`Height: ${data.height} cm`,data.weight&&`Weight: ${data.weight} kg`,data.pulse&&`Pulse: ${data.pulse} bpm`,(data.bp_systolic||data.bp_diastolic)&&`BP: ${data.bp_systolic}/${data.bp_diastolic} mmHg`,data.temperature&&`Temp: ${data.temperature}°F`].filter(Boolean).map((v,i)=>(
                      <span key={i} className="text-xs text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">{v}</span>
                    ))}
                  </div>
                </div>
              )}
              {(data.complaints||[]).filter(c=>c.complaint).length>0&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Stethoscope size={12}/>Chief Complaints</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.complaints.filter(c=>c.complaint).map((c,i)=>(
                      <span key={i} className="text-xs px-2.5 py-1 bg-orange-50 text-orange-700 border border-orange-100 rounded-lg">
                        {c.complaint}{c.frequency&&` · ${c.frequency}`}{c.severity&&` · ${c.severity}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {(data.diagnoses||[]).filter(d=>d.diagnosis).length>0&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Diagnosis</p>
                  <div className="border border-slate-100 rounded-xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead><tr className="bg-slate-50 border-b border-slate-100"><th className="text-left py-2 px-3 font-medium text-slate-400 w-7">#</th><th className="text-left py-2 px-3 font-medium text-slate-400">Diagnosis</th><th className="text-left py-2 px-3 font-medium text-slate-400 w-28">Duration</th></tr></thead>
                      <tbody>{data.diagnoses.filter(d=>d.diagnosis).map((d,i)=>(<tr key={i} className="border-b border-slate-50 last:border-b-0"><td className="py-2 px-3 text-slate-400">{i+1}</td><td className="py-2 px-3 font-medium text-slate-700">{d.diagnosis}</td><td className="py-2 px-3 text-slate-500">{d.duration||"—"}</td></tr>))}</tbody>
                    </table>
                  </div>
                </div>
              )}
              {(data.medicines||[]).filter(m=>m.medicine).length>0&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Pill size={12}/>Rx</p>
                  <div className="border border-slate-100 rounded-xl overflow-hidden overflow-x-auto">
                    <table className="w-full text-xs" style={{minWidth:460}}>
                      <thead><tr className="bg-slate-50 border-b border-slate-100">{["Medicine","Dose","Timing","Frequency","Duration"].map(h=><th key={h} className="text-left py-2 px-3 font-medium text-slate-400 whitespace-nowrap">{h}</th>)}</tr></thead>
                      <tbody>{data.medicines.filter(m=>m.medicine).map((m,i)=>(<tr key={i} className="border-b border-slate-50 last:border-b-0"><td className="py-2 px-3 font-medium text-slate-700">{m.medicine}</td><td className="py-2 px-3 text-slate-600">{m.dose||"—"}</td><td className="py-2 px-3 text-slate-600">{m.timing||"—"}</td><td className="py-2 px-3 text-slate-600">{m.frequency||"—"}</td><td className="py-2 px-3 text-slate-500">{m.duration||"—"}</td></tr>))}</tbody>
                    </table>
                  </div>
                </div>
              )}
              {(data.tests||[]).length>0&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FlaskConical size={12}/>Tests Requested</p>
                  <div className="flex flex-wrap gap-1.5">{data.tests.map((t,i)=><span key={i} className="text-xs px-2.5 py-1 bg-purple-50 border border-purple-100 text-purple-700 rounded-lg">{t}</span>)}</div>
                </div>
              )}
              {data.advice&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FileText size={12}/>Advice</p>
                  <div className="text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-xl px-3 py-2.5 prose prose-xs max-w-none" dangerouslySetInnerHTML={{__html: data.advice}}/>
                </div>
              )}
              {data.diet&&(
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FileText size={12}/>Diet &amp; Exercise</p>
                  <div className="text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-xl px-3 py-2.5 prose prose-xs max-w-none" dangerouslySetInnerHTML={{__html: data.diet}}/>
                </div>
              )}
              {(data.next_visit_date||data.next_visit_count)&&(
                <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5">
                  <p className="text-xs font-medium text-blue-700">Next Visit: {data.next_visit_date?fmtDate(data.next_visit_date):`In ${data.next_visit_count} ${data.next_visit_unit}`}</p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 shrink-0 flex items-center justify-between">
          <button
            onClick={() => data && onPrint && onPrint(data, row)}
            disabled={loading || !data}
            className="h-8 px-3 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-white flex items-center gap-1.5 transition-colors disabled:opacity-40">
            <Printer size={12}/> Print
          </button>
          <button onClick={onClose} className="h-8 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium transition-colors">Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Rich Text Advice Editor ──────────────────────────────────────────────────
function AdviceEditor({ value, onChange }) {
  const ref = useRef(null);
  const skipUpdate = useRef(false);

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

  const btnCls = "w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors";

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-slate-50 border-b border-slate-200">
        <button type="button" onMouseDown={e => { e.preventDefault(); exec("bold"); }} className={btnCls}><Bold size={12}/></button>
        <button type="button" onMouseDown={e => { e.preventDefault(); exec("italic"); }} className={btnCls}><Italic size={12}/></button>
        <button type="button" onMouseDown={e => { e.preventDefault(); exec("underline"); }} className={btnCls}><Underline size={12}/></button>
        <div className="w-px h-4 bg-slate-200 mx-1"/>
        <button type="button" onMouseDown={e => { e.preventDefault(); exec("insertUnorderedList"); }} className={btnCls}><List size={12}/></button>
        <button type="button" onMouseDown={e => { e.preventDefault(); exec("insertOrderedList"); }} className={btnCls}><ListOrdered size={12}/></button>
        <div className="w-px h-4 bg-slate-200 mx-1"/>
        <button type="button" onMouseDown={e => { e.preventDefault(); ref.current && (ref.current.innerHTML = ""); onChange(""); }} className={btnCls}><RotateCcw size={11}/></button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        className="min-h-[80px] px-3 py-2.5 text-sm text-slate-700 outline-none"
        style={{ lineHeight: "1.6" }}
      />
    </div>
  );
}

// ─── Edit Consultation Modal ───────────────────────────────────────────────────
function EditConsultationModal({ consultationId, row, onClose, onSaved, onEditPatient }) {
  const toast  = useToast();
  const master = useMasterData();
  const [localLists, setLocalLists] = useState(null);

  useEffect(() => {
    if (master && master !== "fallback") setLocalLists(master);
  }, [master]);

  const apiTypeMap = {
    complaints:"complaint", frequencies:"frequency", severities:"severity",
    durations:"diag_duration", diagnoses:"diagnosis",
    medicines:"medicine", doses:"dose", whens:"when",
    medFreqs:"med_frequency", medDurs:"med_duration",
  };

  const addToList = useCallback((key, value) => {
    setLocalLists(prev => {
      if (!prev) return prev;
      const list = prev[key] || [];
      if (list.includes(value)) return prev;
      return { ...prev, [key]: [...list, value] };
    });
    const apiType = apiTypeMap[key];
    if (apiType) api.addMaster({ type: apiType, value }).catch(() => {});
  }, []);

  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");

  const [consDate, setConsDate] = useState(row.date || "");
  const [vitals,   setVitals]   = useState({ height:"", weight:"", pulse:"", bp_systolic:"", bp_diastolic:"", temperature:"" });
  const setV = (k, v) => setVitals(p => ({ ...p, [k]: v }));

  const emptyC = () => ({ id: uid(), complaint:"", frequency:"", severity:"", duration:"", date:"" });
  const emptyD = () => ({ id: uid(), diagnosis:"", duration:"", date:"" });
  const emptyM = () => ({ id: uid(), medicine:"", dose:"", when:"", frequency:"", duration:"", notes:"" });

  const [complaints, setComplaints] = useState([emptyC()]);
  const [diagnoses,  setDiagnoses]  = useState([emptyD()]);
  const [medicines,  setMedicines]  = useState([emptyM()]);
  const [tests,      setTests]      = useState([]);
  const [advice,     setAdvice]     = useState("");
  const [diet,       setDiet]       = useState("");
  const [nxDate,     setNxDate]     = useState("");
  const [nxCount,    setNxCount]    = useState("");
  const [nxUnit,     setNxUnit]     = useState("Days");

  // Past History
  const [pastHistoryItems, setPastHistoryItems] = useState([]);
  const [pastHistoryList,  setPastHistoryList]  = useState([]);
  const [phDraft,          setPhDraft]          = useState("");
  const [showPhInput,      setShowPhInput]      = useState(false);
  const phInputRef = useRef(null);

  const commitPH = () => {
    const v = phDraft.trim();
    if (!v) return;
    setPastHistoryItems(p => [...p, v]);
    if (!pastHistoryList.includes(v)) {
      setPastHistoryList(p => [...p, v]);
      api.addMaster({ type: "past_history", value: v }).catch(() => {});
    }
    setPhDraft("");
    setShowPhInput(false);
  };


  // Tests
  const [testQuery,    setTestQuery]    = useState("");
  const [allTestsList, setAllTestsList] = useState([]);
  const [newTestName,  setNewTestName]  = useState("");

  // Sync master lists once available
  useEffect(() => {
    if (master.tests?.length) setAllTestsList(master.tests);
    if (master.pastHistory?.length) setPastHistoryList(master.pastHistory);
  }, [master.tests, master.pastHistory]);

  // Template state
  const [compTemplates,   setCompTemplates]   = useState([]);
  const [diagTemplates,   setDiagTemplates]   = useState([]);
  const [medTemplates,    setMedTemplates]    = useState([]);
  const [adviceTemplates, setAdviceTemplates] = useState([]);
  const [dietTemplates,   setDietTemplates]   = useState([]);
  const [testTemplates,   setTestTemplates]   = useState([]);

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

  useEffect(() => {
    const mapRow = r => ({
      id: r.id, name: r.name,
      data: (() => { try { return JSON.parse(r.data); } catch { return r.data; } })(),
      createdAt: new Date(r.created_at).toLocaleDateString(),
    });
    Promise.all([
      api.getTemplates("complaint"), api.getTemplates("diagnosis"),
      api.getTemplates("medicine"),  api.getTemplates("advice"),
      api.getTemplates("diet"),      api.getTemplates("test"),
    ]).then(([c, d, m, a, di, t]) => {
      if (c?.status)  setCompTemplates(c.data.map(mapRow));
      if (d?.status)  setDiagTemplates(d.data.map(mapRow));
      if (m?.status)  setMedTemplates(m.data.map(mapRow));
      if (a?.status)  setAdviceTemplates(a.data.map(mapRow));
      if (di?.status) setDietTemplates(di.data.map(mapRow));
      if (t?.status)  setTestTemplates(t.data.map(mapRow));
    }).catch(() => {});
  }, []);

  const toggleTest = t => setTests(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t]);
  const filteredTests = allTestsList.filter(t => t.toLowerCase().includes(testQuery.toLowerCase()));
  const commitAddTest = () => {
    const v = newTestName.trim().toUpperCase();
    if (!v) return;
    if (!allTestsList.includes(v)) {
      setAllTestsList(p => [...p, v]);
      api.addMaster({ type: "test", value: v }).catch(() => {});
    }
    if (!tests.includes(v)) setTests(p => [...p, v]);
    setNewTestName("");
  };
  // Active rows for pickers
  const [activeC, setActiveC] = useState(null);
  const [activeD, setActiveD] = useState(null);
  const [activeM, setActiveM] = useState(null);

  // Section refs for panel anchoring
  const cRef = useRef(null);
  const dRef = useRef(null);
  const mRef = useRef(null);

  useEffect(() => {
    api.getConsultation(consultationId).then(res => {
      if (res.status) {
        const d = res.data;
        setConsDate(d.consultation_date || "");
        setVitals({ height:d.height||"", weight:d.weight||"", pulse:d.pulse||"", bp_systolic:d.bp_systolic||"", bp_diastolic:d.bp_diastolic||"", temperature:d.temperature||"" });
        setPastHistoryItems(Array.isArray(d.past_history) ? d.past_history : []);
        setComplaints(d.complaints?.filter(c=>c.complaint).length
          ? [...d.complaints.filter(c=>c.complaint).map(c=>({id:uid(),complaint:c.complaint||"",frequency:c.frequency||"",severity:c.severity||"",duration:c.duration||"",date:c.date||""})), emptyC()]
          : [emptyC()]);
        setDiagnoses(d.diagnoses?.filter(x=>x.diagnosis).length
          ? [...d.diagnoses.filter(x=>x.diagnosis).map(x=>({id:uid(),diagnosis:x.diagnosis||"",duration:x.duration||"",date:x.date||""})), emptyD()]
          : [emptyD()]);
        setMedicines(d.medicines?.filter(m=>m.medicine).length
          ? [...d.medicines.filter(m=>m.medicine).map(m=>({id:uid(),medicine:m.medicine||"",dose:m.dose||"",when:m.timing||"",frequency:m.frequency||"",duration:m.duration||"",notes:m.notes||""})), emptyM()]
          : [emptyM()]);
        setTests(d.tests || []);
        setAdvice(d.advice || "");
        setDiet(d.diet || "");
        setNxDate(d.next_visit_date || "");
        setNxCount(d.next_visit_count ? String(d.next_visit_count) : "");
        setNxUnit(d.next_visit_unit || "Days");
      }
    }).finally(() => setLoading(false));
  }, [consultationId]);

  // Picker handlers
  const handleComplaintSelect = useCallback((field, val) => {
    if (!activeC) return;
    setComplaints(p => {
      const u = p.map(r => r.id === activeC ? { ...r, [field]: val } : r);
      if (field === "complaint" && p[p.length-1].id === activeC) return [...u, emptyC()];
      return u;
    });
  }, [activeC]);

  const handleDiagSelect = useCallback((field, val) => {
    if (!activeD) return;
    setDiagnoses(p => {
      const u = p.map(r => r.id === activeD ? { ...r, [field]: val } : r);
      if (field === "diagnosis" && p[p.length-1].id === activeD) return [...u, emptyD()];
      return u;
    });
  }, [activeD]);

  const handleMedSelect = useCallback((field, val) => {
    if (!activeM) return;
    setMedicines(p => {
      const u = p.map(r => r.id === activeM ? { ...r, [field]: val } : r);
      if (field === "medicine" && p[p.length-1].id === activeM) return [...u, emptyM()];
      return u;
    });
  }, [activeM]);

  const delC = id => setComplaints(p => { const x=p.filter(r=>r.id!==id); if(activeC===id)setActiveC(null); return x.length?x:[emptyC()]; });
  const delD = id => setDiagnoses(p => { const x=p.filter(r=>r.id!==id); if(activeD===id)setActiveD(null); return x.length?x:[emptyD()]; });
  const delM = id => setMedicines(p => { const x=p.filter(r=>r.id!==id); if(activeM===id)setActiveM(null); return x.length?x:[emptyM()]; });

  const activateC = id => { setActiveC(id); setActiveD(null); setActiveM(null); };
  const activateD = id => { setActiveD(id); setActiveC(null); setActiveM(null); };
  const activateM = id => { setActiveM(id); setActiveC(null); setActiveD(null); };

  const handleSave = async () => {
    setSaving(true); setError("");
    try {
      const res = await api.updateConsultation(consultationId, {
        consultation_date: consDate,
        vitals:     { height:vitals.height, weight:vitals.weight, pulse:vitals.pulse, bp_systolic:vitals.bp_systolic, bp_diastolic:vitals.bp_diastolic, temperature:vitals.temperature },
        past_history: pastHistoryItems,
        complaints: complaints.filter(c=>c.complaint.trim()),
        diagnoses:  diagnoses.filter(d=>d.diagnosis.trim()),
        medicines:  medicines.filter(m=>m.medicine.trim()),
        tests:      tests.filter(t=>t.trim()),
        advice,
        diet,
        next_visit_date:  nxDate  || null,
        next_visit_count: nxCount ? parseInt(nxCount) : null,
        next_visit_unit:  nxUnit  || null,
      });
      if (res.status) { toast.show("Consultation updated.", "success"); onSaved(); onClose(); }
      else setError(res.message || "Failed to update.");
    } catch { setError("Network error."); }
    finally { setSaving(false); }
  };

  const TH = ({ children, w }) => <th className={`text-left px-2 py-2 text-[11px] font-medium text-slate-400 border-b border-slate-100 ${w||""}`}>{children}</th>;

  const activeCRow = complaints.find(r => r.id === activeC);
  const activeDRow = diagnoses.find(r => r.id === activeD);
  const activeMRow = medicines.find(r => r.id === activeM);

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col z-10 overflow-hidden animate-scale-in">

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <Avatar name={row.patient}/>
            <div>
              <p className="text-sm font-semibold text-slate-800">{row.patient}</p>
              <p className="text-xs text-slate-400">{row.doctor}{row.gender&&` · ${row.gender}`}{row.age&&` · ${row.age}`}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-3 shrink-0">
            {row.patientId && (
              <button onClick={onEditPatient} className="h-8 px-3 border border-slate-200 rounded-xl text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition-colors">
                <Pencil size={11}/> Edit Patient
              </button>
            )}
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50"><X size={14}/></button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {loading && <div className="flex items-center justify-center py-16 gap-2 text-slate-400"><Loader2 size={18} className="animate-spin"/> Loading consultation…</div>}

          {!loading && (
            <>
              {/* Date */}
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Consultation Date</label>
                <input type="date" value={consDate} onChange={e=>setConsDate(e.target.value)}
                  className="h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
              </div>

              {/* Vitals */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Vitals</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {k:"height",      label:"Height (cm)", ph:"166"},
                    {k:"weight",      label:"Weight (kg)", ph:""},
                    {k:"pulse",       label:"Pulse (bpm)", ph:""},
                    {k:"bp_systolic", label:"BP Systolic", ph:""},
                    {k:"bp_diastolic",label:"BP Diastolic",ph:""},
                    {k:"temperature", label:"Temp (°F)",   ph:""},
                  ].map(f=>(
                    <div key={f.k}>
                      <label className="text-[11px] text-slate-400 mb-0.5 block">{f.label}</label>
                      <input type="number" value={vitals[f.k]} onChange={e=>setV(f.k,e.target.value)} placeholder={f.ph}
                        className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 placeholder:text-slate-300"/>
                    </div>
                  ))}
                </div>
              </div>

              {/* Past History */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Past History</p>
                  <button type="button"
                    onClick={() => { setShowPhInput(true); setTimeout(() => phInputRef.current?.focus(), 50); }}
                    className="w-5 h-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center text-sm leading-none transition-colors">+</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {pastHistoryItems.map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-medium">
                      {item}
                      <button type="button" onClick={() => setPastHistoryItems(p => p.filter((_,idx) => idx !== i))}
                        className="ml-0.5 text-blue-400 hover:text-red-500 transition-colors leading-none text-base">×</button>
                    </span>
                  ))}
                  {showPhInput && (
                    <div className="flex items-center gap-1">
                      <input ref={phInputRef} value={phDraft} onChange={e => setPhDraft(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") { e.preventDefault(); commitPH(); }
                          if (e.key === "Escape") { setShowPhInput(false); setPhDraft(""); }
                        }}
                        placeholder="Type and press Enter…"
                        className="h-7 border border-blue-400 rounded-full px-3 text-xs outline-none focus:ring-1 focus:ring-blue-200 bg-white text-slate-700 placeholder:text-slate-400"
                        style={{ minWidth: 180 }}/>
                      <button type="button" onClick={commitPH} disabled={!phDraft.trim()}
                        className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-full font-medium transition-colors">Add</button>
                      <button type="button" onClick={() => { setShowPhInput(false); setPhDraft(""); }}
                        className="h-7 px-2 text-xs text-slate-400 hover:text-slate-600 rounded-full transition-colors">Cancel</button>
                    </div>
                  )}
                  {pastHistoryItems.length === 0 && !showPhInput && (
                    <p className="text-xs text-slate-400">No past history recorded. Click + to add.</p>
                  )}
                </div>
                {pastHistoryList.filter(h => !pastHistoryItems.includes(h)).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1.5">Quick add</p>
                    <div className="flex flex-wrap gap-1.5">
                      {pastHistoryList.filter(h => !pastHistoryItems.includes(h)).map(h => (
                        <button key={h} type="button" onClick={() => setPastHistoryItems(p => [...p, h])}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors">
                          + {h}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ── Complaints with inline picker ── */}
              <div ref={cRef}>
                <ModalSectionHeader
                  title="Chief Complaints"
                  icon={<Stethoscope size={12}/>}
                  templates={compTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("complaint", t, setCompTemplates);
                    else return complaints.filter(c => c.complaint);
                  }}
                  onLoadTemplate={(t) => setComplaints([...t.data.map(r => ({...r, id: uid()})), emptyC()])}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setCompTemplates)}
                  onAddRow={() => setComplaints(p => [...p, emptyC()])}
                />
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full border-collapse">
                    <thead><tr><TH>Complaint</TH><TH w="w-28">Frequency</TH><TH w="w-24">Severity</TH><TH w="w-24">Duration</TH><TH w="w-28">Date</TH><TH w="w-8"/></tr></thead>
                    <tbody>
                      {complaints.map(c=>(
                        <tr key={c.id} className={`border-b border-slate-50 last:border-b-0 transition-colors ${activeC===c.id?"bg-blue-50":"hover:bg-slate-50/50"}`}>
                          <td className="px-1 py-1">
                            <input readOnly value={c.complaint} placeholder="Click to select…" className={greenInput}
                              onClick={()=>activateC(c.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input readOnly value={c.frequency} placeholder="" className={plainInput}
                              onClick={()=>activateC(c.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input readOnly value={c.severity} placeholder="" className={plainInput}
                              onClick={()=>activateC(c.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input readOnly value={c.duration} placeholder="" className={plainInput}
                              onClick={()=>activateC(c.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input type="date" value={c.date||""} onChange={e => setComplaints(p => p.map(r => r.id===c.id ? {...r, date:e.target.value} : r))}
                              className="w-full h-[30px] border border-slate-200 rounded-lg px-2 text-xs outline-none focus:border-blue-400"/>
                          </td>
                          <td className="px-1 text-center">
                            {c.complaint&&<button onClick={()=>delC(c.id)} className="text-slate-300 hover:text-red-500 text-lg leading-none transition-colors">×</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {activeC && activeCRow && (
                  <ComplaintPanel cardRef={cRef} row={activeCRow} onSelect={handleComplaintSelect} onClose={()=>setActiveC(null)} lists={localLists || master} onAddToList={addToList}/>
                )}
              </div>

              {/* ── Diagnosis with inline picker ── */}
              <div ref={dRef}>
                <ModalSectionHeader
                  title="Diagnosis"
                  templates={diagTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("diagnosis", t, setDiagTemplates);
                    else return diagnoses.filter(d => d.diagnosis);
                  }}
                  onLoadTemplate={(t) => setDiagnoses([...t.data.map(r => ({...r, id: uid()})), emptyD()])}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setDiagTemplates)}
                  onAddRow={() => setDiagnoses(p => [...p, emptyD()])}
                />
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full border-collapse">
                    <thead><tr><TH>Diagnosis</TH><TH w="w-36">Duration</TH><TH w="w-28">Date</TH><TH w="w-8"/></tr></thead>
                    <tbody>
                      {diagnoses.map(d=>(
                        <tr key={d.id} className={`border-b border-slate-50 last:border-b-0 transition-colors ${activeD===d.id?"bg-blue-50":"hover:bg-slate-50/50"}`}>
                          <td className="px-1 py-1">
                            <input readOnly value={d.diagnosis} placeholder="Click to select…" className={greenInput}
                              onClick={()=>activateD(d.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input readOnly value={d.duration} placeholder="" className={plainInput}
                              onClick={()=>activateD(d.id)}/>
                          </td>
                          <td className="px-1 py-1">
                            <input type="date" value={d.date||""} onChange={e => setDiagnoses(p => p.map(r => r.id===d.id ? {...r, date:e.target.value} : r))}
                              className="w-full h-[30px] border border-slate-200 rounded-lg px-2 text-xs outline-none focus:border-blue-400"/>
                          </td>
                          <td className="px-1 text-center">
                            {d.diagnosis&&<button onClick={()=>delD(d.id)} className="text-slate-300 hover:text-red-500 text-lg leading-none transition-colors">×</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {activeD && activeDRow && (
                  <DiagnosisPanel cardRef={dRef} row={activeDRow} onSelect={handleDiagSelect} onClose={()=>setActiveD(null)} lists={localLists || master} onAddToList={addToList}/>
                )}
              </div>

              {/* ── Rx with inline picker ── */}
              <div ref={mRef}>
                <ModalSectionHeader
                  title="Rx"
                  icon={<Pill size={12}/>}
                  templates={medTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("medicine", t, setMedTemplates);
                    else return medicines.filter(m => m.medicine);
                  }}
                  onLoadTemplate={(t) => setMedicines([...t.data.map(r => ({...r, id: uid()})), emptyM()])}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setMedTemplates)}
                  onAddRow={() => setMedicines(p => [...p, emptyM()])}
                />
                <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
                  <table className="w-full border-collapse" style={{minWidth:620}}>
                    <thead><tr><TH>Medicine</TH><TH w="w-20">Dose</TH><TH w="w-24">When</TH><TH w="w-24">Freq</TH><TH w="w-20">Dur</TH><TH w="w-32">Notes</TH><TH w="w-8"/></tr></thead>
                    <tbody>
                      {medicines.map(m=>(
                        <tr key={m.id} className={`border-b border-slate-50 last:border-b-0 transition-colors ${activeM===m.id?"bg-blue-50":"hover:bg-slate-50/50"}`}>
                          <td className="px-1 py-1"><input readOnly value={m.medicine}  placeholder="Click to select…" className={greenInput} onClick={()=>activateM(m.id)}/></td>
                          <td className="px-1 py-1"><input readOnly value={m.dose}      placeholder="" className={plainInput} onClick={()=>activateM(m.id)}/></td>
                          <td className="px-1 py-1"><input readOnly value={m.when}      placeholder="" className={plainInput} onClick={()=>activateM(m.id)}/></td>
                          <td className="px-1 py-1"><input readOnly value={m.frequency} placeholder="" className={plainInput} onClick={()=>activateM(m.id)}/></td>
                          <td className="px-1 py-1"><input readOnly value={m.duration}  placeholder="" className={plainInput} onClick={()=>activateM(m.id)}/></td>
                          <td className="px-1 py-1">
                            <input value={m.notes||""} onChange={e => setMedicines(p => p.map(r => r.id===m.id ? {...r, notes:e.target.value} : r))}
                              placeholder="" className="w-full h-[30px] border border-slate-200 rounded-lg px-2 text-xs outline-none focus:border-blue-400 bg-white"/>
                          </td>
                          <td className="px-1 text-center">
                            {m.medicine&&<button onClick={()=>delM(m.id)} className="text-slate-300 hover:text-red-500 text-lg leading-none transition-colors">×</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {activeM && activeMRow && (
                  <MedicinePanel cardRef={mRef} row={activeMRow} onSelect={handleMedSelect} onClose={()=>setActiveM(null)} lists={localLists || master} onAddToList={addToList}/>
                )}
              </div>

              {/* Tests */}
              <div>
                <ModalSectionHeader
                  title="Tests Requested"
                  icon={<FlaskConical size={12}/>}
                  templates={testTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("test", t, setTestTemplates);
                    else return tests;
                  }}
                  onLoadTemplate={(t) => {
                    const loaded = Array.isArray(t.data) ? t.data : [];
                    setTests(p => [...new Set([...p, ...loaded])]);
                  }}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setTestTemplates)}
                />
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
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commitAddTest(); } }}
                    placeholder="Add new test…"
                    className="flex-1 h-9 border border-dashed border-blue-400 rounded-xl px-3 text-sm outline-none focus:border-blue-500 bg-white"
                  />
                  <button onClick={commitAddTest} disabled={!newTestName.trim()}
                    className="h-9 px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm rounded-xl flex items-center gap-1 font-medium transition-colors">
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {filteredTests.map(t => (
                    <button key={t} type="button" onClick={() => toggleTest(t)}
                      className={`text-xs px-3 py-1 rounded-full border transition-colors ${tests.includes(t) ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 bg-white hover:bg-slate-50"}`}>
                      {t}
                    </button>
                  ))}
                </div>
                {tests.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">Selected:</p>
                    <div className="flex flex-wrap gap-2">
                      {tests.map(t => (
                        <span key={t} className="text-xs px-3 py-1 rounded-full bg-blue-600 text-white flex items-center gap-1">
                          {t}<button type="button" onClick={() => toggleTest(t)} className="ml-0.5 hover:opacity-70">×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Advice */}
              <div>
                <ModalSectionHeader
                  title="Advice"
                  icon={<FileText size={12}/>}
                  templates={adviceTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("advice", t, setAdviceTemplates);
                    else return advice;
                  }}
                  onLoadTemplate={(t) => setAdvice(typeof t.data === "string" ? t.data : advice)}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setAdviceTemplates)}
                />
                <AdviceEditor value={advice} onChange={setAdvice}/>
              </div>

              {/* Diet & Exercise */}
              <div>
                <ModalSectionHeader
                  title="Diet & Exercise"
                  icon={<FileText size={12}/>}
                  templates={dietTemplates}
                  onSaveTemplate={(t) => {
                    if (t) saveTemplateToAPI("diet", t, setDietTemplates);
                    else return diet;
                  }}
                  onLoadTemplate={(t) => setDiet(typeof t.data === "string" ? t.data : diet)}
                  onDeleteTemplate={(id) => deleteTemplateFromAPI(id, setDietTemplates)}
                />
                <AdviceEditor value={diet} onChange={setDiet}/>
              </div>

              {/* Next Visit */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Next Visit</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 mb-1 block">In (count + unit)</label>
                    <div className="flex gap-1.5">
                      <input type="number" value={nxCount} onChange={e=>setNxCount(e.target.value)} min="1" placeholder="e.g. 2"
                        className="w-16 h-9 border border-slate-200 rounded-xl px-2 text-sm outline-none focus:border-blue-400"/>
                      <select value={nxUnit} onChange={e=>setNxUnit(e.target.value)}
                        className="flex-1 h-9 border border-slate-200 rounded-xl px-2 text-sm outline-none focus:border-blue-400 bg-white text-slate-700">
                        {["Days","Weeks","Months"].map(u=><option key={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 mb-1 block">Or on specific date</label>
                    <input type="date" value={nxDate} onChange={e=>setNxDate(e.target.value)}
                      className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
                  </div>
                </div>
              </div>

              {/* Attachments */}
              <AttachmentsSection consultationId={consultationId} />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 shrink-0">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-3">{error}</p>}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button onClick={handleSave} disabled={saving||loading}
              className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
              {saving?<><Loader2 size={13} className="animate-spin"/>Saving…</>:"Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Walk-in Patient Registration Modal ───────────────────────────────────────
function WalkInModal({ consultationId, onClose, onLinked }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", phone: "", gender: "", age: "", age_unit: "Years", city: "" });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) { setError("Name and phone are required."); return; }
    setSaving(true); setError("");
    try {
      const pRes = await api.createPatient(form);
      if (!pRes.status) { setError(pRes.message || "Failed to create patient."); return; }
      const patientId = pRes.data?.id || pRes.id;
      const lRes = await api.linkConsultationPatient(consultationId, patientId);
      if (lRes.status) {
        toast.show(`${form.name} registered and linked.`, "success");
        onLinked(patientId, form.name, form);
        onClose();
      } else {
        setError(lRes.message || "Patient created but failed to link.");
      }
    } catch { setError("Network error."); }
    finally { setSaving(false); }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600"><UserPlus size={14}/></div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Register Walk-in Patient</h3>
              <p className="text-xs text-slate-400 mt-0.5">Creates a patient record and links this consultation</p>
            </div>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={15}/></button>
        </div>
        <div className="px-5 py-4 space-y-3.5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name *</label>
              <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Ramesh Das"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone *</label>
              <input value={form.phone} onChange={e => set("phone", e.target.value)} type="tel" placeholder="98765XXXXX"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
              <div className="flex gap-1.5">
                {["M","F","Other"].map(g => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`flex-1 h-9 text-xs rounded-xl border font-medium transition-all ${form.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>{g}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Age</label>
              <div className="flex gap-1.5">
                <input value={form.age} onChange={e => set("age", e.target.value)} type="number" min="0" placeholder="—"
                  className="w-16 h-9 border border-slate-200 rounded-xl px-2 text-sm outline-none focus:border-blue-400"/>
                <select value={form.age_unit} onChange={e => set("age_unit", e.target.value)}
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 bg-white text-slate-700">
                  {["Years","Months","Days"].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
            <input value={form.city} onChange={e => set("city", e.target.value)} placeholder="e.g. Guwahati"
              className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-9 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={13} className="animate-spin"/> Saving…</> : <><UserPlus size={13}/> Register & Link</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function AppointmentList() {
  const { user } = useAuth();
  const myName   = doctorName(user);
  const canView             = useCan("appointments", "view");
  const canEditConsultation = useCan("appointments", "edit");
  const canPrint            = useCan("appointments", "view");
  const canAddPatient       = useCan("patients", "add");

  const [consultations, setConsultations] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [tab,           setTab]           = useState("All");
  const [q,             setQ]             = useState("");
  const [viewRow,       setViewRow]       = useState(null);
  const [editConsRow,   setEditConsRow]   = useState(null);
  const [editPatient,   setEditPatient]   = useState(null);
  const [walkInRow,     setWalkInRow]     = useState(null);
  const [printConsult,  setPrintConsult]  = useState(null); // { consultation, row }

  const [clinicData,           setClinicData]           = useState(null);
  const [consultTemplateSettings, setConsultTemplateSettings] = useState({ consult_template: 1, consult_header: "", consult_footer: "" });

  const todayIso = new Date().toISOString().split("T")[0];
  const _tom = new Date(); _tom.setDate(_tom.getDate() + 1);
  const tomorrowIso = _tom.toISOString().split("T")[0];
  const thisMonthPrefix = todayIso.slice(0, 7);

  useEffect(() => {
    api.getAllConsultations().then(res => {
      if (res.status) setConsultations(res.data);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const doctorUserId = getDoctorId(user);
    if (!doctorUserId) return;
    api.getClinicSettings(doctorUserId).then(res => { if (res.status) setClinicData(res.data); });
    api.getClinicConsultTemplate(doctorUserId).then(res => { if (res.status) setConsultTemplateSettings(res.data); });
  }, [user]);

  const rows = consultations.map(c => ({
    id:        c.id,
    displayId: `#${String(c.consultation_seq ?? c.id).padStart(4, "0")}`,
    patientId: c.patient_id || c.p_id || null,
    patient:   c.patient_name || "Walk-in Patient",
    phone:     c.patient_phone || "",
    gender:    c.gender || "",
    age:       c.age ? `${c.age} ${c.age_unit || ""}`.trim() : "",
    age_raw:   c.age || "",
    age_unit:  c.age_unit || "Years",
    city:      c.city || "",
    address:   c.address || "",
    pin:       c.pin || "",
    doctor:    c.doctor_name || myName,
    date:        c.consultation_date,
    isToday:     c.consultation_date === todayIso,
    isTomorrow:  c.consultation_date === tomorrowIso,
    creator_name: c.creator_name || null,
    creator_role: c.creator_role || null,
    created_by:   c.created_by || null,
  }));

  const todayCount    = rows.filter(r => r.isToday).length;
  const tomorrowCount = rows.filter(r => r.isTomorrow).length;
  const thisMonthCount = rows.filter(r => r.date?.startsWith(thisMonthPrefix)).length;
  const counts        = { All: rows.length, Today: todayCount, Tomorrow: tomorrowCount };

  const visible = rows.filter(r => {
    const matchTab = tab === "All" || (tab === "Today" && r.isToday) || (tab === "Tomorrow" && r.isTomorrow);
    const lq = q.toLowerCase();
    const matchQ = !lq || r.patient.toLowerCase().includes(lq) || r.doctor.toLowerCase().includes(lq);
    return matchTab && matchQ;
  });

  const handleSavePatient = (updated) => {
    setConsultations(prev => prev.map(c =>
      (c.patient_id === updated.id || c.p_id === updated.id)
        ? { ...c, patient_name: updated.name, gender: updated.gender || c.gender, age: updated.age || c.age, age_unit: updated.age_unit || c.age_unit, city: updated.city || c.city, patient_phone: updated.phone }
        : c
    ));
    setEditPatient(null);
  };

  const handleLinked = (patientId, patientName, form) => {
    setConsultations(prev => prev.map(c =>
      c.id === walkInRow?.id
        ? { ...c, patient_id: patientId, patient_name: patientName, gender: form.gender, age: form.age, age_unit: form.age_unit, city: form.city, patient_phone: form.phone }
        : c
    ));
  };

  const todayLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const statCards = [
    { label: "All Time",    value: rows.length,    icon: <ClipboardList size={18}/>, color: "text-blue-600",   bg: "bg-blue-50",   border: "border-blue-100"   },
    { label: "Today",       value: todayCount,     icon: <Clock size={18}/>,         color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100" },
    { label: "This Month",  value: thisMonthCount, icon: <Activity size={18}/>,      color: "text-violet-600",  bg: "bg-violet-50",  border: "border-violet-100"  },
  ];

  return (
    <DashboardLayout>
      {/* ── Page header ── */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3 animate-fade-in">
        <div className="flex items-center gap-3">
          {clinicData?.clinic_logo ? (
            <img src={clinicData.clinic_logo} alt="clinic" className="w-11 h-11 rounded-xl object-contain border border-slate-200 shrink-0"/>
          ) : (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white text-base font-bold shrink-0">
              {(clinicData?.clinic_name || "C")[0].toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Consultations</h1>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Calendar size={11}/>{todayLabel}
            </p>
          </div>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input
            value={q} onChange={e => setQ(e.target.value)}
            placeholder="Search patient or doctor…"
            className="h-9 pl-9 pr-4 w-60 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
          />
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-3 gap-4 mb-5 animate-fade-in" style={{ animationDelay: "0.05s" }}>
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <SkeletonStat key={i}/>)
          : statCards.map(s => (
              <div key={s.label} className={`bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow`}>
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${s.bg} border ${s.border} shrink-0`}>
                  <span className={s.color}>{s.icon}</span>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">{s.label}</p>
                  <p className={`text-2xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
                </div>
              </div>
            ))
        }
      </div>

      {/* ── Table card ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-fade-in" style={{ animationDelay: "0.1s" }}>
        {/* Tab bar */}
        <div className="flex items-center gap-0.5 px-5 pt-4 pb-0 border-b border-slate-100">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-xl border-b-2 transition-all whitespace-nowrap ${
                tab === t
                  ? "border-blue-600 text-blue-600 bg-blue-50/40"
                  : "border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              }`}>
              {t}
              <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center transition-colors ${
                tab === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"
              }`}>
                {counts[t]}
              </span>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wide w-16">ID</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Patient</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Doctor</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Date</th>
                <th className="px-5 py-3.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wide text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 8 }).map((_, i) => <SkeletonPatientRow key={i}/>)}

              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                        <ClipboardList size={22} className="text-slate-400"/>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-500">No consultations found</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {tab === "Today" ? "No consultations scheduled for today." : tab === "Tomorrow" ? "No consultations scheduled for tomorrow." : q ? "Try a different search term." : "Consultations will appear here once added."}
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {!loading && visible.map((a, i) => (
                <tr
                  key={a.id}
                  className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70 transition-colors group animate-fade-in"
                  style={{ animationDelay: `${i * 0.02}s` }}
                >
                  {/* ID */}
                  <td className="px-5 py-4">
                    <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">{a.displayId}</span>
                  </td>

                  {/* Patient */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={a.patient}/>
                      <div>
                        <p className="text-sm font-semibold text-slate-800 leading-5">{a.patient}</p>
                        {(a.gender || a.age) && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            {[a.gender === "M" ? "Male" : a.gender === "F" ? "Female" : a.gender, a.age].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {a.creator_name && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-500 font-medium border border-slate-200 mt-1 inline-block" title={`ID: ${a.created_by}`}>
                            Recorded by: {a.creator_name} ({a.creator_role})
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Doctor */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      {clinicData?.clinic_logo ? (
                        <img src={clinicData.clinic_logo} alt="clinic" className="w-7 h-7 rounded-lg object-contain border border-slate-200 shrink-0"/>
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                          {(clinicData?.clinic_name || "C")[0].toUpperCase()}
                        </div>
                      )}
                      <p className="text-sm text-slate-700">{a.doctor}</p>
                    </div>
                  </td>

                  {/* Date */}
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Calendar size={11} className="text-slate-400 shrink-0"/>
                        <span>{fmtDate(a.date)}</span>
                      </div>
                      {a.isToday && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 w-fit">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"/>TODAY
                        </span>
                      )}
                      {a.isTomorrow && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-100 w-fit">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"/>TOMORROW
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 justify-end">
                      {!a.patientId && canAddPatient && (
                        <button
                          onClick={() => setWalkInRow(a)}
                          title="Register walk-in patient"
                          className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center gap-1.5 text-xs font-medium transition-all"
                        >
                          <UserPlus size={12}/> Register
                        </button>
                      )}
                      {canView && (
                        <button
                          onClick={() => setViewRow({ id: a.id, row: a })}
                          title="View consultation"
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all"
                        >
                          <Eye size={14}/>
                        </button>
                      )}
                      {canPrint && (
                        <button
                          title="Print prescription"
                          onClick={() => api.getConsultation(a.id).then(res => { if (res.status) setPrintConsult({ consultation: res.data, row: a }); })}
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 hover:border-slate-300 transition-all"
                        >
                          <Printer size={13}/>
                        </button>
                      )}
                      {canEditConsultation && (
                        <button
                          onClick={() => setEditConsRow({ id: a.id, row: a })}
                          title="Edit consultation"
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-all"
                        >
                          <Pencil size={13}/>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer count */}
        {!loading && visible.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-600">{visible.length}</span> of <span className="font-semibold text-slate-600">{rows.length}</span> records
            </p>
            {tab === "Today" && todayCount > 0 && (
              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"/>
                {todayCount} today
              </span>
            )}
            {tab === "Tomorrow" && tomorrowCount > 0 && (
              <span className="text-xs text-amber-600 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"/>
                {tomorrowCount} tomorrow
              </span>
            )}
          </div>
        )}
      </div>

      {viewRow && (
        <ViewConsultationModal
          consultationId={viewRow.id} row={viewRow.row}
          onClose={() => setViewRow(null)}
          onEditConsultation={canEditConsultation ? () => { const r = viewRow.row; setEditConsRow({ id: r.id, row: r }); setViewRow(null); } : null}
          onEditPatient={() => { const r = viewRow.row; if (!r.patientId) return; setEditPatient({ id: r.patientId, name: r.patient, phone: r.phone, gender: r.gender, age: r.age_raw, age_unit: r.age_unit, city: r.city, address: r.address, pin: r.pin }); setViewRow(null); }}
          onPrint={(data, row) => { setPrintConsult({ consultation: data, row }); setViewRow(null); }}
        />
      )}
      {editConsRow && (
        <EditConsultationModal
          consultationId={editConsRow.id} row={editConsRow.row}
          onClose={() => setEditConsRow(null)}
          onSaved={() => api.getAllConsultations().then(res => { if (res.status) setConsultations(res.data); })}
          onEditPatient={() => { const r = editConsRow.row; if (!r.patientId) return; setEditPatient({ id: r.patientId, name: r.patient, phone: r.phone, gender: r.gender, age: r.age_raw, age_unit: r.age_unit, city: r.city, address: r.address, pin: r.pin }); setEditConsRow(null); }}
        />
      )}
      {editPatient && (
        <EditPatientModal patient={editPatient} onClose={() => setEditPatient(null)} onSave={handleSavePatient}/>
      )}
      {walkInRow && (
        <WalkInModal
          consultationId={walkInRow.id}
          onClose={() => setWalkInRow(null)}
          onLinked={(pid, name, form) => { handleLinked(pid, name, form); setWalkInRow(null); }}
        />
      )}
      {printConsult && (
        <PrintConsultationModal
          consultation={printConsult.consultation}
          row={printConsult.row}
          clinic={clinicData}
          user={user}
          templateSettings={consultTemplateSettings}
          onClose={() => setPrintConsult(null)}
        />
      )}
    </DashboardLayout>
  );
}
