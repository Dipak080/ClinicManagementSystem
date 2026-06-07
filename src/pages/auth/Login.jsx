import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ReactDOM from "react-dom";
import { Phone, Lock, Eye, EyeOff, Stethoscope, CheckCircle2, ArrowRight, X, Loader2 } from "lucide-react";
import { api, getErrorMessage } from "../../api";
import { useAuth } from "../../context/AuthContext";
import DevFillButton from "../../components/ui/DevFillButton";

const FEATURES = [
  { text: "Patient records & visit history" },
  { text: "Consultation & prescription tools" },
  { text: "Consultations & billing management" },
  { text: "Staff roles & permission control" },
];

function ForgotPasswordModal({ onClose }) {
  const [step,       setStep]       = useState("phone"); // "phone" | "otp" | "newpw" | "done"
  const [phone,      setPhone]      = useState("");
  const [otp,        setOtp]        = useState("");
  const [newPw,      setNewPw]      = useState("");
  const [confirmPw,  setConfirmPw]  = useState("");
  const [showNewPw,  setShowNewPw]  = useState(false);
  const [showConPw,  setShowConPw]  = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");

  const normalPhone = () => phone.replace(/\s+/g, "");

  const handlePhoneSubmit = async e => {
    e.preventDefault();
    if (!phone.trim()) { setError("Please enter your registered phone number."); return; }
    if (!/^\d{7,15}$/.test(normalPhone())) { setError("Enter a valid phone number."); return; }
    setLoading(true); setError("");
    try {
      const res = await api.forgotPassword({ phone: normalPhone() });
      if (res.status) {
        setStep("otp");
      } else {
        setError(res.message || "No account found with this phone number.");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not send OTP. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async e => {
    e.preventDefault();
    if (!otp.trim()) { setError("Please enter the OTP."); return; }
    setLoading(true); setError("");
    try {
      const res = await api.verifyOtp({ phone: normalPhone(), otp });
      if (res.status) {
        setStep("newpw");
      } else {
        setError(res.message || "Invalid OTP. Please try again.");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not verify OTP. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleNewPwSubmit = async e => {
    e.preventDefault();
    if (newPw.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPw !== confirmPw) { setError("Passwords do not match."); return; }
    setLoading(true); setError("");
    try {
      const res = await api.resetPassword({ phone: normalPhone(), new_password: newPw });
      if (res.status) {
        setStep("done");
      } else {
        setError(res.message || "Failed to reset password.");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not reset password. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const steps = ["phone", "otp", "newpw", "done"];
  const stepIdx = steps.indexOf(step);

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10 overflow-hidden animate-scale-in">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Lock size={15} className="text-blue-600" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">Reset Password</h3>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
            <X size={14} />
          </button>
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-2 pt-4 px-5">
          {steps.map((s, i) => (
            <div key={s} className={`h-1.5 rounded-full transition-all duration-300 ${i <= stepIdx ? "bg-blue-600" : "bg-slate-200"} ${i === stepIdx ? "w-6" : "w-3"}`} />
          ))}
        </div>

        <div className="px-5 py-5">
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4">{error}</p>}

          {/* Step 1 — Phone */}
          {step === "phone" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Enter your registered phone number to receive an OTP.
                </p>
                <DevFillButton onFill={() => setPhone("9876543210")} />
              </div>
              <form onSubmit={handlePhoneSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">Phone Number</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => { setPhone(e.target.value); setError(""); }}
                      placeholder="98765XXXXX"
                      autoFocus
                      className="w-full h-10 pl-10 pr-4 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all">
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <>Send OTP <ArrowRight size={14} /></>}
                </button>
              </form>
            </>
          )}

          {/* Step 2 — OTP */}
          {step === "otp" && (
            <>
              <p className="text-xs text-slate-500 mb-1 leading-relaxed">
                OTP sent to <strong className="text-slate-700">{phone}</strong>.
              </p>
              <p className="text-xs text-slate-400 mb-4">Enter the 6-digit OTP below.</p>
              <form onSubmit={handleOtpSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">OTP</label>
                  <input
                    type="text"
                    value={otp}
                    onChange={e => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                    placeholder="Enter OTP"
                    maxLength={6}
                    autoFocus
                    className="w-full h-12 border border-slate-200 rounded-xl px-4 text-center text-xl font-bold tracking-[0.4em] text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                  />
                  <p className="text-[11px] text-slate-400 mt-1.5 text-center">Check your registered phone for the OTP</p>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all">
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <>Verify OTP <ArrowRight size={14} /></>}
                </button>
                <button type="button" onClick={() => { setStep("phone"); setError(""); }}
                  className="w-full text-xs text-slate-400 hover:text-blue-600 transition-colors">
                  ← Back to phone number
                </button>
              </form>
            </>
          )}

          {/* Step 3 — New Password */}
          {step === "newpw" && (
            <>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Set a new password for <strong className="text-slate-700">{phone}</strong>.
              </p>
              <form onSubmit={handleNewPwSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">New Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showNewPw ? "text" : "password"}
                      value={newPw}
                      onChange={e => { setNewPw(e.target.value); setError(""); }}
                      placeholder="Min. 6 characters"
                      autoFocus
                      className="w-full h-10 pl-10 pr-9 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                    <button type="button" onClick={() => setShowNewPw(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showNewPw ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">Confirm Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showConPw ? "text" : "password"}
                      value={confirmPw}
                      onChange={e => { setConfirmPw(e.target.value); setError(""); }}
                      placeholder="Re-enter password"
                      className="w-full h-10 pl-10 pr-9 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                    <button type="button" onClick={() => setShowConPw(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showConPw ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all">
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <>Set Password <ArrowRight size={14} /></>}
                </button>
              </form>
            </>
          )}

          {/* Step 4 — Done */}
          {step === "done" && (
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 size={24} className="text-green-500" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Password Reset!</h4>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Your password has been updated. You can now log in with your new password.
              </p>
              <button onClick={onClose}
                className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-all">
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function Login() {
  const navigate   = useNavigate();
  const { login }  = useAuth();

  const [phone,      setPhone]      = useState("");
  const [password,   setPassword]   = useState("");
  const [showPwd,    setShowPwd]    = useState(false);
  const [remember,   setRemember]   = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [errors,     setErrors]     = useState({});
  const [showForgot, setShowForgot] = useState(false);

  const validate = () => {
    const errs = {};
    if (!phone.trim()) errs.phone = "Phone number is required.";
    else if (!/^\d{7,15}$/.test(phone.replace(/\s+/g, ""))) errs.phone = "Enter a valid phone number.";
    if (!password) errs.password = "Password is required.";
    return errs;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError(""); setErrors({});
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res = await api.login({ phone: phone.replace(/\s+/g, ""), password });
      if (res.status) {
        login(res.data);
        // For staff, navigate to the first page they have access to; doctors go to dashboard
        const userData = res.data;
        if (userData.permissions) {
          const ORDER = ["dashboard","patients","consultations","reports","staff","settings"];
          const first = ORDER.find(k => {
            const cap = k.charAt(0).toUpperCase() + k.slice(1);
            return !!(userData.permissions[cap]?.View);
          });
          navigate(first ? `/${first}` : "/dashboard");
        } else {
          navigate("/dashboard");
        }
      } else if (res.needs_otp) {
        navigate("/register", { state: { userId: res.user_id, phone: res.phone, step: "otp" } });
      } else {
        setError(res.message || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-slate-200 overflow-hidden flex flex-col lg:flex-row animate-fade-in">

        {/* ── Left panel ── */}
        <div className="relative lg:w-[46%] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-10 flex flex-col justify-between overflow-hidden">
          <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-white/5" />
          <div className="absolute -bottom-20 -right-10 w-80 h-80 rounded-full bg-white/5" />
          <div className="absolute top-1/2 right-0 w-40 h-40 rounded-full bg-blue-500/30" />

          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Stethoscope size={20} className="text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">DocPanel</span>
          </div>

          <div className="relative mt-10">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Your Clinic,<br />Fully Digital.
            </h1>
            <p className="mt-4 text-blue-100 text-sm leading-relaxed">
              A complete practice management system built for modern doctors and clinics.
            </p>
            <div className="mt-8 space-y-3">
              {FEATURES.map(f => (
                <div key={f.text} className="flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-blue-300 shrink-0" />
                  <span className="text-blue-100 text-sm">{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-10 border-t border-white/10 pt-6">
            <p className="text-blue-200 text-xs leading-relaxed italic">
              "DocPanel reduced my paperwork by 80% — I can focus entirely on patient care."
            </p>
            <div className="flex items-center gap-2.5 mt-3">
              <div className="w-8 h-8 rounded-full bg-blue-400/40 ring-2 ring-white/30 flex items-center justify-center text-white text-xs font-bold shrink-0">DB</div>
              <div>
                <p className="text-white text-xs font-semibold">Dr. Dipak Barman</p>
                <p className="text-blue-300 text-[11px]">General Physician, Guwahati</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right panel — form ── */}
        <div className="flex-1 p-8 sm:p-12 flex flex-col justify-center">
          <div className="flex items-start justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Welcome back</h2>
              <p className="text-slate-500 text-sm mt-1">Sign in with your phone number</p>
            </div>
            <DevFillButton onFill={() => { setPhone("9876543210"); setPassword("password123"); }} />
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Phone Number
              </label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={e => { setPhone(e.target.value); setErrors(p => ({ ...p, phone: "" })); }}
                  placeholder="98765XXXXX"
                  className={`w-full h-11 pl-10 pr-4 border rounded-xl text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 transition-all ${errors.phone ? "border-red-400 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"}`}
                />
              </div>
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Password</label>
                <button type="button" onClick={() => setShowForgot(true)} className="text-xs text-blue-600 hover:underline font-medium transition-colors">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: "" })); }}
                  placeholder="Enter your password"
                  className={`w-full h-11 pl-10 pr-10 border rounded-xl text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 transition-all ${errors.password ? "border-red-400 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"}`}
                />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>

            {/* Remember me */}
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <div onClick={() => setRemember(v => !v)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${remember ? "bg-blue-600 border-blue-600" : "border-slate-300"}`}>
                {remember && <svg viewBox="0 0 10 8" className="w-2.5 h-2" fill="none"><path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </div>
              <span className="text-sm text-slate-600">Remember me for 30 days</span>
            </label>

            {/* Submit */}
            <button type="submit" disabled={loading}
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-70 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-200">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <>Sign In <ArrowRight size={15} /></>}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{" "}
            <Link to="/register" className="text-blue-600 font-semibold hover:underline">
              Create one free
            </Link>
          </p>
        </div>
      </div>

      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}
