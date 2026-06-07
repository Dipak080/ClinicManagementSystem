import {
  Plus, Search, ChevronDown, User, Menu,
  Settings, LogOut, X, Phone, Loader2, AlertTriangle,
  MapPin, Calendar, Stethoscope, Pill, FlaskConical,
  FileText, ChevronRight, KeyRound, Eye, EyeOff, CheckCircle2,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useRef, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import { api } from "../../api";
import { useAuth, doctorName } from "../../context/AuthContext";
import DevFillButton from "../ui/DevFillButton";

// ── Page title map ─────────────────────────────────────────────────────────────
const PAGE_TITLES = {
  "/dashboard":           { title: "Dashboard",        sub: "Overview of your clinic" },
  "/patients":            { title: "Patients",          sub: "Manage patient records" },
  "/consultations":        { title: "Consultations",     sub: "Schedule & manage visits" },
  "/consultations/create": { title: "Consultation",     sub: "New patient consultation" },
  "/reports":             { title: "Reports",           sub: "Analytics & insights" },
  "/billing":             { title: "Billing",           sub: "Invoices & payment tracking" },
  "/followups":           { title: "Follow-ups",        sub: "Scheduled patient follow-ups" },
  "/tax":                 { title: "Tax Master",         sub: "Manage tax rates" },
  "/staff":               { title: "Staff",             sub: "Manage staff & permissions" },
  "/roles":               { title: "Role Management",   sub: "Define roles & permissions" },
  "/settings":            { title: "Settings",          sub: "Account & preferences" },
};

// ── Helpers ────────────────────────────────────────────────────────────────────
function fmtDate(ds) {
  if (!ds) return "—";
  const d  = new Date(ds);
  const MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${String(d.getDate()).padStart(2,"0")} ${MO[d.getMonth()]} ${d.getFullYear()}`;
}

function PatientAvatar({ name = "", size = "w-9 h-9" }) {
  const initials = name.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase() || "?";
  const colors   = ["bg-blue-500","bg-purple-500","bg-emerald-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const color    = colors[(name.charCodeAt(0)||0) % colors.length];
  return (
    <div className={`${size} rounded-xl flex items-center justify-center text-white text-xs font-bold ${color} shrink-0`}>
      {initials}
    </div>
  );
}

// ── Patient Detail Modal ───────────────────────────────────────────────────────
function PatientDetailModal({ patient, onClose, onNewAppointment }) {
  const [visits,  setVisits]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [open,    setOpen]    = useState({});

  useEffect(() => {
    if (!patient?.id) { setLoading(false); return; }
    api.getConsultations(patient.id)
      .then(res => { if (res.status) setVisits(res.data || []); })
      .finally(() => setLoading(false));
  }, [patient?.id]);

  const toggle = id => setOpen(p => ({ ...p, [id]: !p[id] }));

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col z-10 overflow-hidden">

        {/* Patient header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-blue-700 shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <PatientAvatar name={patient.name} size="w-12 h-12" />
              <div>
                <h2 className="text-base font-bold text-white">{patient.name}</h2>
                <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 mt-1">
                  {patient.phone && (
                    <span className="text-xs text-blue-100 flex items-center gap-1">
                      <Phone size={10}/> {patient.phone}
                    </span>
                  )}
                  {(patient.gender || patient.age) && (
                    <span className="text-xs text-blue-100">
                      {[patient.gender, patient.age ? `${patient.age} ${patient.age_unit||"yrs"}` : ""].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {patient.city && (
                    <span className="text-xs text-blue-100 flex items-center gap-1">
                      <MapPin size={10}/> {patient.city}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={onNewAppointment}
                className="h-8 px-3 bg-white/20 hover:bg-white/30 text-white text-xs rounded-lg flex items-center gap-1.5 transition-colors font-medium">
                <Plus size={12}/> New Visit
              </button>
              <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                <X size={14}/>
              </button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="flex gap-4 mt-3 pt-3 border-t border-white/20">
            <div className="text-center">
              <p className="text-lg font-bold text-white">{loading ? "—" : visits.length}</p>
              <p className="text-[10px] text-blue-200">Total Visits</p>
            </div>
            {!loading && visits.length > 0 && (
              <div className="text-center">
                <p className="text-sm font-bold text-white">{fmtDate(visits[0].consultation_date)}</p>
                <p className="text-[10px] text-blue-200">Last Visit</p>
              </div>
            )}
          </div>
        </div>

        {/* Visit history */}
        <div className="overflow-y-auto flex-1">
          {loading && (
            <div className="flex items-center justify-center py-12 gap-2 text-slate-400">
              <Loader2 size={18} className="animate-spin" /> Loading visit history…
            </div>
          )}

          {!loading && visits.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Calendar size={32} className="mb-2 opacity-30"/>
              <p className="text-sm">No visits recorded yet.</p>
            </div>
          )}

          {!loading && visits.length > 0 && (
            <div className="divide-y divide-slate-100">
              {visits.map((v, idx) => {
                const complaints = (v.complaints || []).filter(c => c.complaint);
                const diagnoses  = (v.diagnoses  || []).filter(d => d.diagnosis);
                const medicines  = (v.medicines  || []).filter(m => m.medicine);
                const tests      = v.tests || [];
                const isOpen     = open[v.id];

                return (
                  <div key={v.id}>
                    <button
                      onClick={() => toggle(v.id)}
                      className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center shrink-0 shadow-sm shadow-blue-200">
                          <span className="text-sm font-bold leading-none">{new Date(v.consultation_date).getDate()}</span>
                          <span className="text-[8px] opacity-80 mt-0.5">
                            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][new Date(v.consultation_date).getMonth()]}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-700">{fmtDate(v.consultation_date)}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {diagnoses.length > 0
                              ? diagnoses.map(d => d.diagnosis).slice(0,2).join(", ")
                              : complaints.length > 0
                              ? complaints.map(c => c.complaint).slice(0,2).join(", ")
                              : "General consultation"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={14} className={`text-slate-400 transition-transform shrink-0 ${isOpen ? "rotate-90" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-4 space-y-3 bg-slate-50/60">

                        {/* Vitals */}
                        {(v.height || v.weight || v.pulse || v.bp_systolic || v.temperature) && (
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              v.height    && `H: ${v.height}cm`,
                              v.weight    && `W: ${v.weight}kg`,
                              v.pulse     && `P: ${v.pulse}bpm`,
                              (v.bp_systolic||v.bp_diastolic) && `BP: ${v.bp_systolic}/${v.bp_diastolic}`,
                              v.temperature && `T: ${v.temperature}°F`,
                            ].filter(Boolean).map((s,i) => (
                              <span key={i} className="text-[11px] px-2 py-0.5 bg-white border border-slate-200 rounded-md text-slate-600">{s}</span>
                            ))}
                          </div>
                        )}

                        {complaints.length > 0 && (
                          <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1"><Stethoscope size={10}/> Complaints</p>
                            <div className="flex flex-wrap gap-1">
                              {complaints.map((c,i) => (
                                <span key={i} className="text-[11px] px-2 py-0.5 bg-orange-50 border border-orange-100 text-orange-700 rounded-md">{c.complaint}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {diagnoses.length > 0 && (
                          <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Diagnosis</p>
                            <div className="flex flex-wrap gap-1">
                              {diagnoses.map((d,i) => (
                                <span key={i} className="text-[11px] px-2 py-0.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-md font-medium">{d.diagnosis}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {medicines.length > 0 && (
                          <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1"><Pill size={10}/> Rx</p>
                            <div className="space-y-0.5">
                              {medicines.map((m,i) => (
                                <p key={i} className="text-[11px] text-slate-700">
                                  <span className="font-medium">{m.medicine}</span>
                                  {m.dose && <span className="text-slate-400"> · {m.dose}</span>}
                                  {m.timing && <span className="text-slate-400"> · {m.timing}</span>}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {tests.length > 0 && (
                          <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1"><FlaskConical size={10}/> Tests</p>
                            <div className="flex flex-wrap gap-1">
                              {tests.map((t,i) => (
                                <span key={i} className="text-[11px] px-2 py-0.5 bg-purple-50 border border-purple-100 text-purple-700 rounded-md">{t}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {v.advice && (
                          <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1"><FileText size={10}/> Advice</p>
                            <p className="text-[11px] text-slate-600 leading-relaxed">{v.advice}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-end">
          <button onClick={onClose} className="h-8 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium transition-colors">Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Add Patient Modal ──────────────────────────────────────────────────────────
function AddPatientModal({ onClose, onConfirm }) {
  const [patient, setPatient] = useState({
    name: "", phone: "", gender: "", age: "", ageUnit: "Years", dob: "",
    language: "English", city: "", address: "", pin: "",
  });
  const setP = (k, v) => setPatient(p => ({ ...p, [k]: v }));
  const valid = patient.name.trim() && patient.phone.trim();

  const [phoneMatches,   setPhoneMatches]   = useState([]);
  const [searchingPhone, setSearchingPhone] = useState(false);

  useEffect(() => {
    const phone = patient.phone.trim();
    if (phone.length < 8) { setPhoneMatches([]); return; }
    setSearchingPhone(true);
    const t = setTimeout(() => {
      api.getPatients(phone)
        .then(res => setPhoneMatches(res.status && res.data?.length ? res.data.slice(0,4) : []))
        .catch(() => setPhoneMatches([]))
        .finally(() => setSearchingPhone(false));
    }, 400);
    return () => clearTimeout(t);
  }, [patient.phone]);

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full rounded-2xl shadow-2xl z-10 overflow-hidden" style={{ maxWidth: 520 }}>

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Add New Patient</h3>
            <p className="text-xs text-slate-400 mt-0.5">Fill in the details to register a new patient</p>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setPatient({
              name: "Aman Sharma", phone: "9876543212",
              gender: "M", age: "28", ageUnit: "Years",
              dob: "1996-05-15", city: "Guwahati",
              address: "123, Main Street, Paltan Bazar",
              pin: "781001", language: "English",
            })} />
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Patient Name <span className="text-red-400">*</span></label>
              <div className="flex items-center gap-2 h-10 border border-slate-200 rounded-xl px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-50">
                <User size={13} className="text-slate-400 shrink-0" />
                <input value={patient.name} onChange={e => setP("name", e.target.value)} placeholder="Enter name"
                  className="flex-1 text-sm outline-none text-slate-700 placeholder:text-slate-400" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone Number <span className="text-red-400">*</span></label>
              <div className="flex items-center gap-2 h-10 border border-slate-200 rounded-xl px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-50">
                <Phone size={13} className="text-slate-400 shrink-0" />
                <input value={patient.phone} onChange={e => setP("phone", e.target.value)} placeholder="Enter number" type="tel"
                  className="flex-1 text-sm outline-none text-slate-700 placeholder:text-slate-400" />
                {searchingPhone && <Loader2 size={12} className="animate-spin text-slate-400 shrink-0" />}
              </div>
              {phoneMatches.length > 0 && (
                <div className="mt-1.5 border border-blue-200 rounded-xl overflow-hidden bg-white shadow-sm">
                  <div className="px-3 py-1.5 bg-blue-50 border-b border-blue-100">
                    <p className="text-[10px] font-semibold text-blue-700 uppercase tracking-wide">Existing patients</p>
                  </div>
                  {phoneMatches.map(m => (
                    <div key={m.id} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 border-b border-slate-50 last:border-b-0">
                      <div>
                        <p className="text-xs font-semibold text-slate-700">{m.name}</p>
                        <p className="text-[10px] text-slate-400">{m.phone}{m.gender ? ` · ${m.gender}` : ""}{m.age ? ` · ${m.age} ${m.age_unit||"yrs"}` : ""}</p>
                      </div>
                      <button type="button"
                        onClick={() => { onClose(); onConfirm({ ...m, ageUnit: m.age_unit||"Years", action: "appointment", _existing: true }); }}
                        className="shrink-0 h-7 px-3 text-[11px] bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
                        Use
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender <span className="text-red-400">*</span></label>
              <div className="flex gap-1.5">
                {["M","F","Other"].map(g => (
                  <button key={g} type="button" onClick={() => setP("gender", g)}
                    className={`flex-1 h-10 text-xs rounded-xl border font-medium transition-all ${patient.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Age or DOB</label>
              <div className="flex gap-1.5">
                <input value={patient.age} onChange={e => { setP("age",e.target.value); setP("dob",""); }}
                  placeholder="Age" type="number" min="0"
                  className="w-14 h-10 border border-slate-200 rounded-xl px-2.5 text-sm outline-none focus:border-blue-400 text-slate-700" />
                <select value={patient.ageUnit} onChange={e => setP("ageUnit",e.target.value)}
                  className="flex-1 h-10 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 text-slate-600 bg-white">
                  {["Years","Months","Days"].map(u => <option key={u}>{u}</option>)}
                </select>
                <input type="date" value={patient.dob} onChange={e => { setP("dob",e.target.value); setP("age",""); }}
                  className="flex-1 h-10 border border-slate-200 rounded-xl px-2 text-xs outline-none focus:border-blue-400 text-slate-600" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">City</label>
              <input value={patient.city} onChange={e => setP("city",e.target.value)} placeholder="Enter city"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 text-slate-700 placeholder:text-slate-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
              <input value={patient.address} onChange={e => setP("address",e.target.value)} placeholder="Enter address"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 text-slate-700 placeholder:text-slate-400" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
              <input value={patient.pin} onChange={e => setP("pin",e.target.value)} placeholder="Pin code" type="number"
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 text-slate-700 placeholder:text-slate-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Preferred Language</label>
              <select value={patient.language} onChange={e => setP("language",e.target.value)}
                className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 text-slate-700 bg-white">
                {["English","Hindi","Bengali","Assamese","Other"].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/80 space-y-2.5">
          <button onClick={() => valid && onConfirm({ ...patient, action:"rx" })} disabled={!valid}
            className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-sm font-semibold">
            Add &amp; Create Appointment
          </button>                   
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Change Password Modal ──────────────────────────────────────────────────────
function ChangePasswordModal({ user, onClose }) {
  const [form,    setForm]    = useState({ old_password: "", new_password: "", confirm_password: "" });
  const [show,    setShow]    = useState({ old: false, new: false, confirm: false });
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleShow = k => setShow(s => ({ ...s, [k]: !s[k] }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");
    if (!form.old_password) { setError("Current password is required."); return; }
    if (form.new_password.length < 6) { setError("New password must be at least 6 characters."); return; }
    if (form.new_password !== form.confirm_password) { setError("New passwords do not match."); return; }

    setSaving(true);
    const res = await api.changePassword({
      user_id:      user.id,
      old_password: form.old_password,
      new_password: form.new_password,
      role:         user.role || "Doctor",
    });
    setSaving(false);
    if (res.status) {
      setSuccess(true);
      setTimeout(onClose, 1800);
    } else {
      setError(res.message || "Failed to change password.");
    }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10 animate-scale-in">
        {success ? (
          <div className="flex flex-col items-center py-4 gap-3">
            <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center">
              <CheckCircle2 size={28} className="text-green-500" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Password Changed!</p>
            <p className="text-xs text-slate-400">Your password has been updated successfully.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Change Password</h3>
                <p className="text-xs text-slate-400 mt-0.5">Update your login password</p>
              </div>
              <div className="flex items-center gap-2">
                <DevFillButton onFill={() => setForm({
                  old_password: "password123",
                  new_password: "NewPass@1234",
                  confirm_password: "NewPass@1234",
                })} />
                <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
                  <X size={15} />
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4">{error}</p>}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {[
                { k: "old_password",     label: "Current Password",     sk: "old"     },
                { k: "new_password",     label: "New Password",         sk: "new"     },
                { k: "confirm_password", label: "Confirm New Password", sk: "confirm" },
              ].map(({ k, label, sk }) => (
                <div key={k}>
                  <label className="text-xs font-medium text-slate-500 mb-1.5 block">{label}</label>
                  <div className="relative">
                    <input
                      type={show[sk] ? "text" : "password"}
                      value={form[k]}
                      onChange={set(k)}
                      placeholder="••••••••"
                      className="w-full h-9 border border-slate-200 rounded-xl px-3 pr-9 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all"
                    />
                    <button type="button" onClick={() => toggleShow(sk)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {show[sk] ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                  {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : "Update"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

// ── Logout Confirm Modal ───────────────────────────────────────────────────────
function LogoutConfirmModal({ onConfirm, onCancel }) {
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} className="text-red-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Confirm Logout</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">Are you sure you want to log out? Any unsaved changes will be lost.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 font-medium">Cancel</button>
          <button onClick={onConfirm} className="flex-1 h-9 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-semibold">Yes, Logout</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Navbar ─────────────────────────────────────────────────────────────────────
export default function Navbar({ onMenuToggle }) {
  const navigate            = useNavigate();
  const location            = useLocation();
  const { user, logout }    = useAuth();

  const [dropdownOpen,        setDropdownOpen]        = useState(false);
  const [showPatientModal,    setShowPatientModal]    = useState(false);
  const [showLogoutConfirm,   setShowLogoutConfirm]   = useState(false);
  const [showChangePassword,  setShowChangePassword]  = useState(false);

  // Patient search
  const [searchVal,         setSearchVal]         = useState("");
  const [searchResults,     setSearchResults]     = useState([]);
  const [searching,         setSearching]         = useState(false);
  const [showSuggestions,   setShowSuggestions]   = useState(false);
  const [selectedPatient,   setSelectedPatient]   = useState(null);

  const dropdownRef  = useRef();
  const searchRef    = useRef();

  // Derive page title
  const pageKey  = Object.keys(PAGE_TITLES).find(k => location.pathname === k || location.pathname.startsWith(k+"/")) || "/dashboard";
  const pageInfo = PAGE_TITLES[pageKey] || { title:"Dashboard", sub:"" };

  // Close dropdowns on outside click
  useEffect(() => {
    const fn = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (searchRef.current   && !searchRef.current.contains(e.target))   setShowSuggestions(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  // Debounced patient search
  useEffect(() => {
    const q = searchVal.trim();
    if (q.length < 2) { setSearchResults([]); setShowSuggestions(false); return; }
    setSearching(true);
    setShowSuggestions(true);
    const t = setTimeout(() => {
      api.getPatients(q)
        .then(res => setSearchResults(res.status && res.data?.length ? res.data.slice(0,6) : []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(t);
  }, [searchVal]);

  const openPatientDetail = (pt) => {
    setSelectedPatient(pt);
    setShowSuggestions(false);
    setSearchVal("");
  };

  const handlePatientConfirm = async (data) => {
    setShowPatientModal(false);

    // Existing patient selected via phone match — navigate directly with their vitals
    if (data._existing) {
      navigate("/consultations/create", {
        state: { patient: data, vitals: data.vitals ?? null, action: data.action },
      });
      return;
    }

    // New patient — create first, then navigate
    try {
      const res = await api.createPatient({
        name: data.name, phone: data.phone, gender: data.gender,
        age: data.age||null, age_unit: data.ageUnit||"Years",
        dob: data.dob||null, language: data.language||"English",
        city: data.city||null, address: data.address||null, pin: data.pin||null,
      });
      const saved = res.status ? res.data : data;
      navigate("/consultations/create", { state: { patient: saved, vitals: null, action: data.action } });
    } catch {
      navigate("/consultations/create", { state: { patient: data, vitals: null, action: data.action } });
    }
  };

  return (
    <>
      <header className="h-[70px] bg-white border-b border-slate-100 flex items-center px-4 sm:px-6 gap-3 sm:gap-4 sticky top-0 z-40">

        {/* Hamburger — mobile only */}
        <button onClick={onMenuToggle}
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors shrink-0">
          <Menu size={20} />
        </button>

        {/* Page title */}
        <div className="flex-1 min-w-0">
          <h1 className="text-[15px] font-semibold text-slate-800 leading-none">{pageInfo.title}</h1>
          <p className="text-[11px] text-slate-400 mt-1 leading-none">{pageInfo.sub}</p>
        </div>

        {/* Patient Search */}
        <div ref={searchRef} className="relative hidden md:block">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          {searching && (
            <Loader2 size={12} className="animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          )}
          <input
            value={searchVal}
            onChange={e => setSearchVal(e.target.value)}
            onFocus={() => searchResults.length > 0 && setShowSuggestions(true)}
            placeholder="Search patients by name or phone…"
            className="h-9 w-[260px] bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-50 transition-all placeholder:text-slate-400"
          />

          {/* Suggestions dropdown */}
          {showSuggestions && (
            <div className="absolute top-full mt-1.5 left-0 w-full bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
              {searching && searchResults.length === 0 && (
                <div className="flex items-center gap-2 px-4 py-3 text-slate-400 text-xs">
                  <Loader2 size={13} className="animate-spin"/> Searching…
                </div>
              )}
              {!searching && searchResults.length === 0 && (
                <div className="px-4 py-3 text-xs text-slate-400 text-center">No patients found</div>
              )}
              {searchResults.map(pt => (
                <button key={pt.id} onClick={() => openPatientDetail(pt)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors border-b border-slate-50 last:border-b-0 text-left">
                  <PatientAvatar name={pt.name} size="w-8 h-8" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{pt.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {pt.phone}{pt.gender ? ` · ${pt.gender}` : ""}{pt.age ? ` · ${pt.age} ${pt.age_unit||"yrs"}` : ""}{pt.city ? ` · ${pt.city}` : ""}
                    </p>
                  </div>
                  <ChevronRight size={13} className="text-slate-300 shrink-0"/>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* New Visit — doctors only */}
        {user?.role === 'Doctor' && (
          <button onClick={() => setShowPatientModal(true)}
            className="h-9 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-all shadow-sm shadow-blue-200">
            <Plus size={15} />
            <span className="hidden sm:inline">New patient</span>
          </button>
        )}

        <div className="w-px h-6 bg-slate-200" />

        {/* User dropdown */}
        <div ref={dropdownRef} className="relative">
          <button onClick={() => setDropdownOpen(p => !p)}
            className="flex items-center gap-2.5 h-9 pl-1 pr-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all">
            {user?.avatar
              ? <img src={user.avatar} alt="user" className="w-7 h-7 rounded-lg object-cover" />
              : <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold">{(doctorName(user)[0]||"D").toUpperCase()}</div>
            }
            <div className="text-left hidden lg:block">
              <p className="text-xs font-semibold text-slate-800 leading-none">{doctorName(user)}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{user?.specialization || "Doctor"}</p>
            </div>
            <ChevronDown size={13} className={`text-slate-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="p-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  {user?.avatar
                    ? <img src={user.avatar} alt="user" className="w-10 h-10 rounded-xl object-cover" />
                    : <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold">{(doctorName(user)[0]||"D").toUpperCase()}</div>
                  }
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{doctorName(user)}</p>
                    <p className="text-xs text-slate-400">{user?.email || ""}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400"/>
                  <span className="text-[10px] text-green-600 font-medium">Online</span>
                </div>
              </div>
              <div className="p-1.5">
                <button onClick={() => { navigate("/settings"); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 text-sm text-slate-700">
                  <User size={15} className="text-slate-400"/> My Profile
                </button>
                <button onClick={() => { navigate("/settings"); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 text-sm text-slate-700">
                  <Settings size={15} className="text-slate-400"/> Settings
                </button>
                <button onClick={() => { setDropdownOpen(false); setShowChangePassword(true); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 text-sm text-slate-700">
                  <KeyRound size={15} className="text-slate-400"/> Change Password
                </button>
              </div>
              <div className="p-1.5 border-t border-slate-100">
                <button onClick={() => { setDropdownOpen(false); setShowLogoutConfirm(true); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-50 text-sm text-red-500">
                  <LogOut size={15}/> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {showPatientModal && (
        <AddPatientModal onClose={() => setShowPatientModal(false)} onConfirm={handlePatientConfirm} />
      )}

      {showLogoutConfirm && (
        <LogoutConfirmModal
          onConfirm={() => { logout(); navigate("/login"); }}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}

      {showChangePassword && (
        <ChangePasswordModal user={user} onClose={() => setShowChangePassword(false)} />
      )}

      {selectedPatient && (
        <PatientDetailModal
          patient={selectedPatient}
          onClose={() => setSelectedPatient(null)}
          onNewAppointment={() => {
            setSelectedPatient(null);
            navigate("/consultations/create", { state: { patient: selectedPatient, vitals: selectedPatient.vitals ?? null, action: "appointment" } });
          }}
        />
      )}
    </>
  );
}
