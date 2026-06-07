import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Building2, User, Mail, Lock, Eye, EyeOff,
  Phone, Stethoscope, ArrowRight, CheckCircle2, ShieldCheck,
} from "lucide-react";
import { api, getErrorMessage } from "../../api";
import { useAuth } from "../../context/AuthContext";
import DevFillButton from "../../components/ui/DevFillButton";

const SPECIALIZATIONS = [
  "General Physician", "Cardiologist", "Dermatologist", "Neurologist",
  "Orthopedic", "Pediatrician", "Gynecologist", "ENT Specialist",
  "Ophthalmologist", "Psychiatrist", "Dentist", "Other",
];

function Field({ label, icon, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          {icon}
        </span>
        {children}
      </div>
    </div>
  );
}

// ── OTP step ────────────────────────────────────────────────────────────────
function OtpStep({ userId, email, onSuccess, onLogin }) {
  const [digits,    setDigits]    = useState(["", "", "", "", "", ""]);
  const [loading,   setLoading]   = useState(false);
  const [resending, setResending] = useState(false);
  const [error,     setError]     = useState("");
  const [countdown, setCountdown] = useState(30);
  const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    refs[0].current?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleKey = (i, e) => {
    if (e.key === "Backspace") {
      if (digits[i]) {
        const d = [...digits]; d[i] = ""; setDigits(d);
      } else if (i > 0) {
        refs[i - 1].current?.focus();
      }
      return;
    }
    if (!/^\d$/.test(e.key)) return;
    const d = [...digits]; d[i] = e.key; setDigits(d);
    if (i < 5) refs[i + 1].current?.focus();
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const d = text.split("").concat(Array(6).fill("")).slice(0, 6);
    setDigits(d);
    refs[Math.min(text.length, 5)].current?.focus();
    e.preventDefault();
  };

  const handleVerify = async () => {
    const otp = digits.join("");
    if (otp.length < 6) { setError("Please enter the 6-digit OTP."); return; }
    setError(""); setLoading(true);
    try {
      const res = await api.verifyOtp({ user_id: userId, otp });
      if (res.status) {
        onLogin(res.data);
        onSuccess();
      } else {
        setError(res.message || "Invalid OTP.");
        setDigits(["", "", "", "", "", ""]);
        refs[0].current?.focus();
      }
    } catch (err) {
      setError(getErrorMessage(err, "Cannot connect to server."));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true); setError("");
    try {
      await api.resendOtp({ user_id: userId });
      setCountdown(30);
      setDigits(["", "", "", "", "", ""]);
      refs[0].current?.focus();
    } catch (err) {
      setError(getErrorMessage(err, "Resend failed. Try again."));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col items-center text-center max-w-sm mx-auto w-full">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-5">
        <ShieldCheck size={28} className="text-blue-600" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800">Verify your email</h2>
      <p className="text-slate-500 text-sm mt-2 leading-relaxed">
        We've sent a 6-digit OTP to<br />
        <span className="font-semibold text-slate-700">{email}</span>
      </p>
      <p className="mt-1 text-xs text-blue-600 font-medium bg-blue-50 border border-blue-100 rounded-lg px-3 py-1.5 inline-block">
        Default OTP for testing: <span className="font-bold tracking-widest">123456</span>
      </p>

      {error && (
        <div className="mt-4 w-full px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
          {error}
        </div>
      )}

      {/* 6-box OTP input */}
      <div className="flex gap-2.5 mt-6" onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={refs[i]}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={d}
            onKeyDown={e => handleKey(i, e)}
            onChange={() => {}}
            className={`w-11 h-13 text-center text-xl font-bold border rounded-xl outline-none transition-all
              ${d ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-800"}
              focus:border-blue-500 focus:ring-2 focus:ring-blue-100`}
            style={{ height: "52px" }}
          />
        ))}
      </div>

      <button
        onClick={handleVerify}
        disabled={loading}
        className="w-full mt-6 h-11 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
      >
        {loading ? (
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
          </svg>
        ) : (
          <><CheckCircle2 size={15} /> Verify & Activate</>
        )}
      </button>

      <div className="mt-4 text-sm text-slate-500">
        Didn't receive it?{" "}
        {countdown > 0 ? (
          <span className="text-slate-400">Resend in {countdown}s</span>
        ) : (
          <button
            onClick={handleResend}
            disabled={resending}
            className="text-blue-600 font-semibold hover:underline disabled:opacity-60"
          >
            {resending ? "Resending…" : "Resend OTP"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Register page ───────────────────────────────────────────────────────
export default function Register() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();
  const fromLogin = location.state;

  const [step,     setStep]     = useState(fromLogin?.step === "otp" ? "otp" : "form");
  const [userId,   setUserId]   = useState(fromLogin?.userId ?? null);
  const [regEmail, setRegEmail] = useState(fromLogin?.email  ?? "");
  const [form, setForm] = useState({
    clinicName:     "",
    doctorName:     "",
    specialization: "",
    email:          "",
    phone:          "",
    password:       "",
    confirm:        "",
  });
  const [showPwd,     setShowPwd]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed,      setAgreed]      = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.clinicName || !form.doctorName || !form.email || !form.password) {
      setError("Please fill in all required fields."); return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters."); return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match."); return;
    }
    if (!agreed) {
      setError("Please accept the terms & conditions."); return;
    }
    setLoading(true);
    try {
      const res = await api.register({
        clinic_name:    form.clinicName,
        doctor_name:    form.doctorName,
        specialization: form.specialization,
        email:          form.email,
        phone:          form.phone,
        password:       form.password,
      });
      if (res.status) {
        setUserId(res.data.user_id);
        setRegEmail(res.data.email);
        setStep("otp");
      } else {
        setError(res.message || "Registration failed.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-11 pl-10 pr-4 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all bg-white";

  const pwdStrength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6)         s++;
    if (p.length >= 10)        s++;
    if (/[A-Z]/.test(p))      s++;
    if (/[0-9]/.test(p))      s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"][pwdStrength];
  const strengthColor = ["", "bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-emerald-400", "bg-emerald-500"][pwdStrength];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-slate-200 overflow-hidden flex flex-col lg:flex-row">

        {/* ── Left panel — form / otp ── */}
        <div className="flex-1 p-8 sm:p-10 flex flex-col justify-center">

          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
              <Stethoscope size={18} className="text-white" />
            </div>
            <span className="font-bold text-slate-800 text-base tracking-tight">DocPanel</span>
          </div>

          {step === "otp" ? (
            <OtpStep
              userId={userId}
              email={regEmail}
              onLogin={login}
              onSuccess={() => navigate("/dashboard")}
            />
          ) : (
            <>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Create your account</h2>
                  <p className="text-slate-500 text-sm mt-1">Set up your clinic in under 2 minutes</p>
                </div>
                <DevFillButton onFill={() => {
                  setForm({
                    clinicName:     "City Care Clinic",
                    doctorName:     "Dr. Rahul Sharma",
                    specialization: "General Physician",
                    email:          "doctor@cityclinic.com",
                    phone:          "9876543210",
                    password:       "Test@1234",
                    confirm:        "Test@1234",
                  });
                  setAgreed(true);
                }} />
              </div>

              {error && (
                <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Row 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Clinic / Hospital Name *" icon={<Building2 size={15} />}>
                    <input type="text" value={form.clinicName} onChange={set("clinicName")}
                      placeholder="City Care Clinic" className={inputCls} />
                  </Field>
                  <Field label="Doctor Full Name *" icon={<User size={15} />}>
                    <input type="text" value={form.doctorName} onChange={set("doctorName")}
                      placeholder="Dr. Dipak Barman" className={inputCls} />
                  </Field>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Specialization</label>
                    <div className="relative">
                      <Stethoscope size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <select value={form.specialization} onChange={set("specialization")}
                        className="w-full h-11 pl-10 pr-4 border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all bg-white appearance-none">
                        <option value="">Select specialization</option>
                        {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <Field label="Phone Number" icon={<Phone size={15} />}>
                    <input type="tel" value={form.phone} onChange={set("phone")}
                      placeholder="98765 43210" className={inputCls} />
                  </Field>
                </div>

                {/* Email */}
                <Field label="Email Address *" icon={<Mail size={15} />}>
                  <input type="email" value={form.email} onChange={set("email")}
                    placeholder="doctor@clinic.com" className={inputCls} />
                </Field>

                {/* Row 3: passwords */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Password *</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input type={showPwd ? "text" : "password"} value={form.password} onChange={set("password")}
                        placeholder="Min. 6 characters" className={`${inputCls} pr-10`} />
                      <button type="button" onClick={() => setShowPwd(v => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {form.password && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex gap-0.5 flex-1">
                          {[1,2,3,4,5].map(i => (
                            <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= pwdStrength ? strengthColor : "bg-slate-100"}`} />
                          ))}
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">{strengthLabel}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Confirm Password *</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input type={showConfirm ? "text" : "password"} value={form.confirm} onChange={set("confirm")}
                        placeholder="Re-enter password"
                        className={`${inputCls} pr-10 ${form.confirm && form.confirm !== form.password ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""}`} />
                      <button type="button" onClick={() => setShowConfirm(v => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {form.confirm && form.confirm !== form.password && (
                      <p className="text-[11px] text-red-500 mt-1.5">Passwords don't match</p>
                    )}
                    {form.confirm && form.confirm === form.password && form.password && (
                      <p className="text-[11px] text-emerald-600 mt-1.5 flex items-center gap-1"><CheckCircle2 size={11} /> Passwords match</p>
                    )}
                  </div>
                </div>

                {/* Terms */}
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <div onClick={() => setAgreed(v => !v)}
                    className={`mt-0.5 w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-colors ${agreed ? "bg-blue-600 border-blue-600" : "border-slate-300"}`}>
                    {agreed && <svg viewBox="0 0 10 8" className="w-2.5 h-2" fill="none"><path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>
                  <span className="text-sm text-slate-600">I agree to the Terms of Service and Privacy Policy</span>
                </label>

                {/* Submit */}
                <button type="submit" disabled={loading}
                  className="w-full h-11 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all">
                  {loading ? (
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
                    </svg>
                  ) : (
                    <>Create Account <ArrowRight size={15} /></>
                  )}
                </button>
              </form>

              <p className="text-center text-sm text-slate-500 mt-5">
                Already have an account?{" "}
                <Link to="/login" className="text-blue-600 font-semibold hover:underline">Sign in</Link>
              </p>
            </>
          )}
        </div>

        {/* ── Right panel — branding ── */}
        <div className="hidden lg:flex lg:w-[38%] relative bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 p-10 flex-col justify-between overflow-hidden">
          <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-blue-500/10" />
          <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-indigo-500/10" />
          <div className="absolute top-1/3 -right-8 w-32 h-32 rounded-full bg-blue-400/10" />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/20 border border-blue-400/30 rounded-full text-blue-300 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              Free for solo practitioners
            </span>
          </div>

          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-6 shadow-lg shadow-blue-500/30">
              <Stethoscope size={28} className="text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white leading-snug">
              Everything you need<br />to run your clinic
            </h3>
            <div className="mt-6 space-y-3">
              {[
                "Complete EMR & consultation notes",
                "Smart prescription printing",
                "Automated appointment reminders",
                "Revenue & billing reports",
                "Multi-staff with permissions",
              ].map(item => (
                <div key={item} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={11} className="text-emerald-400" />
                  </div>
                  <span className="text-slate-300 text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-3">
            {[
              { label: "Clinics active",     value: "2,400+" },
              { label: "Patients managed",   value: "1.2M+"  },
            ].map(s => (
              <div key={s.label} className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-white font-bold text-xl">{s.value}</p>
                <p className="text-slate-400 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
