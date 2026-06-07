import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Phone, MapPin, Globe, Hash, User,
  CalendarDays, Stethoscope, Pill, FlaskConical, Clock, Loader2,
  Activity, X, CheckCircle2,
} from "lucide-react";
import ReactDOM from "react-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api, getErrorMessage } from "../../api";
import Avatar from "../../components/ui/Avatar";
import { useAuth, can } from "../../context/AuthContext";
import { fmtDate, genderLabel, genderColor } from "../../utils/format";
import DevFillButton from "../../components/ui/DevFillButton";

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm text-slate-800 font-medium mt-0.5">{value || "—"}</p>
      </div>
    </div>
  );
}

function mapVisit(c) {
  const complaints = (c.complaints ?? []).map(r => r.complaint).filter(Boolean).join(", ");
  const diagnosis  = (c.diagnoses  ?? []).map(r => r.diagnosis).filter(Boolean).join(", ");
  const rx         = (c.medicines  ?? []).map(r => r.medicine).filter(Boolean).join(", ");
  return {
    date:      fmtDate(c.consultation_date),
    doctor:    c.doctor_name ?? "—",
    complaints: complaints || "—",
    diagnosis:  diagnosis  || "—",
    rx:         rx         || "—",
    nextVisit:  c.next_visit_count && c.next_visit_unit
                  ? `${c.next_visit_count} ${c.next_visit_unit}`
                  : c.next_visit_date ? fmtDate(c.next_visit_date) : null,
    tests:     (c.tests ?? []).map(t => t.test_name).filter(Boolean),
  };
}

