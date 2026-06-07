import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  User, Building2, Shield, Palette, ReceiptText,
  Camera, Save, Eye, EyeOff, Check, ChevronRight,
  Sun, Moon, Monitor, X, Loader2, FileText, Stethoscope, Trash2,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { useTheme } from "../../context/ThemeContext";
import { useAuth, doctorName, clinicName, useCan, getDoctorId } from "../../context/AuthContext";
import { api } from "../../api";
import { useToast } from "../../context/ToastContext";
import DevFillButton from "../../components/ui/DevFillButton";
import PrintBillModal from "../../components/billing/PrintBillModal";
import PrintConsultationModal from "../../components/consultation/PrintConsultationModal";

// ── Shared helpers ────────────────────────────────────────────────────────────

function SectionCard({ title, description, children }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-6 items-start py-4 border-b border-slate-100 last:border-b-0">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
      </div>
      <div className="sm:col-span-2">{children}</div>
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", className = "", disabled = false }) {
  return (
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled}
      className={`w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-400 ${className}`}
    />
  );
}

function Alert({ type, message, onClose }) {
  if (!message) return null;
  return (
    <div className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm mt-3 ${type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
      <span>{message}</span>
      <button onClick={onClose} className="ml-3 opacity-60 hover:opacity-100 shrink-0"><X size={14} /></button>
    </div>
  );
}

function SaveBtn({ onClick, saving }) {
  const canEdit = useCan("settings", "edit");
  return (
    <div className="flex justify-end pt-2">
      <button onClick={onClick} disabled={saving || !canEdit}
        className="h-9 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-65">
        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        {saving ? "Saving…" : "Save Changes"}
      </button>
    </div>
  );
}

function useSave() {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [alert,  setAlert]  = useState({ type: "", msg: "" });

  const run = useCallback(async (apiFn) => {
    setSaving(true);
    setAlert({ type: "", msg: "" });
    try {
      const res = await apiFn();
      if (res.status) {
        setAlert({ type: "success", msg: res.message || "Saved successfully." });
        toast.show(res.message || "Saved successfully.", "success");
      } else {
        setAlert({ type: "error", msg: res.message || "Failed to save." });
        toast.show(res.message || "Failed to save.", "error");
      }
      return res;
    } catch {
      setAlert({ type: "error", msg: "Network error. Please try again." });
      toast.show("Network error. Please try again.", "error");
      return { status: false };
    } finally {
      setSaving(false);
    }
  }, [toast]);

  return { saving, alert, run, clearAlert: () => setAlert({ type: "", msg: "" }) };
}

// ── Profile ───────────────────────────────────────────────────────────────────

function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [preview,   setPreview]   = useState(null);

  const parseName = (full = "") => {
    const clean = full.replace(/^Dr\.\s*/i, "").trim();
    const parts  = clean.split(" ");
    return { first: parts[0] || "", last: parts.slice(1).join(" ") };
  };

  const [form, setForm] = useState(() => {
    const { first, last } = parseName(user?.doctor_name);
    return {
      firstName:     first,
      lastName:      last,
      email:         user?.email          || "",
      phone:         user?.phone          || "",
      specialty:     user?.specialization || "",
      clinicName:    user?.clinic_name    || "",
      qualification: user?.qualification  || "",
      regNumber:     user?.reg_number     || "",
      bio:           user?.bio            || "",
      gender:        user?.gender         || "",
    };
  });

  useEffect(() => {
    const { first, last } = parseName(user?.doctor_name);
    setForm(p => ({
      ...p,
      firstName:     first,
      lastName:      last,
      email:         user?.email          || "",
      phone:         user?.phone          || "",
      specialty:     user?.specialization || "",
      clinicName:    user?.clinic_name    || "",
      qualification: user?.qualification  || "",
      regNumber:     user?.reg_number     || "",
      bio:           user?.bio            || "",
      gender:        user?.gender         || "",
    }));
  }, [user]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const res = await api.uploadAvatar(user.id, file);
      if (res.status) {
        updateUser({ avatar: res.url });
        setPreview(null);
        toast.show("Profile photo updated.", "success");
      } else {
        toast.show(res.message || "Failed to upload photo.", "error");
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = () => run(async () => {
    const fullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(" ");
    const res = await api.updateProfile({
      user_id:        user.id,
      doctor_name:    fullName,
      email:          form.email,
      phone:          form.phone,
      specialization: form.specialty,
      qualification:  form.qualification,
      reg_number:     form.regNumber,
      bio:            form.bio,
      gender:         form.gender,
    });
    if (res.status) {
      updateUser({
        doctor_name:    fullName,
        email:          form.email,
        phone:          form.phone,
        specialization: form.specialty,
        qualification:  form.qualification,
        reg_number:     form.regNumber,
        bio:            form.bio,
        gender:         form.gender,
      });
    }
    return res;
  });

  const avatarSrc = preview || user?.avatar;

  return (
    <div className="space-y-4">
      <SectionCard title="Profile Photo" description="Update your profile picture">
        <div className="flex items-center gap-5">
          <div className="relative">
            {avatarSrc ? (
              <img src={avatarSrc} alt="profile" className="w-20 h-20 rounded-2xl object-cover ring-4 ring-slate-100" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-2xl font-bold ring-4 ring-slate-100">
                {(form.firstName[0] || "D").toUpperCase()}
              </div>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl flex items-center justify-center transition-colors"
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
            </button>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">Dr. {form.firstName} {form.lastName}</p>
            <p className="text-xs text-slate-400 mt-0.5">{form.specialty}</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="h-8 px-3 text-xs border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                {uploading ? "Uploading…" : "Upload Photo"}
              </button>
              <button className="h-8 px-3 text-xs border border-red-100 rounded-lg text-red-500 hover:bg-red-50 transition-colors">Remove</button>
            </div>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleFileChange}
        />
      </SectionCard>

      <SectionCard title="Personal Information" description="Your basic profile details">
        <Field label="Full Name" hint="As registered with medical council">
          <div className="grid grid-cols-2 gap-3">
            <Input value={form.firstName} onChange={e => set("firstName", e.target.value)} placeholder="First name" />
            <Input value={form.lastName}  onChange={e => set("lastName",  e.target.value)} placeholder="Last name" />
          </div>
        </Field>
        <Field label="Gender">
          <div className="flex gap-2">
            {["Male", "Female", "Other"].map(g => (
              <button key={g} type="button" onClick={() => set("gender", g)}
                className={`h-9 px-4 text-sm rounded-xl border font-medium transition-colors ${form.gender === g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"}`}>
                {g}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Email Address" hint="Used for login">
          <Input value={form.email} onChange={e => set("email", e.target.value)} placeholder="email@example.com" type="email" />
        </Field>
        <Field label="Phone Number">
          <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="10-digit mobile" type="tel" />
        </Field>
        <Field label="Specialization">
          <Input value={form.specialty} onChange={e => set("specialty", e.target.value)} placeholder="e.g. Cardiologist" />
        </Field>
        <Field label="Qualification">
          <Input value={form.qualification} onChange={e => set("qualification", e.target.value)} placeholder="e.g. MBBS, MD" />
        </Field>
        <Field label="Registration No." hint="Medical council registration number">
          <Input value={form.regNumber} onChange={e => set("regNumber", e.target.value)} placeholder="e.g. MCI-XXXXXXX" />
        </Field>
        <Field label="Bio" hint="Short description shown on prescriptions">
          <textarea
            value={form.bio} onChange={e => set("bio", e.target.value)} rows={3}
            placeholder="Write a short bio…"
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 resize-none"
          />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <div className="flex justify-between items-center pt-2">
          <DevFillButton onFill={() => setForm(f => ({
            ...f,
            firstName: "Rahul", lastName: "Sharma",
            gender: "Male", email: "doctor@cityclinic.com",
            phone: "9876543210", specialty: "General Physician",
            qualification: "MBBS, MD", regNumber: "MCI-1234567",
            bio: "Experienced general physician with 10+ years of practice.",
          }))} />
          <SaveBtn onClick={handleSave} saving={saving} />
        </div>
      </SectionCard>
    </div>
  );
}

// ── Clinic ────────────────────────────────────────────────────────────────────

function ClinicSettings() {
  const { user, updateUser } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef(null);
  const doctorUserId = getDoctorId(user);

  const [form, setForm] = useState({
    name: "", tagline: "Your Health, Our Priority",
    phone: "", email: "",
    address: "", city: "", state: "", pin: "",
    openTime: "09:00", closeTime: "20:00",
    workDays: ["Mon","Tue","Wed","Thu","Fri","Sat"],
    currency: "INR", timezone: "Asia/Kolkata",
    gstEnabled: false, gstNumber: "", logo: "",
  });

  useEffect(() => {
    if (!doctorUserId) return;
    api.getClinicSettings(doctorUserId).then(res => {
      if (res.status) {
        const d = res.data;
        setForm({
          name:      d.clinic_name  || user?.clinic_name || "",
          tagline:   d.tagline      || "Your Health, Our Priority",
          phone:     d.phone        || user?.phone  || "",
          email:     d.email        || user?.email  || "",
          address:   d.address      || "",
          city:      d.city         || "",
          state:     d.state        || "",
          pin:       d.pin          || "",
          openTime:  d.open_time    || "09:00",
          closeTime: d.close_time   || "20:00",
          workDays:  Array.isArray(d.work_days) ? d.work_days : ["Mon","Tue","Wed","Thu","Fri","Sat"],
          currency:   d.currency     || "INR",
          timezone:   d.timezone     || "Asia/Kolkata",
          gstEnabled: !!d.gst_enabled,
          gstNumber:  d.gst_number   || "",
          logo:       d.clinic_logo  || "",
        });
      }
    }).finally(() => setLoading(false));
  }, [doctorUserId]);

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const res = await api.uploadClinicLogo(user.id, file);
      if (res.status) {
        setForm(p => ({ ...p, logo: res.url }));
        toast.show("Clinic logo updated.", "success");
      } else {
        toast.show(res.message || "Failed to upload logo.", "error");
      }
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const toggleDay = d => setForm(p => ({
    ...p,
    workDays: p.workDays.includes(d) ? p.workDays.filter(x => x !== d) : [...p.workDays, d],
  }));

  const handleSave = (section) => () => run(async () => {
    const payload = {
      clinic_name: form.name,
      tagline:     form.tagline,
      phone:       form.phone,
      email:       form.email,
      address:     form.address,
      city:        form.city,
      state:       form.state,
      pin:         form.pin,
      open_time:   form.openTime,
      close_time:  form.closeTime,
      work_days:   form.workDays,
      currency:    form.currency,
      timezone:    form.timezone,
      gst_enabled:  form.gstEnabled,
      gst_number:   form.gstEnabled ? form.gstNumber : "",
      clinic_logo:  form.logo,
    };
    const res = await api.saveClinicSettings(doctorUserId, payload);
    if (res.status) {
      updateUser({ clinic_name: form.name });
    }
    return res;
  });

  const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center">
        <Loader2 size={22} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Clinic Identity" description="Name and tagline">
        <div className="flex items-center gap-5 mb-5">
          <div className="relative">
            <div
              onClick={() => logoInputRef.current?.click()}
              className="w-20 h-20 rounded-2xl ring-4 ring-slate-100 cursor-pointer overflow-hidden relative group"
              style={{ background: "linear-gradient(135deg,#2563eb,#1e40af)" }}
            >
              {form.logo ? (
                <img src={form.logo} alt="clinic logo" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-2xl font-bold">
                  {(form.name[0] || "C").toUpperCase()}
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {logoUploading ? (
                  <Loader2 size={20} className="text-white animate-spin" />
                ) : (
                  <Camera size={20} className="text-white" />
                )}
              </div>
            </div>
            <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">{form.name}</p>
            <p className="text-xs text-slate-400 mt-0.5">{form.tagline}</p>
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={logoUploading}
              className="mt-2 h-7 px-3 text-xs border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {logoUploading ? "Uploading…" : "Upload Logo"}
            </button>
          </div>
        </div>
        <Field label="Clinic Name">
          <Input value={form.name}    onChange={e => set("name",    e.target.value)} placeholder="Clinic name" />
        </Field>
        <Field label="Tagline">
          <Input value={form.tagline} onChange={e => set("tagline", e.target.value)} placeholder="Short tagline" />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <div className="flex justify-between items-center pt-2">
          <DevFillButton onFill={() => setForm(f => ({ ...f, name: "City Care Clinic", tagline: "Your Health, Our Priority" }))} />
          <SaveBtn onClick={handleSave("identity")} saving={saving} />
        </div>
      </SectionCard>

      <SectionCard title="Contact & Address" description="Where patients can find you">
        <Field label="Phone">
          <Input value={form.phone}   onChange={e => set("phone",   e.target.value)} placeholder="Clinic phone" />
        </Field>
        <Field label="Email">
          <Input value={form.email}   onChange={e => set("email",   e.target.value)} placeholder="Clinic email" type="email" />
        </Field>
        <Field label="Address">
          <Input value={form.address} onChange={e => set("address", e.target.value)} placeholder="Street address" />
        </Field>
        <Field label="City / State / Pin">
          <div className="grid grid-cols-3 gap-2">
            <Input value={form.city}  onChange={e => set("city",  e.target.value)} placeholder="City" />
            <Input value={form.state} onChange={e => set("state", e.target.value)} placeholder="State" />
            <Input value={form.pin}   onChange={e => set("pin",   e.target.value)} placeholder="Pin" />
          </div>
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <div className="flex justify-between items-center pt-2">
          <DevFillButton onFill={() => setForm(f => ({
            ...f, phone: "9876543210", email: "clinic@cityclinic.com",
            address: "123, Main Street, Paltan Bazar",
            city: "Guwahati", state: "Assam", pin: "781001",
          }))} />
          <SaveBtn onClick={handleSave("contact")} saving={saving} />
        </div>
      </SectionCard>

      <SectionCard title="Working Hours" description="Set your clinic's operating schedule">
        <Field label="Working Days">
          <div className="flex flex-wrap gap-2">
            {days.map(d => (
              <button key={d} type="button" onClick={() => toggleDay(d)}
                className={`h-9 w-14 text-xs rounded-xl border font-medium transition-colors ${form.workDays.includes(d) ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                {d}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Opening Hours">
          <div className="flex items-center gap-3">
            <Input value={form.openTime}  onChange={e => set("openTime",  e.target.value)} type="time" className="w-36" />
            <span className="text-slate-400 text-sm">to</span>
            <Input value={form.closeTime} onChange={e => set("closeTime", e.target.value)} type="time" className="w-36" />
          </div>
        </Field>
        <Field label="Timezone">
          <select value={form.timezone} onChange={e => set("timezone", e.target.value)}
            className="w-full h-10 border border-slate-200 rounded-xl px-3 text-sm outline-none focus:border-blue-400 text-slate-700 bg-white">
            <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
            <option value="Asia/Dhaka">Asia/Dhaka (BST +6:00)</option>
            <option value="UTC">UTC</option>
          </select>
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave("hours")} saving={saving} />
      </SectionCard>

      <SectionCard title="GST / Tax Registration" description="Configure GST for billing and invoices">
        <Field label="Enable GST" hint="Toggle to include GST on bills">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => set("gstEnabled", !form.gstEnabled)}
              className={`relative rounded-full transition-colors duration-200 flex items-center shrink-0 ${form.gstEnabled ? "bg-blue-600" : "bg-slate-200"}`}
              style={{ height: 24, width: 44 }}>
              <span className={`absolute w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${form.gstEnabled ? "translate-x-6" : "translate-x-1"}`}/>
            </button>
            <span className={`text-sm font-medium ${form.gstEnabled ? "text-blue-600" : "text-slate-400"}`}>
              {form.gstEnabled ? "Yes — GST enabled" : "No — GST disabled"}
            </span>
          </div>
        </Field>
        {form.gstEnabled && (
          <>
            <Field label="GST Number" hint="Your clinic's GSTIN">
              <Input value={form.gstNumber} onChange={e => set("gstNumber", e.target.value.toUpperCase())}
                placeholder="e.g. 22AAAAA0000A1Z5" />
            </Field>

          </>
        )}
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave("gst")} saving={saving} />
      </SectionCard>
    </div>
  );
}

// ── Security ──────────────────────────────────────────────────────────────────

function SecuritySettings() {
  const { user } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();

  const [showOld,  setShowOld]  = useState(false);
  const [showNew,  setShowNew]  = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [pw, setPw] = useState({ old: "", new: "", confirm: "" });

  const strength      = pw.new.length === 0 ? 0 : pw.new.length < 6 ? 1 : pw.new.length < 10 ? 2 : 3;
  const strengthLabel = ["", "Weak", "Fair", "Strong"];
  const strengthColor = ["", "bg-red-400", "bg-yellow-400", "bg-green-500"];

  const handleSave = () => {
    if (!pw.old || !pw.new || !pw.confirm) return;
    if (pw.new !== pw.confirm) {
      return;
    }
    run(async () => {
      const res = await api.changePassword({
        user_id:      user.id,
        old_password: pw.old,
        new_password: pw.new,
      });
      if (res.status) {
        setPw({ old: "", new: "", confirm: "" });
      }
      return res;
    });
  };

  return (
    <SectionCard title="Change Password" description="Use a strong password to keep your account secure">
      <Field label="Current Password">
        <div className="relative">
          <Input value={pw.old} onChange={e => setPw(p => ({ ...p, old: e.target.value }))} type={showOld ? "text" : "password"} placeholder="Enter current password" />
          <button onClick={() => setShowOld(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showOld ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </Field>
      <Field label="New Password">
        <div className="relative">
          <Input value={pw.new} onChange={e => setPw(p => ({ ...p, new: e.target.value }))} type={showNew ? "text" : "password"} placeholder="Enter new password" />
          <button onClick={() => setShowNew(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        {pw.new && (
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all ${strengthColor[strength]}`} style={{ width: `${(strength / 3) * 100}%` }} />
            </div>
            <span className={`text-xs font-medium ${strength === 1 ? "text-red-500" : strength === 2 ? "text-yellow-500" : "text-green-600"}`}>{strengthLabel[strength]}</span>
          </div>
        )}
      </Field>
      <Field label="Confirm Password">
        <div className="relative">
          <Input value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))} type={showConf ? "text" : "password"} placeholder="Confirm new password" />
          <button onClick={() => setShowConf(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showConf ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        {pw.confirm && pw.new && (
          <p className={`text-xs mt-1 ${pw.confirm === pw.new ? "text-green-600" : "text-red-500"}`}>
            {pw.confirm === pw.new ? "✓ Passwords match" : "✗ Passwords do not match"}
          </p>
        )}
      </Field>
      <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
      <div className="flex justify-between items-center pt-2">
        <DevFillButton onFill={() => setPw({ old: "password123", new: "NewPass@1234", confirm: "NewPass@1234" })} />
        <SaveBtn onClick={handleSave} saving={saving} />
      </div>
    </SectionCard>
  );
}

// ── Appearance ────────────────────────────────────────────────────────────────

const DASH_LAYOUTS = [
  {
    id: "icon",
    label: "Icon Sidebar",
    desc: "Compact dark icon-only sidebar",
    sidebar: { width: "w-5", bg: "bg-[#0B1120]", hasLabels: false },
  },
  {
    id: "full",
    label: "Full Sidebar",
    desc: "Wide dark sidebar with labels",
    sidebar: { width: "w-14", bg: "bg-[#0B1120]", hasLabels: true },
  },
  {
    id: "light",
    label: "Light Sidebar",
    desc: "Wide white sidebar with labels",
    sidebar: { width: "w-14", bg: "bg-white border-r border-slate-200", hasLabels: true, isLight: true },
  },
  {
    id: "slim",
    label: "Slim Sidebar",
    desc: "Ultra-thin compact icon sidebar",
    sidebar: { width: "w-3.5", bg: "bg-[#0B1120]", hasLabels: false },
  },
  {
    id: "topnav",
    label: "Top Navigation",
    desc: "Nav links in top bar, no sidebar",
    sidebar: null,
  },
];

function DashLayoutPreview({ item, active }) {
  const s = item.sidebar;
  const isTop = item.id === "topnav";

  return (
    <div className={`w-full aspect-[5/3] rounded-xl overflow-hidden border-2 flex flex-col transition-all duration-200
      ${active ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"}`}>

      {/* Navbar strip */}
      <div className="h-6 bg-white border-b border-slate-100 flex items-center px-2 gap-2 shrink-0">
        {isTop ? (
          <>
            <div className="w-3 h-3 rounded-md bg-blue-600 shrink-0" />
            <div className="flex gap-1.5 flex-1 items-center">
              {["Dashboard","Patients","Consultations","Reports"].map((n,i) => (
                <div key={n} className={`h-2.5 rounded px-1 text-[6px] font-bold flex items-center
                  ${i === 0 ? "bg-blue-600 text-white px-1.5" : "bg-slate-100 text-slate-400"}`}
                  style={{ fontSize: 5 }}>{n}</div>
              ))}
            </div>
            <div className="w-3.5 h-3.5 rounded-full bg-slate-200 ml-auto" />
          </>
        ) : (
          <>
            <div className="flex-1">
              <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
              <div className="w-8 h-1 bg-slate-200 rounded-full mt-1" />
            </div>
            <div className="w-16 h-3.5 bg-slate-100 rounded-lg" />
            <div className="w-3.5 h-3.5 rounded-full bg-slate-200" />
          </>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden bg-slate-100">
        {/* Sidebar */}
        {!isTop && s && (
          <div className={`${s.width} ${s.bg} flex flex-col items-center pt-2 gap-1.5 shrink-0`}>
            <div className={`rounded-md bg-blue-500 ${s.hasLabels ? "w-3 h-2.5" : "w-3 h-3"}`} />
            <div className={`flex flex-col gap-1 mt-0.5 w-full ${s.hasLabels ? "px-1" : "items-center"}`}>
              {[1,2,3,4].map(i => (
                <div key={i} className={`rounded-md
                  ${s.hasLabels ? "h-2.5 w-full" : "w-3 h-3"}
                  ${i === 1
                    ? "bg-blue-600"
                    : s.isLight ? "bg-slate-200" : "bg-white/15"
                  }`} />
              ))}
            </div>
          </div>
        )}

        {/* Content cards */}
        <div className="flex-1 p-1.5 flex flex-col gap-1.5">
          <div className="bg-white rounded-xl h-4" />
          <div className="flex gap-1.5 flex-1">
            <div className="bg-white rounded-xl flex-1" />
            <div className="bg-white rounded-xl flex-1" />
          </div>
          <div className="bg-white rounded-xl h-3" />
        </div>
      </div>
    </div>
  );
}

const LAYOUTS = [
  {
    id: "default",
    label: "Default",
    desc: "Rounded cards with subtle borders",
    preview: { card: "border border-slate-200 rounded-2xl", bg: "bg-slate-100" },
  },
  {
    id: "rounded",
    label: "Rounded",
    desc: "Soft bubbly cards, extra round",
    preview: { card: "border border-slate-200 rounded-[20px]", bg: "bg-slate-100" },
  },
  {
    id: "sharp",
    label: "Sharp",
    desc: "Crisp flat edges, professional",
    preview: { card: "border border-slate-300 rounded-sm", bg: "bg-slate-100" },
  },
  {
    id: "elevated",
    label: "Elevated",
    desc: "Cards float with drop shadows",
    preview: { card: "rounded-2xl shadow-lg", bg: "bg-slate-100" },
  },
  {
    id: "minimal",
    label: "Minimal",
    desc: "Borderless, open & airy",
    preview: { card: "rounded-2xl", bg: "bg-white" },
  },
  {
    id: "bordered",
    label: "Bordered",
    desc: "Strong structural borders",
    preview: { card: "border-2 border-slate-400 rounded-xl", bg: "bg-slate-100" },
  },
];

function LayoutPreview({ id, active }) {
  const p = LAYOUTS.find(l => l.id === id)?.preview || LAYOUTS[0].preview;
  return (
    <div className={`w-full aspect-[5/3] rounded-xl overflow-hidden flex border-2 transition-all duration-200 ${active ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"}`}>
      {/* Mini sidebar */}
      <div className="w-7 bg-[#0B1120] flex flex-col items-center pt-2 gap-1.5 shrink-0">
        <div className="w-3.5 h-3.5 rounded-lg bg-blue-500" />
        <div className="mt-1 flex flex-col gap-1">
          {[1,2,3,4].map(i => (
            <div key={i} className={`w-4 h-3.5 rounded-md ${i === 1 ? "bg-blue-600" : "bg-white/15"}`} />
          ))}
        </div>
      </div>
      {/* Mini content area */}
      <div className={`flex-1 ${p.bg} p-1.5 flex flex-col gap-1.5`}>
        {/* Top bar card */}
        <div className={`bg-white h-4 ${p.card}`} />
        {/* Two small cards */}
        <div className="flex gap-1.5 flex-1">
          <div className={`bg-white flex-1 flex flex-col justify-center items-start px-1.5 gap-0.5 ${p.card}`}>
            <div className="w-8 h-1.5 bg-slate-300 rounded-full" />
            <div className="w-5 h-1 bg-blue-300 rounded-full" />
          </div>
          <div className={`bg-white flex-1 flex flex-col justify-center items-start px-1.5 gap-0.5 ${p.card}`}>
            <div className="w-6 h-1.5 bg-slate-300 rounded-full" />
            <div className="w-8 h-1 bg-slate-200 rounded-full" />
          </div>
        </div>
        {/* Bottom card */}
        <div className={`bg-white h-3.5 ${p.card}`} />
      </div>
    </div>
  );
}

function AppearanceSettings() {
  const { theme, setTheme, accent, setAccent, fontSize, setFontSize, compact, setCompact, layout, setLayout, dashLayout, setDashLayout } = useTheme();

  const themes = [
    { id: "light",  label: "Light",  icon: <Sun size={16} /> },
    { id: "dark",   label: "Dark",   icon: <Moon size={16} /> },
    { id: "system", label: "System", icon: <Monitor size={16} /> },
  ];
  const accents = [
    { id: "blue",    color: "bg-blue-600"    },
    { id: "purple",  color: "bg-purple-600"  },
    { id: "emerald", color: "bg-emerald-600" },
    { id: "rose",    color: "bg-rose-500"    },
    { id: "orange",  color: "bg-orange-500"  },
  ];
  const sizes       = ["small", "medium", "large"];
  const sizePreview = { small: "text-xs", medium: "text-sm", large: "text-base" };

  return (
    <div className="space-y-4">
      <SectionCard title="Dashboard Layout" description="Choose the sidebar and navigation style for your dashboard">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {DASH_LAYOUTS.map(item => (
            <button key={item.id} type="button" onClick={() => setDashLayout(item.id)} className="text-left focus:outline-none">
              <DashLayoutPreview item={item} active={dashLayout === item.id} />
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className={`text-xs font-semibold ${dashLayout === item.id ? "text-blue-600" : "text-slate-700"}`}>{item.label}</p>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{item.desc}</p>
                </div>
                {dashLayout === item.id && (
                  <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                    <Check size={9} className="text-white" />
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-4">
          Currently: <span className="font-medium text-blue-600 capitalize">{DASH_LAYOUTS.find(l => l.id === dashLayout)?.label}</span> — changes apply immediately.
        </p>
      </SectionCard>

      <SectionCard title="Theme" description="Choose your preferred colour scheme">
        <div className="flex gap-3 flex-wrap">
          {themes.map(t => (
            <button key={t.id} onClick={() => setTheme(t.id)}
              className={`flex flex-col items-center gap-2 p-4 w-28 rounded-xl border-2 transition-all ${theme === t.id ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:border-slate-300"}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme === t.id ? "text-blue-600" : "text-slate-500"}`}>{t.icon}</div>
              <span className={`text-xs font-medium ${theme === t.id ? "text-blue-600" : "text-slate-600"}`}>{t.label}</span>
              {theme === t.id && <Check size={12} className="text-blue-600" />}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Currently: <span className="font-medium text-blue-600 capitalize">{theme}</span> mode — changes apply immediately.
        </p>
      </SectionCard>

      <SectionCard title="Accent Colour" description="Primary colour used across the interface">
        <div className="flex gap-3">
          {accents.map(a => (
            <button key={a.id} onClick={() => setAccent(a.id)}
              className={`w-9 h-9 rounded-xl ${a.color} flex items-center justify-center transition-all ${accent === a.id ? "ring-2 ring-offset-2 ring-slate-400 scale-110" : "opacity-70 hover:opacity-100"}`}>
              {accent === a.id && <Check size={14} className="text-white" />}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Layout Design" description="Choose how cards and panels look across the app">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {LAYOUTS.map(l => (
            <button key={l.id} type="button" onClick={() => setLayout(l.id)}
              className="text-left group focus:outline-none">
              <LayoutPreview id={l.id} active={layout === l.id} />
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className={`text-xs font-semibold ${layout === l.id ? "text-blue-600" : "text-slate-700"}`}>{l.label}</p>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{l.desc}</p>
                </div>
                {layout === l.id && (
                  <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                    <Check size={9} className="text-white" />
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-4">
          Currently: <span className="font-medium text-blue-600 capitalize">{layout}</span> — changes apply immediately.
        </p>
      </SectionCard>

      <SectionCard title="Text & Layout" description="Adjust readability and layout density">
        <Field label="Font Size" hint="Changes text size across the whole app">
          <div className="flex gap-2 flex-wrap">
            {sizes.map(s => (
              <button key={s} onClick={() => setFontSize(s)}
                className={`h-9 px-4 rounded-xl border capitalize font-medium transition-colors flex items-center gap-2 ${fontSize === s ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                <span className={sizePreview[s]}>Aa</span>
                <span className="text-xs">{s}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Currently: <span className="font-medium text-blue-600 capitalize">{fontSize}</span> — takes effect immediately.
          </p>
        </Field>
        <Field label="Compact Mode" hint="Reduces spacing for more content per screen">
          <button onClick={() => setCompact(!compact)}
            className={`relative w-11 h-6 rounded-full transition-colors ${compact ? "bg-blue-600" : "bg-slate-200"}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${compact ? "translate-x-5" : ""}`} />
          </button>
        </Field>
      </SectionCard>
    </div>
  );
}

// ── Toggle ────────────────────────────────────────────────────────────────────

function Toggle({ value, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors ${value ? "bg-blue-600" : "bg-slate-200"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? "translate-x-5" : ""}`} />
    </button>
  );
}

// ── Billing Settings ──────────────────────────────────────────────────────────

const QUICK_DAYS = [1, 2, 3, 7, 14, 30];

function BillingSettings() {
  const { user } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();
  const [loading, setLoading] = useState(true);
  const doctorUserId = getDoctorId(user);

  const [form, setForm] = useState({
    visit_fee:                "",
    visit_fee_interval:       "1",
    bill_generate:            true,
    bill_particular_editable: true,
    tax_type:                 "exclusive",
  });

  useEffect(() => {
    if (!doctorUserId) return;
    api.getClinicBillingSettings(doctorUserId)
      .then(res => {
        if (res.status) {
          const d = res.data;
          setForm({
            visit_fee:                d.visit_fee                ?? "",
            visit_fee_interval:       String(d.visit_fee_interval ?? "1"),
            bill_generate:            d.bill_generate            ?? true,
            bill_particular_editable: d.bill_particular_editable ?? true,
            tax_type:                 d.tax_type                 || "exclusive",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [doctorUserId]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = () => run(() =>
    api.saveClinicBillingSettings(doctorUserId, {
      visit_fee:                form.visit_fee,
      visit_fee_interval:       form.visit_fee_interval,
      bill_generate:            form.bill_generate,
      bill_particular_editable: form.bill_particular_editable,
      tax_type:                 form.tax_type,
    })
  );

  const intervalDays = parseInt(form.visit_fee_interval, 10) || 1;

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center">
        <Loader2 size={22} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <SectionCard title="Billing Settings" description="Configure fee and billing behaviour for this clinic">
      <Field label="Doctor Visit Fee" hint="Consultation fee charged per patient visit">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500 border border-slate-200 rounded-xl px-3 h-10 flex items-center bg-slate-50 font-medium">₹</span>
          <Input
            type="number"
            value={form.visit_fee}
            onChange={e => set("visit_fee", e.target.value)}
            placeholder="e.g. 500"
            className="w-40"
          />
        </div>
      </Field>

      <Field label="Visit Fee Interval" hint="Number of days the visit fee covers (e.g. 1 = fee applies every day, 7 = once a week)">
        <div className="space-y-3">
          {/* Quick-select day chips */}
          <div className="flex flex-wrap gap-2">
            {QUICK_DAYS.map(d => (
              <button
                key={d}
                type="button"
                onClick={() => set("visit_fee_interval", String(d))}
                className={`h-9 min-w-[48px] px-3 text-sm rounded-xl border font-semibold transition-colors ${
                  intervalDays === d
                    ? "bg-blue-600 text-white border-blue-600"
                    : "border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          {/* Custom number input */}
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min="1"
              value={form.visit_fee_interval}
              onChange={e => set("visit_fee_interval", e.target.value)}
              className="w-28"
              placeholder="Custom"
            />
            <span className="text-sm text-slate-500 font-medium">
              {intervalDays === 1 ? "Day" : "Days"}
            </span>
            <span className="text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              Fee applies every {intervalDays === 1 ? "day" : `${intervalDays} days`}
            </span>
          </div>
        </div>
      </Field>

      <Field label="Visit Bill Generate" hint="Automatically generate a bill for each visit">
        <div className="flex items-center gap-3">
          <Toggle value={form.bill_generate} onChange={v => set("bill_generate", v)} />
          <span className={`text-sm font-medium ${form.bill_generate ? "text-blue-600" : "text-slate-400"}`}>
            {form.bill_generate ? "Yes — bills are generated automatically" : "No — bills are not generated"}
          </span>
        </div>
      </Field>

      <Field label="Bill Particular Editable for Staff" hint="Allow staff to edit bill line items when creating bills">
        <div className="flex items-center gap-3">
          <Toggle value={form.bill_particular_editable} onChange={v => set("bill_particular_editable", v)} />
          <span className={`text-sm font-medium ${form.bill_particular_editable ? "text-blue-600" : "text-slate-400"}`}>
            {form.bill_particular_editable ? "Yes — staff can edit bill particulars" : "No — bill particulars are locked for staff"}
          </span>
        </div>
      </Field>

      <Field label="Tax Calculation Method" hint="Applies to particular bills only. Does not affect visit/consultation fees.">
        <div className="flex gap-3">
          {[
            { id: "exclusive", label: "Tax Exclusive", desc: "Tax added on top of item rate" },
            { id: "inclusive", label: "Tax Inclusive", desc: "Tax already included in item rate" },
          ].map(opt => (
            <button key={opt.id} type="button" onClick={() => set("tax_type", opt.id)}
              className={`flex-1 px-4 py-3 rounded-xl border text-left transition-colors ${
                form.tax_type === opt.id
                  ? "bg-blue-50 border-blue-400"
                  : "border-slate-200 hover:border-slate-300"
              }`}>
              <p className={`text-sm font-semibold ${form.tax_type === opt.id ? "text-blue-700" : "text-slate-700"}`}>{opt.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </Field>

      <Field label="GST Rate Categories" hint="Manage the tax rate categories used when adding particulars">
        <Link to="/tax"
          className="inline-flex items-center gap-2 h-9 px-4 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 hover:border-blue-300 hover:text-blue-600 transition-colors">
          Manage Tax Rates →
        </Link>
      </Field>

      <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
      <SaveBtn onClick={handleSave} saving={saving} />
    </SectionCard>
  );
}

// ── Bill Templates ────────────────────────────────────────────────────────────

const BILL_TEMPLATES = [
  {
    id: 1, name: "Classic Medical",
    desc: "Green medical title, Bill To / Invoice Details, green table header",
    preview: (
      <div className="w-full h-full overflow-hidden" style={{ fontFamily: "Arial, sans-serif", background: "#fff" }}>
        {/* Big green title + circle logo */}
        <div className="flex justify-between items-start px-2.5 pt-2 pb-1">
          <div className="text-[7px] font-black leading-tight" style={{ color: "#15803d" }}>Medical<br/>Consultation<br/>Invoice</div>
          <div>
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[7px] font-bold mb-1 ml-auto" style={{ background: "#15803d" }}>C</div>
            <div className="text-[4.5px] font-bold text-slate-800 text-right">Clinic Name</div>
            <div className="text-[3.5px] text-slate-400 text-right">Address · Phone</div>
          </div>
        </div>
        {/* Green rule */}
        <div style={{ height: 2, background: "#15803d", margin: "0 10px 6px" }} />
        {/* Bill To + Invoice Details */}
        <div className="grid grid-cols-2 gap-2 px-2.5 pb-1 border-b border-slate-100">
          <div>
            <div className="text-[4px] font-bold mb-0.5" style={{ color: "#15803d" }}>Bill To:</div>
            <div className="text-[5px] font-bold text-slate-800">Patient Name</div>
          </div>
          <div>
            <div className="text-[4px] font-bold mb-0.5" style={{ color: "#15803d" }}>Invoice Details:</div>
            <div className="text-[3.5px] text-slate-600">Date: 01 Jan 2025</div>
            <div className="text-[3.5px] text-slate-600">INV-00001</div>
            <div className="mt-0.5 px-1 py-px rounded-full text-[3px] font-bold inline-block" style={{ background: "#dcfce7", color: "#15803d" }}>Paid</div>
          </div>
        </div>
        {/* Table */}
        <div className="px-2.5 pt-1">
          <div className="flex justify-between px-1 py-0.5" style={{ background: "#15803d" }}>
            <span className="text-[3.5px] text-white font-bold">Description of Service</span>
            <span className="text-[3.5px] text-white font-bold">Total (₹)</span>
          </div>
          <div className="flex justify-between px-1 py-0.5 border-b border-slate-100">
            <span className="text-[4px] text-slate-600">Consultation Fee</span>
            <span className="text-[4px] text-slate-700">₹500.00</span>
          </div>
          {/* Total Due row */}
          <div className="flex justify-between px-1 py-0.5" style={{ background: "#14532d" }}>
            <span className="text-[4px] text-white font-bold">Total Due</span>
            <span className="text-[4px] text-white font-bold">₹500.00</span>
          </div>
        </div>
        <div className="px-2.5 pt-1 text-center text-[3.5px] italic text-slate-400">Thank you for trusting us with your health!</div>
      </div>
    ),
  },
  {
    id: 2, name: "Premium Blue",
    desc: "Large INVOICE title, dark navy left bar, navy total row",
    preview: (
      <div className="w-full h-full overflow-hidden flex" style={{ fontFamily: "Arial, sans-serif", background: "#fff" }}>
        {/* Left accent bar */}
        <div style={{ width: 5, background: "#1e3a8a", flexShrink: 0 }} />
        <div className="flex-1">
          {/* Header */}
          <div className="flex justify-between items-start px-2.5 py-2">
            <div>
              <div className="text-[10px] font-black text-slate-900 leading-none mb-1">INVOICE</div>
              <div className="text-[3.5px] text-slate-500">Invoice # <strong className="text-slate-800">INV-00001</strong></div>
              <div className="text-[3.5px] text-slate-500 mt-0.5">Date <strong className="text-slate-800">01 Jan 2025</strong></div>
              <div className="mt-1 px-1 py-px rounded-full text-[3px] font-bold inline-block" style={{ background: "#dcfce7", color: "#15803d" }}>Paid</div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 justify-end mb-0.5">
                <div className="w-4 h-4 rounded flex items-center justify-center text-white text-[5px] font-bold" style={{ background: "#1e3a8a" }}>C</div>
                <div className="text-[5px] font-bold text-slate-900">Clinic Name</div>
              </div>
              <div className="text-[3.5px] text-slate-400">Address · Phone</div>
            </div>
          </div>
          <div className="border-t border-slate-200 mx-2.5 mb-1" />
          {/* Bill To */}
          <div className="px-2.5 mb-1">
            <div className="text-[3.5px] font-bold uppercase tracking-wide mb-0.5" style={{ color: "#1e3a8a" }}>Bill To</div>
            <div className="text-[5px] font-bold text-slate-900">Patient Name</div>
          </div>
          {/* Table */}
          <div className="px-2.5">
            <div className="flex justify-between px-1 py-0.5" style={{ background: "#1e3a8a" }}>
              <span className="text-[3.5px] text-white font-bold">Description</span>
              <span className="text-[3.5px] text-white font-bold">Amount</span>
            </div>
            <div className="flex justify-between px-1 py-0.5 border-b border-slate-100" style={{ background: "#f8faff" }}>
              <span className="text-[4px] text-slate-600">Consultation Fee</span>
              <span className="text-[4px] text-slate-700">₹500.00</span>
            </div>
            <div className="flex justify-between px-1 py-0.5" style={{ background: "#1e3a8a" }}>
              <span className="text-[4px] text-white font-bold">Total Due</span>
              <span className="text-[4px] text-white font-bold">₹500.00</span>
            </div>
          </div>
          <div className="px-2.5 pt-1 text-[3.5px] italic text-slate-400">Thank you for choosing our clinic!</div>
        </div>
      </div>
    ),
  },
  {
    id: 3, name: "Clean Minimal",
    desc: "B&W, logo+INVOICE header, FROM/TO columns, bold total",
    preview: (
      <div className="w-full h-full overflow-hidden" style={{ fontFamily: "Arial, sans-serif", background: "#fff" }}>
        {/* Logo + INVOICE */}
        <div className="flex justify-between items-center px-2.5 py-2 border-b-2 border-slate-900">
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded bg-slate-900 flex items-center justify-center text-white text-[6px] font-bold">C</div>
            <div className="text-[5px] font-bold text-slate-900">Clinic Name</div>
          </div>
          <div className="text-[8px] font-black text-slate-900 tracking-widest">INVOICE</div>
        </div>
        {/* Dark bar right */}
        <div className="flex justify-end px-2.5">
          <div className="px-2 py-0.5" style={{ background: "#111" }}>
            <div className="text-[3.5px] text-white">Invoice: <strong>INV-00001</strong></div>
            <div className="text-[3.5px] text-white">Date: <strong>01 Jan 2025</strong></div>
          </div>
        </div>
        {/* FROM / TO */}
        <div className="grid grid-cols-2 gap-2 px-2.5 py-1 border-b border-slate-200">
          <div>
            <div className="text-[3.5px] font-bold uppercase tracking-wide text-slate-900 mb-0.5">From:</div>
            <div className="text-[4px] font-semibold text-slate-700">Clinic Name</div>
            <div className="text-[3.5px] text-slate-500">Address, City</div>
            <div className="text-[3.5px] text-slate-500">Phone · Email</div>
          </div>
          <div>
            <div className="text-[3.5px] font-bold uppercase tracking-wide text-slate-900 mb-0.5">To:</div>
            <div className="text-[4px] font-semibold text-slate-700">Patient Name</div>
            <div className="text-[3.5px] text-slate-500">Consultation Ref</div>
          </div>
        </div>
        {/* Table */}
        <div className="px-2.5 pt-1">
          <div className="text-[4px] font-bold text-slate-900 mb-0.5">Description of Services:</div>
          <div className="flex justify-between border-t-2 border-b-2 border-slate-900 py-0.5">
            <span className="text-[3.5px] font-bold text-slate-800">No</span>
            <span className="text-[3.5px] font-bold text-slate-800 flex-1 px-1">Service Description</span>
            <span className="text-[3.5px] font-bold text-slate-800">Total</span>
          </div>
          <div className="flex justify-between py-0.5 border-b border-slate-200">
            <span className="text-[3.5px] text-slate-600">1</span>
            <span className="text-[3.5px] text-slate-600 flex-1 px-1">Consultation Fee</span>
            <span className="text-[3.5px] text-slate-700">₹500.00</span>
          </div>
          <div className="flex justify-end mt-0.5">
            <div className="flex gap-4 border-t-2 border-slate-900 pt-0.5">
              <span className="text-[4px] font-bold text-slate-900">Total:</span>
              <span className="text-[4px] font-bold text-slate-900">₹500.00</span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 4, name: "Executive Dark",
    desc: "Charcoal header with geometric circles, patient strip, dark footer",
    preview: (
      <div className="w-full h-full overflow-hidden" style={{ fontFamily: "Arial, sans-serif", background: "#fff" }}>
        {/* Dark header */}
        <div className="px-2.5 py-2 flex justify-between items-start overflow-hidden relative" style={{ background: "#0f172a" }}>
          <div style={{ position: "absolute", right: -6, top: -6, width: 30, height: 30, borderRadius: "50%", background: "rgba(56,189,248,0.12)" }} />
          <div>
            <div className="text-[3.5px] font-bold uppercase tracking-widest mb-1" style={{ color: "#64748b" }}>Medical Billing Invoice</div>
            <div className="flex items-center gap-1 mb-0.5">
              <div className="w-3 h-3 rounded flex items-center justify-center text-white text-[5px] font-bold shrink-0" style={{ background: "linear-gradient(135deg,#3b82f6,#06b6d4)" }}>C</div>
              <div className="text-[5px] font-bold" style={{ color: "#f1f5f9" }}>Clinic Name</div>
            </div>
            <div className="text-[3px]" style={{ color: "#475569" }}>Address · Phone</div>
          </div>
          <div className="rounded px-1.5 py-1 text-center relative" style={{ background: "#1e293b", border: "1px solid #334155" }}>
            <div className="text-[3px] uppercase tracking-wide" style={{ color: "#475569" }}>Invoice No.</div>
            <div className="text-[5.5px] font-bold" style={{ color: "#38bdf8" }}>INV-00001</div>
            <div className="text-[3px] mt-0.5" style={{ color: "#64748b" }}>01 Jan 2025</div>
            <div className="mt-0.5 px-1 rounded text-[3px] font-bold" style={{ background: "#dcfce7", color: "#15803d" }}>Paid</div>
          </div>
        </div>
        {/* Patient strip */}
        <div className="px-2.5 py-0.5" style={{ background: "#1e293b" }}>
          <div className="text-[3px] uppercase" style={{ color: "#475569" }}>Patient Information</div>
          <div className="text-[4.5px] font-bold" style={{ color: "#e2e8f0" }}>Patient Name</div>
        </div>
        {/* Table */}
        <div className="px-2.5 py-1">
          <div className="flex justify-between px-1 py-0.5 rounded" style={{ background: "#f1f5f9" }}>
            <span className="text-[3.5px] font-bold uppercase text-slate-500">Description</span>
            <span className="text-[3.5px] font-bold uppercase text-slate-500">Amount</span>
          </div>
          <div className="flex justify-between px-1 py-0.5 border-b" style={{ borderColor: "#f1f5f9" }}>
            <span className="text-[4px] text-slate-600">Consultation Fee</span>
            <span className="text-[4px] text-slate-600">₹500.00</span>
          </div>
          <div className="flex justify-between mt-0.5 border-t-2 border-slate-900 pt-0.5">
            <span className="text-[4.5px] font-black text-slate-900">TOTAL DUE</span>
            <span className="text-[4.5px] font-black text-slate-900">₹500.00</span>
          </div>
        </div>
        {/* Dark footer */}
        <div className="px-2.5 py-0.5 text-[3.5px] italic" style={{ background: "#0f172a", color: "#475569" }}>System-generated invoice.</div>
      </div>
    ),
  },
  {
    id: 5, name: "Healthcare Teal",
    desc: "Teal header, patient & physician strip, teal totals card",
    preview: (
      <div className="w-full h-full overflow-hidden" style={{ fontFamily: "Arial, sans-serif", background: "#fff", border: "1px solid #e5e7eb" }}>
        {/* Teal header */}
        <div className="px-2.5 py-1.5 flex justify-between items-start" style={{ background: "#0d9488" }}>
          <div className="flex items-center gap-1">
            <div className="flex items-center justify-center text-white text-[6px] font-bold rounded-full shrink-0" style={{ width: 16, height: 16, background: "rgba(255,255,255,0.2)", border: "1.5px solid rgba(255,255,255,0.4)" }}>C</div>
            <div>
              <div className="text-[5px] font-bold text-white leading-none">CLINIC NAME</div>
              <div className="text-[3px]" style={{ color: "#99f6e4" }}>Address · Phone</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[3px] uppercase" style={{ color: "#99f6e4" }}>Invoice</div>
            <div className="text-[7px] font-bold text-white leading-tight">INV-00001</div>
          </div>
        </div>
        {/* Patient + Physician strip */}
        <div className="px-2.5 py-0.5 grid grid-cols-2" style={{ background: "#0f766e" }}>
          <div>
            <div className="text-[3px] uppercase" style={{ color: "#99f6e4" }}>Patient</div>
            <div className="text-[4.5px] font-bold text-white">Patient Name</div>
          </div>
          <div>
            <div className="text-[3px] uppercase" style={{ color: "#99f6e4" }}>Physician</div>
            <div className="text-[4px] font-semibold text-white">Clinic Name</div>
          </div>
        </div>
        {/* Table */}
        <div className="px-2.5 py-1">
          <div className="flex justify-between pb-0.5 border-b-2" style={{ borderColor: "#0d9488" }}>
            <span className="text-[3.5px] font-bold uppercase" style={{ color: "#0d9488" }}>Description</span>
            <span className="text-[3.5px] font-bold uppercase" style={{ color: "#0d9488" }}>Charges</span>
          </div>
          <div className="flex justify-between py-0.5 border-b" style={{ borderColor: "#f0fdfa" }}>
            <span className="text-[4px] text-slate-600">Consultation Fee</span>
            <span className="text-[4px] text-slate-700">₹500.00</span>
          </div>
          {/* Teal totals card */}
          <div className="rounded mt-1 px-1.5 py-1 flex justify-between" style={{ background: "#f0fdfa", border: "1px solid #99f6e4" }}>
            <span className="text-[4.5px] font-bold" style={{ color: "#0f766e" }}>Total Due</span>
            <span className="text-[4.5px] font-bold" style={{ color: "#0f766e" }}>₹500.00</span>
          </div>
        </div>
        {/* Teal footer */}
        <div className="px-2.5 py-0.5 text-[3.5px]" style={{ background: "#f0fdfa", borderTop: "1px solid #ccfbf1", color: "#0f766e" }}>
          Your health is our priority. Thank you!
        </div>
      </div>
    ),
  },
];

function BillTemplateSettings() {
  const { user } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();
  const [loading,  setLoading]  = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [form, setForm] = useState({
    bill_template: 1,
    bill_header:   "",
    bill_footer:   "",
  });

  const doctorUserId = getDoctorId(user);

  useEffect(() => {
    if (!doctorUserId) return;
    api.getClinicBillTemplate(doctorUserId)
      .then(res => {
        if (res.status) {
          const d = res.data;
          setForm({
            bill_template: d.bill_template || 1,
            bill_header:   d.bill_header   || "",
            bill_footer:   d.bill_footer   || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [doctorUserId]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = () => run(() =>
    api.saveClinicBillTemplate(doctorUserId, form)
  );

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center">
        <Loader2 size={22} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Template selector */}
      <SectionCard title="Bill Template" description="Choose the design used when printing invoices">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-1">
          {BILL_TEMPLATES.map(t => {
            const active = form.bill_template === t.id;
            return (
              <button key={t.id} type="button" onClick={() => set("bill_template", t.id)}
                className="text-left focus:outline-none group">
                <div className={`w-full rounded-xl overflow-hidden border-2 transition-all duration-200 ${active ? "border-blue-500 ring-2 ring-blue-100 shadow-md" : "border-slate-200 hover:border-slate-300"}`}
                  style={{ height: 160 }}>
                  {t.preview}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <p className={`text-xs font-semibold ${active ? "text-blue-600" : "text-slate-700"}`}>{t.name}</p>
                    <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{t.desc}</p>
                  </div>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                      <Check size={9} className="text-white" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-9 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <Eye size={14} /> Preview Selected Template
          </button>
          <SaveBtn onClick={handleSave} saving={saving} />
        </div>
      </SectionCard>

      {/* Custom header */}
      <SectionCard title="Custom Header" description="Override the default clinic header on printed bills. Leave blank to use clinic name and address automatically.">
        <Field label="Header Text" hint="Supports line breaks. Shows above the invoice number.">
          <textarea
            value={form.bill_header}
            onChange={e => set("bill_header", e.target.value)}
            rows={4}
            placeholder={"e.g.\nCity Care Clinic\nDr. Rahul Sharma — MBBS, MD\n123 Main St, Guwahati · Ph: 9876543210"}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 resize-none placeholder:text-slate-400"
          />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave} saving={saving} />
      </SectionCard>

      {/* Custom footer */}
      <SectionCard title="Custom Footer" description="Text shown at the bottom of every printed bill.">
        <Field label="Footer Text" hint="Keep it brief — one or two lines.">
          <textarea
            value={form.bill_footer}
            onChange={e => set("bill_footer", e.target.value)}
            rows={2}
            placeholder="e.g. Thank you for trusting us with your health. Get well soon!"
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 resize-none placeholder:text-slate-400"
          />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave} saving={saving} />
      </SectionCard>

      {previewOpen && (
        <PrintBillModal
          bill={{
            id: 84920,
            patient_name: "Mr. Ramesh Sharma (Demo)",
            created_at: new Date().toISOString(),
            status: "Paid",
            paid: 1250.00,
            amount: 1250.00,
            notes: "Demo particular invoice.",
            items: [
              { name: "Consultation & Clinical Assessment", rate: 500.00, qty: 1, gst_pct: 0 },
              { name: "Comprehensive Lipid Profile Test", rate: 450.00, qty: 1, gst_pct: 12 },
              { name: "Cardio-Health Tablets (Pack of 30)", rate: 300.00, qty: 1, gst_pct: 18 }
            ]
          }}
          clinic={{
            clinic_name: user?.clinic_name || "Apex Medical Center",
            tagline: "Your Health, Our Top Priority",
            address: "123, Healthcare Boulevard, Sector-4",
            city: "Guwahati",
            state: "Assam",
            pin: "781005",
            phone: user?.phone || "+91 98765-43210",
            email: user?.email || "care@apexmedical.com",
            gst_number: "18ABCDE1234F1Z0"
          }}
          templateSettings={{
            bill_template: form.bill_template,
            bill_header: form.bill_header,
            bill_footer: form.bill_footer
          }}
          gstOn={true}
          taxType="exclusive"
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}

// ── Consult Templates ─────────────────────────────────────────────────────────

const CONSULT_TEMPLATES = [
  {
    id: 1, name: "Classic Rx",
    desc: "Simple letterhead with Rx symbol",
    preview: (
      <div style={{ width: "100%", height: "100%", background: "#fff", padding: "10px 10px 8px", boxSizing: "border-box", fontFamily: "sans-serif" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
          <div>
            <div style={{ fontSize: 9, fontWeight: 800, color: "#1e293b", lineHeight: 1.2 }}>City Care Clinic</div>
            <div style={{ fontSize: 6.5, color: "#64748b", marginTop: 2 }}>Dr. Rahul Sharma — MBBS, MD</div>
            <div style={{ fontSize: 6, color: "#94a3b8", marginTop: 1 }}>123 Main St · Ph: 9876543210</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 6.5, color: "#374151" }}>Patient: Ravi Kumar</div>
            <div style={{ fontSize: 6, color: "#94a3b8" }}>Age: 45 · M</div>
            <div style={{ fontSize: 6, color: "#94a3b8" }}>27 May 2026</div>
          </div>
        </div>
        <div style={{ borderTop: "2px solid #1e293b", marginBottom: 6 }} />
        {/* Rx symbol */}
        <div style={{ fontSize: 14, fontWeight: 900, color: "#1e293b", marginBottom: 4 }}>℞</div>
        {/* Sections */}
        <div style={{ fontSize: 6, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Diagnosis</div>
        <div style={{ display: "flex", gap: 3, marginBottom: 5, flexWrap: "wrap" }}>
          {["Hypertension","Type 2 DM"].map(t => <span key={t} style={{ fontSize: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 3, padding: "1px 4px", color: "#166534" }}>{t}</span>)}
        </div>
        <div style={{ fontSize: 6, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Medications</div>
        {[["Amlodipine 5mg","1-0-0","After Food"],["Metformin 500mg","1-1-1","With Food"]].map(([m,d,t]) => (
          <div key={m} style={{ display: "flex", justifyContent: "space-between", fontSize: 6, color: "#374151", borderBottom: "1px solid #f1f5f9", paddingBottom: 2, marginBottom: 2 }}>
            <span style={{ fontWeight: 700 }}>{m}</span><span style={{ color: "#64748b" }}>{d} · {t}</span>
          </div>
        ))}
        {/* Footer */}
        <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ fontSize: 6, color: "#3b82f6" }}>Next Visit: In 1 Month</div>
          <div style={{ fontSize: 6, color: "#94a3b8", borderTop: "1px solid #cbd5e1", paddingTop: 2 }}>Signature</div>
        </div>
      </div>
    ),
  },
  {
    id: 2, name: "Modern Blue",
    desc: "Navy top bar with blue patient strip",
    preview: (
      <div style={{ width: "100%", height: "100%", background: "#fff", boxSizing: "border-box", fontFamily: "sans-serif", overflow: "hidden" }}>
        {/* Top bar */}
        <div style={{ background: "#1e3a8a", height: 5 }} />
        <div style={{ padding: "7px 10px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 5 }}>
          <div>
            <div style={{ fontSize: 9, fontWeight: 800, color: "#1e3a8a" }}>City Care Clinic</div>
            <div style={{ fontSize: 6.5, color: "#475569", marginTop: 1 }}>Dr. Rahul Sharma — MBBS, MD</div>
            <div style={{ fontSize: 6, color: "#94a3b8" }}>123 Main St · Ph: 9876543210</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 6.5, color: "#374151" }}>Patient: Ravi Kumar</div>
            <div style={{ fontSize: 6, color: "#94a3b8" }}>Age: 45 · M · 27 May 2026</div>
          </div>
        </div>
        {/* Patient strip */}
        <div style={{ background: "#eff6ff", padding: "4px 10px", marginBottom: 5, display: "flex", gap: 12 }}>
          <span style={{ fontSize: 6, color: "#1e40af" }}>Patient: <b>Ravi Kumar</b></span>
          <span style={{ fontSize: 6, color: "#1e40af" }}>Ref: <b>RX-00042</b></span>
        </div>
        {/* Body */}
        <div style={{ padding: "0 10px" }}>
          <div style={{ fontSize: 6, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Medications</div>
          {[["Amlodipine 5mg","1-0-0"],["Metformin 500mg","1-1-1"]].map(([m,d]) => (
            <div key={m} style={{ display: "flex", justifyContent: "space-between", fontSize: 6, color: "#374151", borderBottom: "1px solid #f1f5f9", paddingBottom: 2, marginBottom: 2 }}>
              <span style={{ fontWeight: 700 }}>{m}</span><span style={{ color: "#64748b" }}>{d}</span>
            </div>
          ))}
        </div>
        {/* Footer */}
        <div style={{ background: "#1e3a8a", marginTop: 10, padding: "4px 10px", display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 6, color: "#bfdbfe" }}>Next Visit: In 1 Month</span>
          <span style={{ fontSize: 6, color: "#bfdbfe" }}>Signature ___________</span>
        </div>
      </div>
    ),
  },
  {
    id: 3, name: "Hospital Formal",
    desc: "Centered logo, department header, medicine table",
    preview: (
      <div style={{ width: "100%", height: "100%", background: "#fff", boxSizing: "border-box", fontFamily: "sans-serif", overflow: "hidden" }}>
        {/* Header - centered */}
        <div style={{ textAlign: "center", padding: "8px 10px 5px" }}>
          <div style={{ width: 22, height: 22, border: "1.5px dashed #94a3b8", borderRadius: 4, display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 3 }}>
            <span style={{ fontSize: 8, color: "#94a3b8" }}>+</span>
          </div>
          <div style={{ fontSize: 9, fontWeight: 800, color: "#1e293b" }}>City Care Clinic</div>
          <div style={{ fontSize: 6, color: "#0284c7", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Department of General Medicine</div>
          <div style={{ fontSize: 6, color: "#94a3b8" }}>123 Main St · Ph: 9876543210</div>
        </div>
        <div style={{ borderTop: "2px solid #1e293b", margin: "0 10px 5px" }} />
        {/* Patient grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 8px", padding: "0 10px", marginBottom: 5 }}>
          {[["Patient","Ravi Kumar"],["Date","27 May 2026"],["Age/Sex","45 / M"],["Ref No","RX-00042"]].map(([k,v]) => (
            <div key={k} style={{ fontSize: 6, color: "#374151" }}><span style={{ color: "#94a3b8" }}>{k}: </span>{v}</div>
          ))}
        </div>
        {/* Medicine table */}
        <div style={{ padding: "0 10px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 6 }}>
            <thead>
              <tr style={{ borderBottom: "1.5px solid #1e293b" }}>
                {["Drug","Dose","Duration"].map(h => <th key={h} style={{ textAlign: "left", padding: "2px 3px", color: "#475569", fontWeight: 700 }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {[["Amlodipine 5mg","1-0-0","30 Days"],["Metformin 500mg","1-1-1","30 Days"]].map(([d,dose,dur]) => (
                <tr key={d} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "2px 3px", fontWeight: 600 }}>{d}</td>
                  <td style={{ padding: "2px 3px" }}>{dose}</td>
                  <td style={{ padding: "2px 3px" }}>{dur}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px 4px", alignItems: "flex-end" }}>
          <div style={{ width: 22, height: 22, border: "1.5px dashed #cbd5e1", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 5, color: "#94a3b8" }}>Seal</span>
          </div>
          <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: 2, fontSize: 6, color: "#94a3b8" }}>Dr. Signature</div>
        </div>
      </div>
    ),
  },
  {
    id: 4, name: "Executive Dark",
    desc: "Dark charcoal header with geometric design",
    preview: (
      <div style={{ width: "100%", height: "100%", background: "#fff", boxSizing: "border-box", fontFamily: "sans-serif", overflow: "hidden" }}>
        {/* Dark header */}
        <div style={{ background: "#0f172a", padding: "8px 10px 7px", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -10, right: -8, width: 40, height: 40, borderRadius: "50%", background: "rgba(56,189,248,0.15)" }} />
          <div style={{ position: "absolute", top: 2, right: 18, width: 20, height: 20, borderRadius: "50%", background: "rgba(56,189,248,0.08)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, position: "relative" }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#22d3ee)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 9, color: "#fff", fontWeight: 900 }}>C</span>
            </div>
            <div>
              <div style={{ fontSize: 8, fontWeight: 800, color: "#f8fafc" }}>City Care Clinic</div>
              <div style={{ fontSize: 6, color: "#94a3b8" }}>Dr. Rahul Sharma — MBBS, MD</div>
            </div>
            <div style={{ marginLeft: "auto", background: "#1e293b", border: "1px solid #334155", borderRadius: 4, padding: "2px 6px" }}>
              <div style={{ fontSize: 5, color: "#94a3b8" }}>Prescription</div>
              <div style={{ fontSize: 7, color: "#38bdf8", fontWeight: 700 }}>RX-00042</div>
            </div>
          </div>
        </div>
        {/* Patient strip */}
        <div style={{ background: "#1e293b", padding: "4px 10px", display: "flex", gap: 10 }}>
          <span style={{ fontSize: 6, color: "#cbd5e1" }}>Patient: <span style={{ color: "#f8fafc", fontWeight: 600 }}>Ravi Kumar</span></span>
          <span style={{ fontSize: 6, color: "#64748b" }}>Age: 45 · M</span>
          <span style={{ fontSize: 6, color: "#64748b" }}>27 May 2026</span>
        </div>
        {/* Body */}
        <div style={{ padding: "6px 10px" }}>
          <div style={{ fontSize: 6, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Medications</div>
          {[["Amlodipine 5mg","1-0-0","After Food"],["Metformin 500mg","1-1-1","With Food"]].map(([m,d,t]) => (
            <div key={m} style={{ display: "flex", justifyContent: "space-between", fontSize: 6, color: "#374151", borderBottom: "1px solid #f1f5f9", paddingBottom: 2, marginBottom: 2 }}>
              <span style={{ fontWeight: 700 }}>{m}</span><span style={{ color: "#64748b" }}>{d}</span>
            </div>
          ))}
        </div>
        {/* Dark footer */}
        <div style={{ background: "#0f172a", padding: "4px 10px", marginTop: 6, display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 6, color: "#38bdf8" }}>Next Visit: In 1 Month</span>
          <span style={{ fontSize: 6, color: "#475569" }}>Signature ___________</span>
        </div>
      </div>
    ),
  },
  {
    id: 5, name: "Healthcare Teal",
    desc: "Teal header with circle avatar and teal accents",
    preview: (
      <div style={{ width: "100%", height: "100%", background: "#fff", boxSizing: "border-box", fontFamily: "sans-serif", overflow: "hidden" }}>
        {/* Teal header */}
        <div style={{ background: "#0d9488", padding: "7px 10px 6px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", background: "rgba(255,255,255,0.2)", border: "1.5px solid rgba(255,255,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 9, color: "#fff", fontWeight: 900 }}>C</span>
            </div>
            <div>
              <div style={{ fontSize: 8.5, fontWeight: 800, color: "#fff" }}>City Care Clinic</div>
              <div style={{ fontSize: 6, color: "#99f6e4" }}>Dr. Rahul Sharma — MBBS, MD</div>
              <div style={{ fontSize: 5.5, color: "#5eead4" }}>123 Main St · Ph: 9876543210</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontSize: 6.5, color: "#fff", fontWeight: 600 }}>RX-00042</div>
              <div style={{ fontSize: 6, color: "#99f6e4" }}>27 May 2026</div>
            </div>
          </div>
        </div>
        {/* Patient strip */}
        <div style={{ background: "#0f766e", padding: "3px 10px", display: "flex", gap: 10 }}>
          <span style={{ fontSize: 6, color: "#99f6e4" }}>Patient: <b style={{ color: "#fff" }}>Ravi Kumar</b></span>
          <span style={{ fontSize: 6, color: "#5eead4" }}>Age: 45 · M</span>
        </div>
        {/* Body */}
        <div style={{ padding: "6px 10px" }}>
          <div style={{ fontSize: 6, color: "#0f766e", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Medications</div>
          {[["Amlodipine 5mg","1-0-0"],["Metformin 500mg","1-1-1"]].map(([m,d]) => (
            <div key={m} style={{ display: "flex", justifyContent: "space-between", fontSize: 6, color: "#374151", borderBottom: "1px solid #f0fdfa", paddingBottom: 2, marginBottom: 2 }}>
              <span style={{ fontWeight: 700 }}>{m}</span><span style={{ color: "#64748b" }}>{d}</span>
            </div>
          ))}
        </div>
        {/* Teal footer */}
        <div style={{ background: "#0d9488", padding: "4px 10px", marginTop: 6, display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 6, color: "#ccfbf1" }}>Next Visit: In 1 Month</span>
          <span style={{ fontSize: 6, color: "#99f6e4" }}>Signature ___________</span>
        </div>
      </div>
    ),
  },
];

function ConsultTemplateSettings() {
  const { user } = useAuth();
  const { saving, alert, run, clearAlert } = useSave();
  const [loading, setLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [form, setForm] = useState({
    consult_template: 1,
    consult_header:   "",
    consult_footer:   "",
  });

  const doctorUserId = getDoctorId(user);

  useEffect(() => {
    if (!doctorUserId) return;
    api.getClinicConsultTemplate(doctorUserId)
      .then(res => {
        if (res.status) {
          const d = res.data;
          setForm({
            consult_template: d.consult_template || 1,
            consult_header:   d.consult_header   || "",
            consult_footer:   d.consult_footer   || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [doctorUserId]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = () => run(() =>
    api.saveClinicConsultTemplate(doctorUserId, form)
  );

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center">
        <Loader2 size={22} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Patient Template" description="Choose the design used when printing patient consultation summaries/prescriptions">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-1">
          {CONSULT_TEMPLATES.map(t => {
            const active = form.consult_template === t.id;
            return (
              <button key={t.id} type="button" onClick={() => set("consult_template", t.id)}
                className="text-left focus:outline-none group">
                <div className={`w-full rounded-xl overflow-hidden border-2 transition-all duration-200 ${active ? "border-blue-500 ring-2 ring-blue-100 shadow-md" : "border-slate-200 hover:border-slate-300"}`}
                  style={{ height: 160 }}>
                  {t.preview}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <p className={`text-xs font-semibold ${active ? "text-blue-600" : "text-slate-700"}`}>{t.name}</p>
                    <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{t.desc}</p>
                  </div>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                      <Check size={9} className="text-white" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-9 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <Eye size={14} /> Preview Selected Template
          </button>
          <SaveBtn onClick={handleSave} saving={saving} />
        </div>
      </SectionCard>

      <SectionCard title="Custom Header" description="Override the default clinic header on printed consultations. Leave blank to use clinic name and address automatically.">
        <Field label="Header Text" hint="Supports line breaks. Shown above the consultation body.">
          <textarea
            value={form.consult_header}
            onChange={e => set("consult_header", e.target.value)}
            rows={4}
            placeholder={"e.g.\nCity Care Clinic\nDr. Rahul Sharma — MBBS, MD\n123 Main St, Guwahati · Ph: 9876543210"}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 resize-none placeholder:text-slate-400"
          />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave} saving={saving} />
      </SectionCard>

      <SectionCard title="Custom Footer" description="Text shown at the bottom of every printed consultation.">
        <Field label="Footer Text" hint="Keep it brief — one or two lines.">
          <textarea
            value={form.consult_footer}
            onChange={e => set("consult_footer", e.target.value)}
            rows={2}
            placeholder="e.g. Follow up as advised. For emergencies call 9876543210."
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 text-slate-700 resize-none placeholder:text-slate-400"
          />
        </Field>
        <Alert type={alert.type} message={alert.msg} onClose={clearAlert} />
        <SaveBtn onClick={handleSave} saving={saving} />
      </SectionCard>

      {previewOpen && (
        <PrintConsultationModal
          consultation={{
            id: 42,
            consultation_date: new Date().toISOString(),
            patient_name: "Mr. Ravi Kumar (Demo)",
            temperature: "98.6",
            pulse: "72",
            bp_systolic: "120",
            bp_diastolic: "80",
            weight: "72",
            spo2: "98",
            diagnoses: [
              { diagnosis: "Essential Hypertension", duration: "1 Year" },
              { diagnosis: "Type 2 Diabetes Mellitus", duration: "6 Months" }
            ],
            complaints: [
              { complaint: "Mild headache for 3 days" },
              { complaint: "Occasional dizziness" }
            ],
            medicines: [
              { medicine: "Amlodipine 5mg Tablets", dose: "1-0-0", timing: "After Food", frequency: "Daily", duration: "30 Days" },
              { medicine: "Metformin 500mg SR Tablets", dose: "1-0-1", timing: "With Food", frequency: "Daily", duration: "30 Days" }
            ],
            tests: ["Lipid Profile", "HbA1c"],
            advice: "Avoid high-salt foods. Regular daily morning walks for 30 minutes.",
            diet: "Low sodium, diabetic-friendly diet plan.",
            next_visit_count: "1",
            next_visit_unit: "Month"
          }}
          row={{ patient: "Mr. Ravi Kumar (Demo)", age: "45", gender: "Male" }}
          clinic={{
            clinic_name: user?.clinic_name || "Apex Medical Center",
            tagline: "Your Health, Our Top Priority",
            address: "123, Healthcare Boulevard, Sector-4",
            city: "Guwahati",
            state: "Assam",
            pin: "781005",
            phone: user?.phone || "+91 98765-43210",
            email: user?.email || "care@apexmedical.com"
          }}
          user={user}
          templateSettings={{
            consult_template: form.consult_template,
            consult_header: form.consult_header,
            consult_footer: form.consult_footer
          }}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

const TABS = [
  { id: "profile",    label: "Profile",    icon: <User size={17} />,          component: ProfileSettings          },
  { id: "clinic",     label: "Clinic",     icon: <Building2 size={17} />,     component: ClinicSettings           },
  { id: "billing",    label: "Billing",    icon: <ReceiptText size={17} />,   component: BillingSettings          },
  { id: "templates",  label: "Templates",  icon: <FileText size={17} />,      component: BillTemplateSettings     },
  { id: "rx-templates", label: "Patient Templates", icon: <Stethoscope size={17} />, component: ConsultTemplateSettings },
  { id: "security",   label: "Security",   icon: <Shield size={17} />,        component: SecuritySettings         },
  { id: "appearance", label: "Appearance", icon: <Palette size={17} />,       component: AppearanceSettings       },
];

export default function Settings() {
  const [active, setActive] = useState("profile");
  const current = TABS.find(t => t.id === active);
  const Component = current?.component;

  return (
    <DashboardLayout>
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 mb-5">
        <h1 className="text-lg font-semibold text-slate-800">Settings</h1>
        <p className="text-xs text-slate-400 mt-0.5">Manage your account, clinic and preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Sidebar tabs */}
        <aside className="lg:w-56 shrink-0">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActive(t.id)}
                className={`w-full flex items-center justify-between px-4 py-3.5 text-sm transition-colors border-b border-slate-100 last:border-b-0 ${active === t.id ? "bg-blue-50 text-blue-600 font-semibold" : "text-slate-600 hover:bg-slate-50"}`}>
                <div className="flex items-center gap-3">
                  <span className={active === t.id ? "text-blue-600" : "text-slate-400"}>{t.icon}</span>
                  {t.label}
                </div>
                <ChevronRight size={14} className={active === t.id ? "text-blue-400" : "text-slate-300"} />
              </button>
            ))}
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {Component && <Component />}
        </div>
      </div>
    </DashboardLayout>
  );
}
