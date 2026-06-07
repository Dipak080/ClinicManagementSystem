import { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  CalendarPlus, Search, Loader2, X, Phone, Clock,
  Stethoscope, Trash2, CalendarDays, User, ChevronDown,
  CheckCircle2, Circle, Plus, Pencil,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import { useToast } from "../../context/ToastContext";
import { useAuth, useCan } from "../../context/AuthContext";

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtDate = (ds) => {
  if (!ds) return "—";
  const d   = new Date(ds + "T00:00:00");
  const MO  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${String(d.getDate()).padStart(2,"0")} ${MO[d.getMonth()]} ${d.getFullYear()}`;
};

const fmtTime = (ts) => {
  if (!ts) return null;
  const [h, m] = ts.split(":");
  const hr = parseInt(h);
  const ampm = hr >= 12 ? "PM" : "AM";
  const hr12 = hr % 12 || 12;
  return `${hr12}:${m} ${ampm}`;
};

const todayStr = () => new Date().toISOString().split("T")[0];

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  if (status === "visited") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 size={10}/> Visited
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200">
      <Circle size={10}/> Pending
    </span>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ name, size = 8 }) {
  const ch   = (name || "?")[0].toUpperCase();
  const colors = ["from-blue-500 to-blue-700","from-purple-500 to-purple-700","from-emerald-500 to-emerald-700","from-rose-500 to-rose-700","from-amber-500 to-amber-700"];
  const color  = colors[ch.charCodeAt(0) % colors.length];
  return (
    <div className={`w-${size} h-${size} rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
      {ch}
    </div>
  );
}

