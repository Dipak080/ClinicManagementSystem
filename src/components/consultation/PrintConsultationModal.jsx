import { useRef } from "react";
import ReactDOM from "react-dom";
import { X, Printer } from "lucide-react";
import { fmtDate } from "../../utils/format";

// ── Helpers ───────────────────────────────────────────────────────────────────
const rxNo = (c) => {
  const id = typeof c === "object" && c !== null ? (c.consultation_seq ?? c.id) : c;
  return `RX-${String(id || 0).padStart(5, "0")}`;
};

const meds   = (c) => (c.medicines  || []).filter(m => m?.medicine);
const diags  = (c) => (c.diagnoses  || []).filter(d => d?.diagnosis);
const comps  = (c) => (c.complaints || []).filter(x => x?.complaint);
const tests  = (c) => Array.isArray(c.tests) ? c.tests.filter(Boolean) : [];

const nextVisit = (c) =>
  c.next_visit_date
    ? fmtDate(c.next_visit_date)
    : c.next_visit_count
    ? `In ${c.next_visit_count} ${c.next_visit_unit || ""}`
    : null;

const bp = (c) =>
  c.bp_systolic && c.bp_diastolic ? `${c.bp_systolic}/${c.bp_diastolic} mmHg`
  : c.bp_systolic ? `${c.bp_systolic} mmHg`
  : null;

const vitals = (c) => [
  ["BP",     bp(c)],
  ["Pulse",  c.pulse   ? `${c.pulse}/min`  : null],
  ["Temp",   c.temperature ? `${c.temperature}°F` : null],
  ["Weight", c.weight  ? `${c.weight} kg`  : null],
  ["Height", c.height  ? `${c.height} cm`  : null],
  ["SpO2",   c.spo2    ? `${c.spo2}%`      : null],
].filter(([, v]) => v);

// ── Clinic Logo / Initial icon ─────────────────────────────────────────────────
function ClinicIcon({ clinic, size = 44, style = {} }) {
  const init = (clinic.clinic_name || "C")[0].toUpperCase();
  const base = { width: size, height: size, flexShrink: 0 };
  if (clinic.clinic_logo) {
    return (
      <img src={clinic.clinic_logo} alt="clinic logo"
        style={{ ...base, objectFit: "contain" }} />
    );
  }
  return (
    <div style={{ ...base, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: Math.round(size * 0.45), fontWeight: 800, ...style }}>
      {init}
    </div>
  );
}

