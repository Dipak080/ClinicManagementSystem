import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import ReactDOM from "react-dom";
import {
  Search, Eye, Phone, MapPin, Pencil, Trash2,
  X, Loader2, User, AlertTriangle, CheckCircle2,
  ChevronLeft, ChevronRight, Plus, Stethoscope,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { SkeletonPatientRow } from "../../components/ui/Skeleton";
import { api, getErrorMessage } from "../../api";
import SharedAvatar from "../../components/ui/Avatar";
import { useToast } from "../../context/ToastContext";
import { useAuth, useCan } from "../../context/AuthContext";
import { genderLabel as getGenderLabel, genderColor as getGenderColor } from "../../utils/format";
import DevFillButton from "../../components/ui/DevFillButton";

const PAGE_SIZE = 20;

const genderLabel = { M: "Male", F: "Female", Other: "Other" };
const genderColor  = {
  M:     "bg-blue-50 text-blue-600 border border-blue-100",
  F:     "bg-pink-50 text-pink-600 border border-pink-100",
  Other: "bg-slate-100 text-slate-500 border border-slate-200",
};


// ─── Add Patient Modal ─────────────────────────────────────────────────────────
function AddPatientModal({ onAdded, onClose }) {
  const EMPTY = { name: "", phone: "", gender: "", age: "", age_unit: "Years", city: "", address: "", pin: "", language: "" };
  const EMPTY_VITALS = { height: "", weight: "", pulse: "", bpS: "", bpD: "", temp: "" };
  const [form,   setForm]   = useState(EMPTY);
  const [vitals, setVitals] = useState(EMPTY_VITALS);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  const set  = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setV = (k)    => (e) => setVitals(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone are required."); return;
    }
    setSaving(true); setError("");
    try {
      // Step 1 — create patient
      const res = await api.createPatient(form);
      if (!res.status) { setError(res.message || "Failed to add patient."); return; }

      const newPatient = res.data;
      const hasVitals  = Object.values(vitals).some(v => v !== "");

      // Step 2 — save vitals separately if any field is filled
      if (hasVitals && newPatient?.id) {
        await api.saveVitals(newPatient.id, vitals);
      }

      onAdded({ ...newPatient, vitals: hasVitals ? vitals : null });
      onClose();
    } catch (err) { setError(getErrorMessage(err, "Network error. Please try again.")); }
    finally { setSaving(false); }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Plus size={15}/>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Add Patient</h3>
              <p className="text-xs text-slate-400">Register a new patient</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => {
              setForm({ name: "Riya Bora", phone: "9876543299", gender: "F", age: "32", age_unit: "Years", city: "Dibrugarh", address: "45, Lake Road", pin: "786001", language: "Assamese" });
              setVitals({ height: "162", weight: "58", pulse: "74", bpS: "116", bpD: "76", temp: "98.2" });
            }} />
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition-colors">
              <X size={14}/>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-3.5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name <span className="text-red-400">*</span></label>
              <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Patient full name"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone <span className="text-red-400">*</span></label>
              <input value={form.phone} onChange={e => set("phone", e.target.value)} type="tel" placeholder="10-digit number"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Language</label>
              <input value={form.language} onChange={e => set("language", e.target.value)} placeholder="e.g. Hindi"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
              <div className="flex gap-1.5">
                {["M","F","Other"].map(g => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`flex-1 h-9 text-xs rounded-xl border font-medium transition-all ${form.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Age</label>
              <div className="flex gap-1.5">
                <input value={form.age} onChange={e => set("age", e.target.value)} type="number" min="0" placeholder="0"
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
              <input value={form.city} onChange={e => set("city", e.target.value)} placeholder="City"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
              <input value={form.pin} onChange={e => set("pin", e.target.value)} type="number" placeholder="000000"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
            <input value={form.address} onChange={e => set("address", e.target.value)} placeholder="Street address"
              className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
          </div>

          {/* Vitals */}
          <div className="pt-1">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">Vitals <span className="normal-case font-normal text-slate-400">(optional)</span></p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Height <span className="text-slate-400 font-normal">cm</span></label>
                <input type="number" value={vitals.height} onChange={setV("height")} placeholder="e.g. 170"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Weight <span className="text-slate-400 font-normal">kg</span></label>
                <input type="number" value={vitals.weight} onChange={setV("weight")} placeholder="e.g. 65"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Pulse <span className="text-slate-400 font-normal">bpm</span></label>
                <input type="number" value={vitals.pulse} onChange={setV("pulse")} placeholder="e.g. 72"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Temp <span className="text-slate-400 font-normal">°F</span></label>
                <input type="number" value={vitals.temp} onChange={setV("temp")} placeholder="e.g. 98.6"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
            </div>
            <div className="mt-3">
              <label className="text-xs font-medium text-slate-600 mb-1 block">Blood Pressure <span className="text-slate-400 font-normal">mmHg</span></label>
              <div className="flex items-center gap-2">
                <input type="number" value={vitals.bpS} onChange={setV("bpS")} placeholder="Systolic"
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
                <span className="text-slate-400 font-bold">/</span>
                <input type="number" value={vitals.bpD} onChange={setV("bpD")} placeholder="Diastolic"
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={13} className="animate-spin"/> Saving…</> : <><Plus size={13}/> Add Patient</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Edit Patient Modal ────────────────────────────────────────────────────────
function EditPatientModal({ patient, onSaved, onClose }) {
  const [form, setForm] = useState({
    name:     patient.name     || "",
    phone:    patient.phone    || "",
    gender:   patient.gender   || "",
    age:      patient.age      || "",
    age_unit: patient.age_unit || "Years",
    city:     patient.city     || "",
    address:  patient.address  || "",
    pin:      patient.pin      || "",
    language: patient.language || "",
  });
  const EMPTY_V = { height: "", weight: "", pulse: "", bpS: "", bpD: "", temp: "" };
  const [vitals, setVitals] = useState(patient.vitals ?? EMPTY_V);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  const set  = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setV = (k)    => (e) => setVitals(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone are required."); return;
    }
    setSaving(true); setError("");
    try {
      const res = await api.updatePatient(patient.id, form);
      if (!res.status) { setError(res.message || "Failed to update patient."); return; }

      const hasVitals = Object.values(vitals).some(v => v !== "");
      if (hasVitals) await api.saveVitals(patient.id, vitals);

      onSaved({ ...res.data, vitals: hasVitals ? vitals : patient.vitals });
      onClose();
    } catch (err) { setError(getErrorMessage(err, "Network error. Please try again.")); }
    finally { setSaving(false); }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Pencil size={13}/>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Edit Patient</h3>
              <p className="text-xs text-slate-400">#{patient.patient_seq ?? patient.id} · {patient.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DevFillButton onFill={() => setForm(f => ({
              ...f,
              name: "Aman Sharma", phone: "9876543212",
              gender: "M", age: "28", age_unit: "Years",
              city: "Guwahati", address: "123, Main Street",
              pin: "781001", language: "English",
            }))} />
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition-colors">
              <X size={14}/>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-3.5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name <span className="text-red-400">*</span></label>
              <input value={form.name} onChange={e => set("name", e.target.value)}
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Phone <span className="text-red-400">*</span></label>
              <input value={form.phone} onChange={e => set("phone", e.target.value)} type="tel"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Language</label>
              <input value={form.language} onChange={e => set("language", e.target.value)}
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Gender</label>
              <div className="flex gap-1.5">
                {["M","F","Other"].map(g => (
                  <button key={g} type="button" onClick={() => set("gender", g)}
                    className={`flex-1 h-9 text-xs rounded-xl border font-medium transition-all ${form.gender===g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                    {g}
                  </button>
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
              <input value={form.city} onChange={e => set("city", e.target.value)}
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pin Code</label>
              <input value={form.pin} onChange={e => set("pin", e.target.value)} type="number"
                className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Address</label>
            <input value={form.address} onChange={e => set("address", e.target.value)}
              className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
          </div>

          {/* Vitals */}
          <div className="pt-1 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5 mt-2">Vitals <span className="normal-case font-normal text-slate-400">(optional)</span></p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Height <span className="text-slate-400 font-normal">cm</span></label>
                <input type="number" value={vitals.height} onChange={setV("height")} placeholder="e.g. 170"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Weight <span className="text-slate-400 font-normal">kg</span></label>
                <input type="number" value={vitals.weight} onChange={setV("weight")} placeholder="e.g. 65"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Pulse <span className="text-slate-400 font-normal">bpm</span></label>
                <input type="number" value={vitals.pulse} onChange={setV("pulse")} placeholder="e.g. 72"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Temp <span className="text-slate-400 font-normal">°F</span></label>
                <input type="number" value={vitals.temp} onChange={setV("temp")} placeholder="e.g. 98.6"
                  className="w-full h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
            </div>
            <div className="mt-3">
              <label className="text-xs font-medium text-slate-600 mb-1 block">Blood Pressure <span className="text-slate-400 font-normal">mmHg</span></label>
              <div className="flex items-center gap-2">
                <input type="number" value={vitals.bpS} onChange={setV("bpS")} placeholder="Systolic"
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
                <span className="text-slate-400 font-bold">/</span>
                <input type="number" value={vitals.bpD} onChange={setV("bpD")} placeholder="Diastolic"
                  className="flex-1 h-9 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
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

// ─── Delete Confirm Modal ──────────────────────────────────────────────────────
function DeleteConfirmModal({ patient, onConfirm, onClose }) {
  const [deleting, setDeleting] = useState(false);
  const [done,     setDone]     = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await api.deletePatient(patient.id);
      if (res.status) { setDone(true); setTimeout(() => { onConfirm(patient.id); onClose(); }, 1000); }
    } catch { /* silent */ }
    finally { setDeleting(false); }
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={!deleting ? onClose : undefined}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10 p-6 text-center">
        {done ? (
          <>
            <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={22} className="text-green-500"/>
            </div>
            <p className="text-sm font-semibold text-slate-800">Patient Deleted</p>
            <p className="text-xs text-slate-400 mt-1">The record has been removed.</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={22} className="text-red-500"/>
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Delete Patient?</h3>
            <p className="text-xs text-slate-500 mb-1">Are you sure you want to delete this patient?</p>
            <p className="text-xs font-medium text-slate-700 mb-5 px-2 py-1.5 bg-slate-50 rounded-lg">{patient.name}</p>
            <p className="text-[11px] text-slate-400 mb-5">This patient and all their records will be hidden from the system.</p>
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 h-9 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 h-9 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                {deleting ? <><Loader2 size={13} className="animate-spin"/> Deleting…</> : <><Trash2 size={13}/> Delete</>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function PatientList() {
  const navigate = useNavigate();
  const toast    = useToast();
  const { user } = useAuth();

  const canView    = useCan("patients",     "view");
  const canCreate  = useCan("patients",     "add");
  const canEdit    = useCan("patients",     "edit");
  const canDelete  = useCan("patients",     "delete");
  const canConsult = useCan("appointments", "add");
  const [q,         setQ]         = useState("");
  const [patients,  setPatients]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [addOpen,   setAddOpen]   = useState(false);
  const [editPt,    setEditPt]    = useState(null);
  const [deletePt,  setDeletePt]  = useState(null);
  const [page,      setPage]      = useState(1);

  const fetchPatients = useCallback(async (search) => {
    setLoading(true); setError(null);
    try {
      const res = await api.getPatients(search);
      if (res.status) setPatients(res.data ?? []);
      else setError(res.message || "Failed to load patients");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => fetchPatients(q), 300);
    return () => clearTimeout(timer);
  }, [q, fetchPatients]);

  const handleAdded = (newPt) => {
    setPatients(prev => [newPt, ...prev]);
    toast.show("Patient added successfully.", "success");
    setPage(1);
  };

  const handleSaved = (updated) => {
    setPatients(prev => prev.map(p => p.id === updated.id ? { ...p, ...updated } : p));
    toast.show("Patient updated successfully.", "success");
  };

  const handleDeleted = (id) => {
    setPatients(prev => prev.filter(p => p.id !== id));
    toast.show("Patient removed.", "info");
    setPage(1);
  };

  const totalPages  = Math.max(1, Math.ceil(patients.length / PAGE_SIZE));
  const pagedRows   = patients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3 animate-fade-in">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Patients</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {loading ? "Loading…" : `${patients.length} patient${patients.length !== 1 ? "s" : ""} registered`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input
              value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search by name, phone, city…"
              className="h-9 pl-9 pr-4 w-full sm:w-64 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
            />
          </div>
          {canCreate && (
            <button
              onClick={() => setAddOpen(true)}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl flex items-center gap-2 transition-colors shrink-0">
              <Plus size={14}/> Add Patient
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-fade-in" style={{ animationDelay: "0.05s" }}>
        {error && (
          <div className="px-6 py-4 bg-red-50 border-b border-red-100 text-sm text-red-600">{error}</div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide w-10">#</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Patient</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Contact</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Gender</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Age</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">City</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Past History</th>
                <th className="px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 7 }).map((_, i) => (
                <SkeletonPatientRow key={i}/>
              ))}
              {!loading && patients.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                        <User size={18} className="text-slate-400"/>
                      </div>
                      <p className="text-sm text-slate-400">No patients found</p>
                      {q && <p className="text-xs text-slate-300">Try a different search term</p>}
                    </div>
                  </td>
                </tr>
              )}
              {!loading && pagedRows.map((p, i) => (
                <tr
                  key={p.id}
                  className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60 transition-colors group animate-fade-in"
                  style={{ animationDelay: `${i * 0.03}s` }}
                >
                  <td className="px-5 py-3.5 text-slate-400 text-xs font-mono">{String(p.patient_seq ?? p.id).padStart(3, "0")}</td>

                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <SharedAvatar name={p.name} className="w-9 h-9 rounded-xl text-sm font-bold"/>
                      <div>
                        <p className="font-medium text-slate-800 leading-5">{p.name}</p>
                        {(p.address || p.city) && (
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin size={10}/>{p.address || p.city}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-3.5">
                    <span className="flex items-center gap-1.5 text-slate-600 text-xs">
                      <Phone size={12} className="text-slate-400"/>{p.phone || "—"}
                    </span>
                    {p.language && <p className="text-[11px] text-slate-400 mt-0.5 ml-[18px]">{p.language}</p>}
                  </td>

                  <td className="px-5 py-3.5">
                    {p.gender ? (
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${genderColor[p.gender] ?? genderColor.Other}`}>
                        {genderLabel[p.gender] ?? p.gender}
                      </span>
                    ) : <span className="text-xs text-slate-300">—</span>}
                  </td>

                  <td className="px-5 py-3.5 text-slate-600 text-sm whitespace-nowrap">
                    {p.age ? `${p.age} ${p.age_unit || ""}`.trim() : <span className="text-slate-300">—</span>}
                  </td>

                  <td className="px-5 py-3.5 text-slate-600 text-sm">
                    {p.city || <span className="text-slate-300">—</span>}
                  </td>

                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1 max-w-[180px]">
                      {!p.past_history?.length
                        ? <span className="text-xs text-slate-300">—</span>
                        : p.past_history.slice(0, 3).map(h => (
                            <span key={h} className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 whitespace-nowrap">{h}</span>
                          ))}
                      {p.past_history?.length > 3 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">+{p.past_history.length - 3}</span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 justify-end">
                      {canConsult && (
                        <button
                          onClick={() => navigate("/consultations/create", { state: { patient: p, vitals: p.vitals ?? null } })}
                          title="Start consultation"
                          className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 flex items-center gap-1.5 text-white text-xs font-semibold shadow-sm shadow-emerald-200 transition-all"
                        >
                          <Stethoscope size={13}/> Consult Now
                        </button>
                      )}
                      {canView && (
                        <button
                          onClick={() => navigate(`/patients/${p.id}`)}
                          title="View details"
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all"
                        >
                          <Eye size={14}/>
                        </button>
                      )}
                      {canEdit && (
                        <button
                          onClick={() => setEditPt(p)}
                          title="Edit patient"
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-all"
                        >
                          <Pencil size={13}/>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => setDeletePt(p)}
                          title="Delete patient"
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all"
                        >
                          <Trash2 size={13}/>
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

      {/* Pagination */}
      {!loading && patients.length > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-5 py-3">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, patients.length)}</span> of <span className="font-semibold text-slate-700">{patients.length}</span> patients
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft size={14}/>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i+1).filter(n => n === 1 || n === totalPages || Math.abs(n - page) <= 1).map((n, idx, arr) => (
              <span key={n}>
                {idx > 0 && arr[idx-1] !== n-1 && <span className="text-slate-300 px-1">…</span>}
                <button onClick={() => setPage(n)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${n === page ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  {n}
                </button>
              </span>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}
              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronRight size={14}/>
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {addOpen && (
        <AddPatientModal
          onAdded={handleAdded}
          onClose={() => setAddOpen(false)}
        />
      )}
      {editPt && (
        <EditPatientModal
          patient={editPt}
          onSaved={(updated) => { handleSaved(updated); setEditPt(null); }}
          onClose={() => setEditPt(null)}
        />
      )}
      {deletePt && (
        <DeleteConfirmModal
          patient={deletePt}
          onConfirm={handleDeleted}
          onClose={() => setDeletePt(null)}
        />
      )}
    </DashboardLayout>
  );
}