// ── Vitals Modal ──────────────────────────────────────────────────────────────
function VitalsModal({ patientId, initialVitals, onClose, onSaved }) {
  const EMPTY = { height: "", weight: "", pulse: "", bpS: "", bpD: "", temp: "" };
  const [form,    setForm]    = useState(initialVitals ?? EMPTY);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await api.saveVitals(patientId, form);
      if (res.status) {
        setSuccess(true);
        onSaved(form);
        setTimeout(onClose, 900);
      } else {
        setError(res.message || "Failed to save vitals");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Cannot connect to server."));
    } finally {
      setSaving(false);
    }
  }

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center">
              <Activity size={15} className="text-rose-500" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Record Vitals</h2>
              <p className="text-[11px] text-slate-400">Enter current measurements</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setForm({ height: "168", weight: "70", pulse: "76", bpS: "118", bpD: "78", temp: "98.4" })} />
            <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Height" unit="cm"  value={form.height} onChange={set("height")} placeholder="e.g. 170" />
            <Field label="Weight" unit="kg"  value={form.weight} onChange={set("weight")} placeholder="e.g. 68" />
            <Field label="Pulse"  unit="bpm" value={form.pulse}  onChange={set("pulse")}  placeholder="e.g. 72" />
            <Field label="Temp"   unit="°F"  value={form.temp}   onChange={set("temp")}   placeholder="e.g. 98.6" />
          </div>

          {/* BP — two inputs side by side */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Blood Pressure <span className="text-slate-400 font-normal normal-case">mmHg</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number" value={form.bpS} onChange={set("bpS")} placeholder="Systolic"
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
              />
              <span className="text-slate-400 font-bold text-sm">/</span>
              <input
                type="number" value={form.bpD} onChange={set("bpD")} placeholder="Diastolic"
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-all flex items-center gap-2">
              {success
                ? <><CheckCircle2 size={14} /> Saved!</>
                : saving
                  ? <><Loader2 size={14} className="animate-spin" /> Saving…</>
                  : "Save Vitals"
              }
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

function Field({ label, unit, value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
        {label} <span className="text-slate-400 font-normal normal-case">{unit}</span>
      </label>
      <input
        type="number" value={value} onChange={onChange} placeholder={placeholder}
        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
      />
    </div>
  );
}

export default function PatientDetails() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { user }  = useAuth();
  const canConsult = can(user, "appointments", "add");
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [vitalsOpen,  setVitalsOpen]  = useState(false);
  const [latestVitals, setLatestVitals] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.getPatient(id)
      .then(res => {
        if (cancelled) return;
        if (res.status) setPatient(res.data);
        else setError(res.message || "Patient not found");
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 size={24} className="animate-spin text-blue-500" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !patient) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <p className="text-lg font-medium">{error || "Patient not found"}</p>
          <button onClick={() => navigate("/patients")} className="mt-4 text-sm text-blue-600 hover:underline">Back to list</button>
        </div>
      </DashboardLayout>
    );
  }

  const visits      = (patient.consultations ?? []).map(mapVisit);
  const allTests    = [...new Set(visits.flatMap(v => v.tests))];
  const lastVisit   = visits[0];
  const nextVisit   = lastVisit?.nextVisit ?? "—";
  const pastHistory = patient.past_history ?? [];

  const vitals = latestVitals ?? patient.vitals ?? null;

  return (
    <DashboardLayout>
      {/* Back + title */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate("/patients")}
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="text-base font-semibold text-slate-800">Patient Details</h1>
          <p className="text-xs text-slate-400">ID #{String(patient.patient_seq ?? patient.id).padStart(4, "0")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* ── Left column — profile card ── */}
        <div className="space-y-4">

          {/* Avatar + name */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center">
            <Avatar name={patient.name} gender={patient.gender} className="w-20 h-20 rounded-2xl text-2xl font-bold mx-auto mb-3 ring-4 ring-slate-100" />
            <h2 className="text-base font-semibold text-slate-800">{patient.name}</h2>
            <span className={`inline-block mt-1.5 text-xs px-3 py-1 rounded-full font-medium ${genderColor(patient.gender)}`}>
              {genderLabel(patient.gender)}
            </span>
            <div className="mt-3 flex justify-center gap-2 text-xs text-slate-500">
              <span className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg">{patient.age} {patient.age_unit}</span>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setVitalsOpen(true)}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold hover:bg-rose-100 transition-colors">
                <Activity size={15} />
                Vitals
              </button>
              {canConsult && (
                <button
                  onClick={() => navigate("/consultations/create", { state: { patient, vitals: vitals ?? null } })}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-sm shadow-emerald-200 transition-all">
                  <Stethoscope size={15} />
                  Consult Now
                </button>
              )}
            </div>
          </div>

          {/* Vitals summary */}
          {vitals && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-rose-50 flex items-center justify-center">
                  <Activity size={14} className="text-rose-500" />
                </div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Latest Vitals</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Height", value: vitals.height, unit: "cm"  },
                  { label: "Weight", value: vitals.weight, unit: "kg"  },
                  { label: "Pulse",  value: vitals.pulse,  unit: "bpm" },
                  { label: "Temp",   value: vitals.temp,   unit: "°F"  },
                ].map(v => v.value && (
                  <div key={v.label} className="bg-slate-50 rounded-xl px-3 py-2.5">
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{v.label}</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{v.value} <span className="text-[10px] text-slate-400 font-normal">{v.unit}</span></p>
                  </div>
                ))}
                {(vitals.bpS || vitals.bpD) && (
                  <div className="col-span-2 bg-slate-50 rounded-xl px-3 py-2.5">
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Blood Pressure</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{vitals.bpS}/{vitals.bpD} <span className="text-[10px] text-slate-400 font-normal">mmHg</span></p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Contact & location */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Contact & Location</h3>
            <InfoRow icon={<Phone size={15} />}        label="Phone"         value={patient.phone} />
            <InfoRow icon={<Globe size={15} />}        label="Language"      value={patient.language} />
            <InfoRow icon={<MapPin size={15} />}       label="City"          value={patient.city} />
            <InfoRow icon={<MapPin size={15} />}       label="Address"       value={patient.address} />
            <InfoRow icon={<Hash size={15} />}         label="Pin Code"      value={patient.pin} />
            <InfoRow icon={<CalendarDays size={15} />} label="Date of Birth" value={patient.dob ? fmtDate(patient.dob) : null} />
          </div>

          {/* Past History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Past History</h3>
            {pastHistory.length === 0
              ? <p className="text-xs text-slate-400">No past history recorded</p>
              : (
                <div className="flex flex-wrap gap-2">
                  {pastHistory.map(h => (
                    <span key={h} className="text-xs px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-medium">{h}</span>
                  ))}
                </div>
              )}
          </div>

          {/* Next Visit */}
          <div className="bg-[#0F172A] rounded-2xl p-5 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={15} className="text-blue-400" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Next Visit</span>
            </div>
            <p className="text-xl font-bold">{nextVisit}</p>
            <p className="text-xs text-slate-400 mt-1">from last consultation</p>
          </div>
        </div>

        {/* ── Right column — visits + tests ── */}
        <div className="xl:col-span-2 space-y-4">

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total Visits",    value: visits.length,   color: "bg-blue-50 text-blue-700",     icon: <User size={18} /> },
              { label: "Tests Requested", value: allTests.length, color: "bg-purple-50 text-purple-700", icon: <FlaskConical size={18} /> },
              { label: "Active Rx",       value: visits.length,   color: "bg-emerald-50 text-emerald-700", icon: <Pill size={18} /> },
            ].map(s => (
              <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>{s.icon}</div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{s.value}</p>
                  <p className="text-xs text-slate-400">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Visit History */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Stethoscope size={16} className="text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-800">Visit History</h3>
              </div>
              <span className="text-xs text-slate-400">{visits.length} visit{visits.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Date</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Doctor</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Complaints</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Diagnosis</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Rx</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.length === 0 && (
                    <tr><td colSpan={5} className="text-center py-8 text-slate-400 text-xs">No visits recorded yet</td></tr>
                  )}
                  {visits.map((v, i) => (
                    <tr key={i} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">{v.date}</td>
                      <td className="px-5 py-3 text-xs text-slate-700 whitespace-nowrap">{v.doctor}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{v.complaints}</td>
                      <td className="px-5 py-3">
                        <span className="text-xs px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-100 font-medium">{v.diagnosis}</span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{v.rx}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tests Requested */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <FlaskConical size={16} className="text-purple-600" />
              <h3 className="text-sm font-semibold text-slate-800">Tests Requested</h3>
            </div>
            {allTests.length === 0
              ? <p className="text-xs text-slate-400">No tests requested yet</p>
              : (
                <div className="flex flex-wrap gap-2">
                  {allTests.map(t => (
                    <span key={t} className="text-xs px-3 py-1.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 font-medium">{t}</span>
                  ))}
                </div>
              )}
          </div>

        </div>
      </div>

      {vitalsOpen && (
        <VitalsModal
          patientId={id}
          initialVitals={latestVitals}
          onClose={() => setVitalsOpen(false)}
          onSaved={(v) => setLatestVitals(v)}
        />
      )}
    </DashboardLayout>
  );
}