// ── Edit Appointment Modal ────────────────────────────────────────────────────
function EditAppointmentModal({ appt, onClose, onSaved }) {
  const toast = useToast();
  const [apptDate, setApptDate] = useState(appt.appointment_date || "");
  const [apptTime, setApptTime] = useState(appt.appointment_time ? appt.appointment_time.slice(0, 5) : "");
  const [reason,   setReason]   = useState(appt.reason || "");
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");

  const handleSave = async () => {
    if (!apptDate) { setError("Appointment date is required."); return; }
    setSaving(true);
    setError("");
    try {
      const res = await api.updateAppointment(appt.id, {
        appointment_date: apptDate,
        appointment_time: apptTime || null,
        reason,
      });
      if (res.status) {
        toast.show("Appointment updated.", "success");
        onSaved(res.data);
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
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Pencil size={14}/>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Edit Appointment</h3>
              <p className="text-xs text-slate-400 truncate max-w-[200px]">{appt.patient_name}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
            <X size={14}/>
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-3">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Date <span className="text-red-400">*</span></label>
              <input type="date" value={apptDate} onChange={e => setApptDate(e.target.value)}
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Time <span className="text-slate-400 font-normal">(optional)</span></label>
              <input type="time" value={apptTime} onChange={e => setApptTime(e.target.value)}
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Reason / Notes <span className="text-slate-400 font-normal">(optional)</span></label>
            <input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Fever, Follow-up…"
              className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={14} className="animate-spin"/> Saving…</> : <><Pencil size={13}/> Save Changes</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Book Appointment Modal ────────────────────────────────────────────────────
function BookAppointmentModal({ onClose, onSaved }) {
  const toast = useToast();

  // Mode: "search" = pick existing patient, "new" = enter new patient details
  const [mode, setMode] = useState("search");

  // Patient search
  const [searchQ,   setSearchQ]   = useState("");
  const [searchRes, setSearchRes] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selPatient, setSelPatient] = useState(null); // existing patient selected

  // New patient form
  const EMPTY_PT = { name:"", phone:"", gender:"", age:"", age_unit:"Years", city:"", address:"", pin:"" };
  const [ptForm, setPtForm] = useState(EMPTY_PT);
  const setPt = (k, v) => setPtForm(p => ({ ...p, [k]: v }));

  // Appointment fields
  const [apptDate, setApptDate] = useState(todayStr());
  const [apptTime, setApptTime] = useState("");
  const [reason,   setReason]   = useState("");
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");

  // Patient search effect
  useEffect(() => {
    const q = searchQ.trim();
    if (q.length < 2) { setSearchRes([]); return; }
    setSearching(true);
    const t = setTimeout(() => {
      api.getPatients({ search: q })
        .then(res => setSearchRes(res.status && res.data?.length ? res.data.slice(0, 6) : []))
        .catch(() => setSearchRes([]))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(t);
  }, [searchQ]);

  const handleSave = async () => {
    setError("");
    // Determine patient name/phone for validation
    const name  = mode === "search" ? selPatient?.name  : ptForm.name.trim();
    const phone = mode === "search" ? selPatient?.phone : ptForm.phone.trim();

    if (!name)      { setError("Patient name is required.");      return; }
    if (!apptDate)  { setError("Appointment date is required.");  return; }

    setSaving(true);
    try {
      const payload = {
        appointment_date: apptDate,
        appointment_time: apptTime || null,
        reason,
        ...(mode === "search" && selPatient
          ? {
              patient_id:    selPatient.id,
              patient_name:  selPatient.name,
              patient_phone: selPatient.phone || "",
              patient_gender:selPatient.gender || "",
              patient_age:   selPatient.age    || "",
              patient_age_unit: selPatient.age_unit || "Years",
              patient_city:  selPatient.city   || "",
              patient_address: selPatient.address || "",
              patient_pin:   selPatient.pin    || "",
            }
          : {
              patient_name:    ptForm.name,
              patient_phone:   ptForm.phone,
              patient_gender:  ptForm.gender,
              patient_age:     ptForm.age,
              patient_age_unit:ptForm.age_unit,
              patient_city:    ptForm.city,
              patient_address: ptForm.address,
              patient_pin:     ptForm.pin,
            }
        ),
      };
      const res = await api.createAppointment(payload);
      if (res.status) {
        toast.show("Appointment booked.", "success");
        onSaved();
        onClose();
      } else {
        setError(res.message || "Failed to book appointment.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <CalendarPlus size={15}/>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Book Appointment</h3>
              <p className="text-xs text-slate-400">Schedule a patient visit</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
            <X size={14}/>
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          {/* Mode toggle */}
          <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
            {[["search","Search Existing"],["new","New Patient"]].map(([m, label]) => (
              <button key={m} type="button" onClick={() => { setMode(m); setSelPatient(null); setSearchQ(""); }}
                className={`flex-1 h-8 text-xs rounded-lg font-medium transition-all ${mode===m ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                {label}
              </button>
            ))}
          </div>

          {/* ── Search existing patient ── */}
          {mode === "search" && (
            <div>
              {selPatient ? (
                <div className="flex items-center gap-3 px-3 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
                  <Avatar name={selPatient.name} size={8}/>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{selPatient.name}</p>
                    <p className="text-xs text-slate-500">{selPatient.phone}{selPatient.age ? ` · ${selPatient.age} ${selPatient.age_unit||"yrs"}` : ""}</p>
                  </div>
                  <button onClick={() => setSelPatient(null)} className="p-1 text-slate-400 hover:text-red-500 transition-colors">
                    <X size={13}/>
                  </button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                    {searching && <Loader2 size={13} className="animate-spin absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"/>}
                    <input
                      value={searchQ} onChange={e => setSearchQ(e.target.value)}
                      placeholder="Search patient by name or phone…"
                      className="w-full h-10 pl-9 pr-4 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
                    />
                  </div>
                  {searchRes.length > 0 && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 mt-1.5 shadow-sm">
                      {searchRes.map(pt => (
                        <button key={pt.id} type="button" onClick={() => { setSelPatient(pt); setSearchQ(""); setSearchRes([]); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-blue-50 transition-colors text-left">
                          <Avatar name={pt.name} size={8}/>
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
                  {searchQ.length >= 2 && !searching && searchRes.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-2">No patients found</p>
                  )}
                  {searchQ.length < 2 && (
                    <p className="text-xs text-slate-400 mt-1.5">Type at least 2 characters to search</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── New patient form (same design, no vitals) ── */}
          {mode === "new" && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name <span className="text-red-400">*</span></label>
                <input value={ptForm.name} onChange={e => setPt("name", e.target.value)} placeholder="Patient full name"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Phone</label>
                  <input value={ptForm.phone} onChange={e => setPt("phone", e.target.value)} type="tel" placeholder="10-digit number"
                    className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
                  <div className="flex gap-1.5">
                    {["M","F","Other"].map(g => (
                      <button key={g} type="button" onClick={() => setPt("gender", g)}
                        className={`flex-1 h-9 text-xs rounded-xl border font-medium transition-all ${ptForm.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Age</label>
                  <div className="flex gap-1.5">
                    <input value={ptForm.age} onChange={e => setPt("age", e.target.value)} type="number" min="0" placeholder="0"
                      className="w-16 h-9 border border-slate-200 rounded-xl px-2 text-sm outline-none focus:border-blue-400"/>
                    <select value={ptForm.age_unit} onChange={e => setPt("age_unit", e.target.value)}
                      className="flex-1 h-9 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 bg-white text-slate-700">
                      {["Years","Months","Days"].map(u => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
                  <input value={ptForm.city} onChange={e => setPt("city", e.target.value)} placeholder="City"
                    className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
                  <input value={ptForm.address} onChange={e => setPt("address", e.target.value)} placeholder="Street address"
                    className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
                  <input value={ptForm.pin} onChange={e => setPt("pin", e.target.value)} type="number" placeholder="000000"
                    className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
                </div>
              </div>
            </div>
          )}

          {/* Separator */}
          <div className="border-t border-slate-100"/>

          {/* Appointment details */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Appointment Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Date <span className="text-red-400">*</span></label>
                <input type="date" value={apptDate} onChange={e => setApptDate(e.target.value)}
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Time <span className="text-slate-400 font-normal">(optional)</span></label>
                <input type="time" value={apptTime} onChange={e => setApptTime(e.target.value)}
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400"/>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Reason / Notes <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Fever, Follow-up, Routine checkup…"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={14} className="animate-spin"/> Booking…</> : <><CalendarPlus size={14}/> Book Appointment</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AppointmentBookings() {
  const navigate = useNavigate();
  const toast    = useToast();
  const { user } = useAuth();
  const canAdd    = useCan("appointments", "add");
  const canEdit   = useCan("appointments", "edit");
  const canDelete = useCan("appointments", "delete");

  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showBook,     setShowBook]     = useState(false);
  const [editAppt,     setEditAppt]     = useState(null);
  const [deleting,     setDeleting]     = useState(null);

  // Filters
  const [dateFilter,   setDateFilter]   = useState("today"); // today | all | YYYY-MM-DD
  const [statusFilter, setStatusFilter] = useState("all");   // all | pending | visited
  const [customDate,   setCustomDate]   = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFilter === "custom" && customDate) params.date = customDate;
      else if (dateFilter !== "all") params.date = dateFilter; // "today"
      else params.date = "all";

      if (statusFilter !== "all") params.status = statusFilter;

      const res = await api.getAppointments(params);
      if (res.status) setAppointments(res.data || []);
    } catch {
      toast.show("Failed to load appointments.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [dateFilter, statusFilter, customDate]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this appointment?")) return;
    setDeleting(id);
    try {
      const res = await api.deleteAppointment(id);
      if (res.status) {
        setAppointments(prev => prev.filter(a => a.id !== id));
        toast.show("Appointment deleted.", "success");
      } else {
        toast.show(res.message || "Delete failed.", "error");
      }
    } catch {
      toast.show("Network error.", "error");
    } finally {
      setDeleting(null);
    }
  };

  const handleConsultNow = (appt) => {
    // Build patient object from appointment data
    const patient = appt.patient_id
      ? {
          id:       parseInt(appt.patient_id),
          name:     appt.patient_name,
          phone:    appt.patient_phone || "",
          gender:   appt.patient_gender || "",
          age:      appt.patient_age || "",
          age_unit: appt.patient_age_unit || "Years",
          city:     appt.patient_city || "",
          address:  appt.patient_address || "",
          pin:      appt.patient_pin || "",
        }
      : {
          // Not yet in patients table — pass without id, will be created on consult save
          name:     appt.patient_name,
          phone:    appt.patient_phone || "",
          gender:   appt.patient_gender || "",
          age:      appt.patient_age || "",
          age_unit: appt.patient_age_unit || "Years",
          city:     appt.patient_city || "",
          address:  appt.patient_address || "",
          pin:      appt.patient_pin || "",
        };

    navigate("/consultations/create", {
      state: {
        patient,
        appointment_id: parseInt(appt.id),
      },
    });
  };

  // Counts for filter badges
  const pendingCount = appointments.filter(a => a.status === "pending").length;

  return (
    <DashboardLayout>
      {/* ── Page header ── */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Appointments</h1>
          <p className="text-xs text-slate-400 mt-0.5">Book and manage patient appointments</p>
        </div>
        {canAdd && (
          <button
            onClick={() => setShowBook(true)}
            className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl flex items-center gap-2 transition-colors"
          >
            <Plus size={14}/> Book Appointment
          </button>
        )}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 flex flex-wrap items-center gap-3 mb-4">
        {/* Date filter */}
        <div className="flex items-center gap-1.5">
          <CalendarDays size={14} className="text-slate-400"/>
          <span className="text-xs text-slate-500 font-medium">Date:</span>
          <div className="flex gap-1">
            {[["today","Today"],["all","All"]].map(([v,l]) => (
              <button key={v} onClick={() => { setDateFilter(v); setCustomDate(""); }}
                className={`h-7 px-3 text-xs rounded-lg font-medium transition-colors ${dateFilter===v ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                {l}
              </button>
            ))}
            <input type="date" value={customDate}
              onChange={e => { setCustomDate(e.target.value); setDateFilter("custom"); }}
              className="h-7 border border-slate-200 rounded-lg px-2 text-xs outline-none focus:border-blue-400 text-slate-600"
            />
          </div>
        </div>

        <div className="w-px h-5 bg-slate-200"/>

        {/* Status filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-medium">Status:</span>
          <div className="flex gap-1">
            {[["all","All"],["pending","Pending"],["visited","Visited"]].map(([v,l]) => (
              <button key={v} onClick={() => setStatusFilter(v)}
                className={`h-7 px-3 text-xs rounded-lg font-medium transition-colors ${statusFilter===v ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="ml-auto text-xs text-slate-400">
          {appointments.length} appointment{appointments.length !== 1 ? "s" : ""}
          {pendingCount > 0 && <span className="ml-1.5 text-amber-600 font-medium">· {pendingCount} pending</span>}
        </div>
      </div>

      {/* ── List ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading && (
          <div className="flex items-center justify-center py-20 gap-2 text-slate-400">
            <Loader2 size={18} className="animate-spin"/> Loading appointments…
          </div>
        )}

        {!loading && appointments.length === 0 && (
          <div className="py-16 text-center">
            <CalendarDays size={36} className="text-slate-200 mx-auto mb-3"/>
            <p className="text-sm font-medium text-slate-500">No appointments found</p>
            <p className="text-xs text-slate-400 mt-1">
              {dateFilter === "today" ? "No appointments scheduled for today." : "Try changing the date or status filter."}
            </p>
            {canAdd && (
              <button onClick={() => setShowBook(true)}
                className="mt-4 h-9 px-5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-xl inline-flex items-center gap-1.5 transition-colors">
                <Plus size={13}/> Book First Appointment
              </button>
            )}
          </div>
        )}

        {!loading && appointments.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Patient</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Date & Time</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Reason</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map(appt => (
                  <tr key={appt.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Patient */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={appt.patient_name} size={9}/>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{appt.patient_name}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            {appt.patient_phone && <><Phone size={10}/>{appt.patient_phone}</>}
                            {appt.patient_gender && <span className="text-slate-300">·</span>}
                            {appt.patient_gender && <span>{appt.patient_gender}</span>}
                            {appt.patient_age && <><span className="text-slate-300">·</span>{appt.patient_age} {appt.patient_age_unit||"yrs"}</>}
                          </p>
                          {appt.creator_name && (
                            <p className="text-[10px] text-slate-400 mt-1 bg-slate-50 border border-slate-150 rounded px-1.5 py-0.5 inline-block" title={`ID: ${appt.created_by}`}>
                              Booked by: {appt.creator_name} ({appt.creator_role})
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-slate-700">{fmtDate(appt.appointment_date)}</p>
                      {appt.appointment_time && (
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock size={10}/>{fmtTime(appt.appointment_time)}
                        </p>
                      )}
                    </td>

                    {/* Reason */}
                    <td className="px-5 py-3.5 max-w-[180px]">
                      <p className="text-xs text-slate-600 truncate">{appt.reason || <span className="text-slate-300">—</span>}</p>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <StatusBadge status={appt.status}/>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {appt.status === "pending" && canAdd && (
                          <button
                            onClick={() => handleConsultNow(appt)}
                            className="h-8 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm shadow-blue-200"
                          >
                            <Stethoscope size={12}/> Consult Now
                          </button>
                        )}
                        {appt.status === "visited" && appt.consultation_id && (
                          <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                            <CheckCircle2 size={12}/> Consulted
                          </span>
                        )}
                        {canEdit && (
                          <button
                            onClick={() => setEditAppt(appt)}
                            title="Edit date / time"
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-colors"
                          >
                            <Pencil size={12}/>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(appt.id)}
                            disabled={deleting === appt.id}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors disabled:opacity-40"
                          >
                            {deleting === appt.id
                              ? <Loader2 size={12} className="animate-spin"/>
                              : <Trash2 size={12}/>
                            }
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showBook && (
        <BookAppointmentModal
          onClose={() => setShowBook(false)}
          onSaved={load}
        />
      )}

      {editAppt && (
        <EditAppointmentModal
          appt={editAppt}
          onClose={() => setEditAppt(null)}
          onSaved={(updated) => {
            setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
            setEditAppt(null);
          }}
        />
      )}
    </DashboardLayout>
  );
}