// ── Shared body content ───────────────────────────────────────────────────────
function ConsultBody({ c, px = 44, medTableStyle = false }) {
  const vs  = vitals(c);
  const ds  = diags(c);
  const cs  = comps(c);
  const ms  = meds(c);
  const ts  = tests(c);

  const Sec = ({ title, children }) => (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 2, margin: "0 0 8px", paddingBottom: 5, borderBottom: "1px solid #f1f5f9" }}>
        {title}
      </p>
      {children}
    </div>
  );

  return (
    <div style={{ padding: `16px ${px}px 0` }}>

      {/* Vitals */}
      {vs.length > 0 && (
        <Sec title="Vitals">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 28px", fontSize: 13, color: "#374151" }}>
            {vs.map(([k, v]) => <span key={k}><strong style={{ color: "#6b7280" }}>{k}:</strong> {v}</span>)}
          </div>
        </Sec>
      )}

      {/* Chief Complaint */}
      {cs.length > 0 && (
        <Sec title="Chief Complaint">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
            {cs.map((x, i) => (
              <span key={i} style={{ display: "inline-block", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 4, padding: "2px 10px", fontSize: 12, color: "#374151" }}>
                {x.complaint}
              </span>
            ))}
          </div>
        </Sec>
      )}

      {/* Diagnosis */}
      {ds.length > 0 && (
        <Sec title="Diagnosis">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
            {ds.map((d, i) => (
              <span key={i} style={{ display: "inline-block", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 4, padding: "3px 12px", fontSize: 13, fontWeight: 600, color: "#15803d" }}>
                {d.diagnosis}{d.duration ? ` — ${d.duration}` : ""}
              </span>
            ))}
          </div>
        </Sec>
      )}

      {/* Medications */}
      {ms.length > 0 && (
        <Sec title="Medications (Rx)">
          {medTableStyle ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e5e7eb" }}>
                  {["#", "Drug", "Dose", "Timing", "Frequency", "Duration"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "7px 10px", color: "#475569", fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ms.map((m, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                    <td style={{ padding: "9px 10px", color: "#94a3b8", fontSize: 11 }}>{i + 1}</td>
                    <td style={{ padding: "9px 10px", fontWeight: 700, color: "#111" }}>{m.medicine}</td>
                    <td style={{ padding: "9px 10px", color: "#374151" }}>{m.dose || "—"}</td>
                    <td style={{ padding: "9px 10px", color: "#374151" }}>{m.timing || "—"}</td>
                    <td style={{ padding: "9px 10px", color: "#374151" }}>{m.frequency || "—"}</td>
                    <td style={{ padding: "9px 10px", color: "#374151" }}>{m.duration || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ol style={{ margin: 0, padding: "0 0 0 20px" }}>
              {ms.map((m, i) => (
                <li key={i} style={{ marginBottom: 11, lineHeight: 1.5 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#111" }}>{m.medicine}</span>
                  {m.dose && <span style={{ fontSize: 12, color: "#6b7280" }}> · {m.dose}</span>}
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                    {[m.timing, m.frequency, m.duration].filter(Boolean).join("  ·  ")}
                    {m.notes && <span style={{ color: "#9ca3af" }}>  ({m.notes})</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Sec>
      )}

      {/* Tests */}
      {ts.length > 0 && (
        <Sec title="Tests Requested">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 8px" }}>
            {ts.map((t, i) => (
              <span key={i} style={{ display: "inline-block", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 4, padding: "2px 10px", fontSize: 12, color: "#374151" }}>
                {t}
              </span>
            ))}
          </div>
        </Sec>
      )}

      {/* Advice */}
      {c.advice && (
        <Sec title="Advice">
          <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.7, background: "#f8fafc", padding: "8px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}
            dangerouslySetInnerHTML={{ __html: c.advice }} />
        </Sec>
      )}

      {/* Diet & Exercise */}
      {c.diet && (
        <Sec title="Diet &amp; Exercise">
          <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.7, background: "#f0fdf4", padding: "8px 12px", borderRadius: 6, border: "1px solid #bbf7d0" }}
            dangerouslySetInnerHTML={{ __html: c.diet }} />
        </Sec>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T1 — Classic Prescription  (letterhead, bold divider, Rx symbol)
// ══════════════════════════════════════════════════════════════════════════════
function T1Classic({ clinic, user, c, row, header, footer }) {
  const nv = nextVisit(c);
  return (
    <div style={{ fontFamily: "Arial, 'Helvetica Neue', sans-serif", background: "#fff", maxWidth: 700, margin: "0 auto" }}>

      {/* ── HEADER ── */}
      <div style={{ padding: "24px 44px 16px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          {header
            ? <div style={{ whiteSpace: "pre-line", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
            : <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 8, background: "#111", marginTop: 3, flexShrink: 0 }} />
                <div>
                  <h1 style={{ fontSize: 22, fontWeight: 900, color: "#111", margin: "0 0 3px", letterSpacing: -0.3 }}>{clinic.clinic_name || "Clinic Name"}</h1>
                  {clinic.tagline && <p style={{ fontSize: 12, color: "#6b7280", fontStyle: "italic", margin: "0 0 6px" }}>{clinic.tagline}</p>}
                  <div style={{ fontSize: 11, color: "#6b7280", lineHeight: 1.9 }}>
                    {clinic.address && <div>{clinic.address}</div>}
                    {[clinic.city, clinic.state, clinic.pin].filter(Boolean).join(", ")}
                    {clinic.phone && <div>Tel: {clinic.phone}</div>}
                    {clinic.email && <div>{clinic.email}</div>}
                  </div>
                </div>
              </div>
          }
        </div>
        <div style={{ textAlign: "right" }}>
          {user?.doctor_name && <p style={{ fontSize: 16, fontWeight: 700, color: "#111", margin: "0 0 3px" }}>Dr. {user.doctor_name}</p>}
          {user?.qualification && <p style={{ fontSize: 12, color: "#6b7280", margin: "0 0 2px" }}>{user.qualification}</p>}
          {user?.specialization && <p style={{ fontSize: 12, fontWeight: 600, color: "#374151", margin: "0 0 2px" }}>{user.specialization}</p>}
          {user?.reg_number && <p style={{ fontSize: 11, color: "#9ca3af", margin: 0 }}>Reg: {user.reg_number}</p>}
        </div>
      </div>

      {/* Bold divider */}
      <div style={{ height: 2, background: "#111", margin: "0 44px 14px" }} />

      {/* Patient row */}
      <div style={{ padding: "0 44px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 26, fontSize: 13 }}>
          <span><strong>Patient:</strong> {row?.patient || c.patient_name}</span>
          {row?.age  && <span><strong>Age:</strong> {row.age}</span>}
          {row?.gender && <span><strong>Gender:</strong> {row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender}</span>}
        </div>
        <div style={{ display: "flex", gap: 20, fontSize: 12, color: "#6b7280" }}>
          <span><strong>Date:</strong> {fmtDate(c.consultation_date || c.created_at)}</span>
          <span style={{ fontFamily: "monospace", color: "#374151" }}>{rxNo(c)}</span>
        </div>
      </div>

      <div style={{ height: 1, background: "#e5e7eb", margin: "0 44px 0" }} />

      {/* Rx symbol */}
      <div style={{ padding: "12px 44px 4px", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 28, fontWeight: 900, fontStyle: "italic", color: "#111", lineHeight: 1 }}>℞</span>
        <div style={{ height: 1, flex: 1, background: "#f3f4f6" }} />
      </div>

      {/* ── BODY ── */}
      <ConsultBody c={c} px={44} medTableStyle={false} />

      {/* ── FOOTER ── */}
      <div style={{ padding: "20px 44px 24px", borderTop: "2px solid #111", marginTop: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ fontSize: 12 }}>
          {nv && <p style={{ color: "#2563eb", fontWeight: 600, margin: "0 0 5px" }}>Next Visit: {nv}</p>}
          <p style={{ fontSize: 11, color: "#9ca3af", margin: 0, fontStyle: "italic" }}>
            {footer || "This is a computer-generated prescription."}
          </p>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 130, borderTop: "1px solid #111", paddingTop: 5, marginTop: 42 }}>
            <p style={{ fontSize: 12, fontWeight: 700, margin: "0 0 2px" }}>{user?.doctor_name ? `Dr. ${user.doctor_name}` : "Doctor's Signature"}</p>
            {user?.qualification && <p style={{ fontSize: 10, color: "#6b7280", margin: 0 }}>{user.qualification}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T2 — Modern Blue  (blue top bar, logo, light-blue patient strip, blue footer)
// ══════════════════════════════════════════════════════════════════════════════
function T2Modern({ clinic, user, c, row, header, footer }) {
  const nv = nextVisit(c);
  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#fff", maxWidth: 700, margin: "0 auto" }}>

      {/* Blue top bar */}
      <div style={{ height: 5, background: "#1e3a8a" }} />

      {/* ── HEADER ── */}
      <div style={{ padding: "22px 44px 18px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 14 }}>
          <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 10, background: "#1e3a8a" }} />
          <div>
            {header
              ? <div style={{ whiteSpace: "pre-line", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
              : <>
                  <h1 style={{ fontSize: 18, fontWeight: 800, color: "#1e3a8a", margin: "0 0 3px" }}>{clinic.clinic_name || "Clinic Name"}</h1>
                  {clinic.tagline && <p style={{ fontSize: 11, color: "#6b7280", margin: "0 0 5px" }}>{clinic.tagline}</p>}
                  <div style={{ fontSize: 11, color: "#6b7280", lineHeight: 1.7 }}>
                    {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                    {clinic.phone ? ` · ${clinic.phone}` : ""}
                  </div>
                </>
            }
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          {user?.doctor_name && <p style={{ fontSize: 15, fontWeight: 700, color: "#1e3a8a", margin: "0 0 3px" }}>Dr. {user.doctor_name}</p>}
          {user?.qualification && <p style={{ fontSize: 11, color: "#6b7280", margin: "0 0 2px" }}>{user.qualification}</p>}
          {user?.specialization && <p style={{ fontSize: 12, fontWeight: 600, color: "#374151", margin: "0 0 2px" }}>{user.specialization}</p>}
          {user?.reg_number && <p style={{ fontSize: 11, color: "#9ca3af", margin: 0 }}>Reg: {user.reg_number}</p>}
        </div>
      </div>

      {/* Patient strip */}
      <div style={{ background: "#eff6ff", borderTop: "1px solid #bfdbfe", borderBottom: "1px solid #bfdbfe", padding: "10px 44px", display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 24, fontSize: 13 }}>
          <span><strong style={{ color: "#1e3a8a" }}>Patient:</strong> {row?.patient || c.patient_name}</span>
          {row?.age && <span><strong style={{ color: "#1e3a8a" }}>Age:</strong> {row.age}</span>}
          {row?.gender && <span><strong style={{ color: "#1e3a8a" }}>Gender:</strong> {row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender}</span>}
        </div>
        <div style={{ display: "flex", gap: 18, fontSize: 12, color: "#6b7280" }}>
          <span><strong>Date:</strong> {fmtDate(c.consultation_date || c.created_at)}</span>
          <span style={{ fontFamily: "monospace", color: "#1e3a8a", fontWeight: 700 }}>{rxNo(c)}</span>
        </div>
      </div>

      {/* ── BODY ── */}
      <ConsultBody c={c} px={44} medTableStyle={false} />

      {/* ── FOOTER ── */}
      <div style={{ background: "#1e3a8a", marginTop: 20, padding: "14px 44px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          {nv && <p style={{ color: "#bfdbfe", fontSize: 12, margin: "0 0 3px" }}>Next Visit: <strong style={{ color: "#fff" }}>{nv}</strong></p>}
          <p style={{ fontSize: 11, color: "#93c5fd", margin: 0 }}>{footer || "Computer-generated prescription."}</p>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 120, borderTop: "1px solid #3b82f6", paddingTop: 4, marginTop: 36 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "#fff", margin: "0 0 1px" }}>{user?.doctor_name ? `Dr. ${user.doctor_name}` : "Signature"}</p>
            {user?.specialization && <p style={{ fontSize: 10, color: "#93c5fd", margin: 0 }}>{user.specialization}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T3 — Hospital Formal  (centered title, logo box, patient grid, med table)
// ══════════════════════════════════════════════════════════════════════════════
function T3Formal({ clinic, user, c, row, header, footer }) {
  const nv = nextVisit(c);
  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#fff", maxWidth: 700, margin: "0 auto", border: "1px solid #e5e7eb" }}>

      {/* ── HEADER ── */}
      <div style={{ padding: "20px 44px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          {/* Logo box */}
          <div style={{ width: 58, height: 58, border: "2px solid #e5e7eb", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: "50%", background: "#f1f5f9", color: "#64748b" }} />
          </div>

          {/* Center: clinic + department */}
          <div style={{ flex: 1, textAlign: "center", padding: "0 16px" }}>
            {header
              ? <div style={{ whiteSpace: "pre-line", fontSize: 13, lineHeight: 1.7, textAlign: "center" }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
              : <>
                  <h1 style={{ fontSize: 18, fontWeight: 900, color: "#111", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 0.5 }}>{clinic.clinic_name || "Clinic Name"}</h1>
                  {clinic.tagline && <p style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>{clinic.tagline}</p>}
                  {user?.specialization && <p style={{ fontSize: 12, fontWeight: 700, color: "#374151", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: 0.5 }}>DEPARTMENT OF {user.specialization.toUpperCase()}</p>}
                  <div style={{ fontSize: 11, color: "#6b7280" }}>
                    {[clinic.address, clinic.city, clinic.state].filter(Boolean).join(", ")}
                    {clinic.phone ? ` · ${clinic.phone}` : ""}
                  </div>
                </>
            }
          </div>

          {/* Right: Reg */}
          <div style={{ textAlign: "right", width: 58 }}>
            {user?.reg_number && <p style={{ fontSize: 9, color: "#9ca3af", margin: 0 }}>Reg: {user.reg_number}</p>}
          </div>
        </div>

        <div style={{ height: 2, background: "#111", margin: "0 0 12px" }} />

        {/* Patient info grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px", fontSize: 12, paddingBottom: 12, borderBottom: "1px solid #e5e7eb" }}>
          <div><strong>Name:</strong> {row?.patient || c.patient_name}</div>
          <div><strong>Date:</strong> {fmtDate(c.consultation_date || c.created_at)}</div>
          <div><strong>Age / Gender:</strong> {row?.age || "—"}{row?.gender ? ` / ${row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender}` : ""}</div>
          <div><strong>Ref No:</strong> {rxNo(c)}</div>
          {user?.doctor_name && <div><strong>Doctor:</strong> Dr. {user.doctor_name}</div>}
          {user?.specialization && <div><strong>Dept:</strong> {user.specialization}</div>}
        </div>
      </div>

      {/* ── BODY ── */}
      <ConsultBody c={c} px={44} medTableStyle={true} />

      {/* ── FOOTER ── */}
      <div style={{ padding: "20px 44px 22px", borderTop: "2px solid #e5e7eb", marginTop: 16, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          {nv && <p style={{ fontSize: 12, color: "#374151", margin: "0 0 5px" }}><strong>Next Visit:</strong> {nv}</p>}
          <p style={{ fontSize: 11, color: "#9ca3af", margin: 0, fontStyle: "italic" }}>
            {footer || "Computer-generated prescription. Powered by DocPanel."}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
          {/* Seal area */}
          <div style={{ width: 68, height: 68, border: "2px dashed #e5e7eb", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 8, color: "#d1d5db", textAlign: "center", lineHeight: 1.3 }}>STAMP/<br/>SEAL</span>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ width: 130, borderTop: "1px solid #111", paddingTop: 5, marginTop: 42 }}>
              <p style={{ fontSize: 12, fontWeight: 700, margin: "0 0 2px" }}>{user?.doctor_name ? `Dr. ${user.doctor_name}` : "Signature"}</p>
              {user?.qualification && <p style={{ fontSize: 9, color: "#6b7280", margin: 0 }}>{user.qualification}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T4 — Executive Dark  (charcoal header, gradient logo, RX card, dark footer)
// ══════════════════════════════════════════════════════════════════════════════
function T4Executive({ clinic, user, c, row, header, footer }) {
  const nv = nextVisit(c);
  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#fff", maxWidth: 700, margin: "0 auto", overflow: "hidden" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "#0f172a", padding: "26px 44px 20px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -20, top: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(56,189,248,0.10)" }} />
        <div style={{ position: "absolute", right: 50, bottom: -35, width: 75, height: 75, borderRadius: "50%", background: "rgba(56,189,248,0.07)" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative" }}>
          <div>
            {header
              ? <div style={{ whiteSpace: "pre-line", color: "#e2e8f0", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
              : <>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                    <ClinicIcon clinic={clinic} size={64} style={{ borderRadius: 8, background: "linear-gradient(135deg,#3b82f6,#06b6d4)" }} />
                    <div>
                      <h1 style={{ fontSize: 16, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>{clinic.clinic_name || "Clinic Name"}</h1>
                      {clinic.tagline && <p style={{ fontSize: 11, color: "#64748b", margin: "2px 0 0" }}>{clinic.tagline}</p>}
                    </div>
                  </div>
                  <p style={{ fontSize: 11, color: "#475569", margin: 0 }}>
                    {[clinic.address, clinic.city].filter(Boolean).join("  ·  ")}
                    {clinic.phone ? `  ·  ${clinic.phone}` : ""}
                  </p>
                </>
            }
          </div>
          <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 16px", textAlign: "center" }}>
            <p style={{ fontSize: 10, color: "#64748b", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 2 }}>Prescription</p>
            <p style={{ fontSize: 16, fontWeight: 800, color: "#38bdf8", margin: "0 0 3px" }}>{rxNo(c)}</p>
            <p style={{ fontSize: 11, color: "#64748b", margin: 0 }}>{fmtDate(c.consultation_date || c.created_at)}</p>
          </div>
        </div>
      </div>

      {/* Patient strip */}
      <div style={{ background: "#1e293b", padding: "10px 44px", display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 28 }}>
          <div>
            <p style={{ fontSize: 9, color: "#475569", margin: "0 0 1px", textTransform: "uppercase", letterSpacing: 1.5 }}>Patient</p>
            <p style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", margin: 0 }}>{row?.patient || c.patient_name}</p>
            {row?.age && <p style={{ fontSize: 11, color: "#94a3b8", margin: "2px 0 0" }}>Age: {row.age}{row?.gender ? ` · ${row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender}` : ""}</p>}
          </div>
        </div>
        {user?.doctor_name && (
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 9, color: "#475569", margin: "0 0 1px", textTransform: "uppercase", letterSpacing: 1.5 }}>Physician</p>
            <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>Dr. {user.doctor_name}</p>
            {user?.specialization && <p style={{ fontSize: 11, color: "#64748b", margin: "2px 0 0" }}>{user.specialization}</p>}
          </div>
        )}
      </div>

      {/* ── BODY ── */}
      <ConsultBody c={c} px={44} medTableStyle={false} />

      {/* ── FOOTER ── */}
      <div style={{ background: "#0f172a", marginTop: 20, padding: "14px 44px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          {nv && <p style={{ fontSize: 12, color: "#e2e8f0", margin: "0 0 3px" }}>Next Visit: <strong style={{ color: "#38bdf8" }}>{nv}</strong></p>}
          <p style={{ fontSize: 11, color: "#475569", margin: 0, fontStyle: "italic" }}>{footer || "System-generated prescription."}</p>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 120, borderTop: "1px solid #334155", paddingTop: 4, marginTop: 36 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0", margin: "0 0 1px" }}>{user?.doctor_name ? `Dr. ${user.doctor_name}` : "Signature"}</p>
            {user?.specialization && <p style={{ fontSize: 10, color: "#64748b", margin: 0 }}>{user.specialization}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T5 — Healthcare Teal  (teal header, patient+physician strip, teal footer)
// ══════════════════════════════════════════════════════════════════════════════
function T5Teal({ clinic, user, c, row, header, footer }) {
  const nv = nextVisit(c);
  return (
    <div style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif", background: "#fff", maxWidth: 700, margin: "0 auto", border: "1px solid #e5e7eb" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "#0d9488", padding: "24px 44px 18px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 14 }}>
          <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: "50%", background: "rgba(255,255,255,0.2)", border: "2px solid rgba(255,255,255,0.4)" }} />
          <div>
            {header
              ? <div style={{ whiteSpace: "pre-line", color: "#fff", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
              : <>
                  <h1 style={{ fontSize: 18, fontWeight: 800, color: "#fff", margin: "0 0 3px" }}>{clinic.clinic_name || "Clinic Name"}</h1>
                  {clinic.tagline && <p style={{ fontSize: 11, color: "#99f6e4", margin: "0 0 5px" }}>{clinic.tagline}</p>}
                  <p style={{ fontSize: 11, color: "#ccfbf1", margin: 0 }}>
                    {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                    {clinic.phone ? `  ·  ${clinic.phone}` : ""}
                  </p>
                </>
            }
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ fontSize: 11, color: "#99f6e4", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 2 }}>Prescription</p>
          <p style={{ fontSize: 20, fontWeight: 800, color: "#fff", margin: "0 0 3px" }}>{rxNo(c)}</p>
          <p style={{ fontSize: 11, color: "#ccfbf1", margin: 0 }}>{fmtDate(c.consultation_date || c.created_at)}</p>
        </div>
      </div>

      {/* Patient + Physician strip */}
      <div style={{ background: "#0f766e", padding: "10px 44px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <p style={{ fontSize: 9, color: "#99f6e4", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: 1.5 }}>Patient</p>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#fff", margin: 0 }}>{row?.patient || c.patient_name}</p>
          {(row?.age || row?.gender) && (
            <p style={{ fontSize: 11, color: "#ccfbf1", margin: "2px 0 0" }}>
              {row?.age ? `Age: ${row.age}` : ""}
              {row?.age && row?.gender ? "  ·  " : ""}
              {row?.gender ? (row.gender === "M" ? "Male" : row.gender === "F" ? "Female" : row.gender) : ""}
            </p>
          )}
        </div>
        {user?.doctor_name && (
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 9, color: "#99f6e4", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: 1.5 }}>Treating Physician</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#fff", margin: 0 }}>Dr. {user.doctor_name}</p>
            {user?.specialization && <p style={{ fontSize: 11, color: "#ccfbf1", margin: "2px 0 0" }}>{user.specialization}</p>}
          </div>
        )}
      </div>

      {/* ── BODY ── */}
      <ConsultBody c={c} px={44} medTableStyle={false} />

      {/* ── FOOTER ── */}
      <div style={{ background: "#f0fdfa", borderTop: "1px solid #ccfbf1", padding: "14px 44px", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
        <div>
          {nv && <p style={{ fontSize: 12, color: "#0f766e", fontWeight: 600, margin: "0 0 3px" }}>Next Visit: {nv}</p>}
          <p style={{ fontSize: 11, color: "#0d9488", margin: 0 }}>{footer || "Your health is our priority."}</p>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 120, borderTop: "1px solid #0d9488", paddingTop: 4, marginTop: 36 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "#0f766e", margin: "0 0 1px" }}>{user?.doctor_name ? `Dr. ${user.doctor_name}` : "Signature"}</p>
            {user?.specialization && <p style={{ fontSize: 10, color: "#0d9488", margin: 0 }}>{user.specialization}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Template map ───────────────────────────────────────────────────────────────
const TEMPLATES = { 1: T1Classic, 2: T2Modern, 3: T3Formal, 4: T4Executive, 5: T5Teal };
const NAMES     = { 1: "Classic Prescription", 2: "Modern Blue", 3: "Hospital Formal", 4: "Executive Dark", 5: "Healthcare Teal" };

// ── Main Modal ─────────────────────────────────────────────────────────────────
export default function PrintConsultationModal({ consultation, row, clinic, user, templateSettings, onClose }) {
  const printRef   = useRef(null);
  const templateId = templateSettings?.consult_template || 1;
  const header     = templateSettings?.consult_header   || "";
  const footer     = templateSettings?.consult_footer   || "";
  const Template   = TEMPLATES[templateId] || T1Classic;

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank", "width=820,height=700");
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Prescription ${rxNo(consultation)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #fff; }
    @media print { @page { margin: 10mm; size: A4 portrait; } body { margin: 0; } }
  </style>
</head>
<body>${content}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 400);
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full flex flex-col overflow-hidden" style={{ maxWidth: 780, maxHeight: "92vh" }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50 shrink-0">
          <div>
            <p className="text-sm font-semibold text-slate-800">Prescription Preview</p>
            <p className="text-xs text-slate-400 mt-0.5">{rxNo(consultation)} · {row?.patient || consultation.patient_name} · <span className="text-blue-500">{NAMES[templateId]}</span></p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm shadow-blue-200">
              <Printer size={14}/> Print / Save PDF
            </button>
            <button onClick={onClose}
              className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
              <X size={15}/>
            </button>
          </div>
        </div>
        {/* Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-200 p-6">
          <div ref={printRef} className="shadow-xl">
            <Template clinic={clinic || {}} user={user} c={consultation} row={row} header={header} footer={footer} />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
