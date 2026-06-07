import { useRef } from "react";
import ReactDOM from "react-dom";
import { X, Printer } from "lucide-react";
import { fmtDate } from "../../utils/format";

const fmt   = (n) => parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const invNo = (bill) => bill?.invoice_no || `INV-${String(bill?.id || 0).padStart(5, "0")}`;

// Status Badge Colors
const sc = (s) => {
  switch (s) {
    case "Paid":
      return { bg: "#ecfdf5", border: "#a7f3d0", color: "#065f46", text: "PAID" };
    case "Partial":
      return { bg: "#fffbeb", border: "#fde68a", color: "#92400e", text: "PARTIAL" };
    default:
      return { bg: "#fef2f2", border: "#fecaca", color: "#991b1b", text: "UNPAID" };
  }
};

// ── Tax-aware item total calculation ──────────────────────────────────────────
function calcItemPrint(item, gstOn, taxType = "exclusive") {
  const rowTotal = parseFloat(item.rate || 0) * parseFloat(item.qty || 1);
  const pct = gstOn ? parseFloat(item.gst_pct || 0) : 0;
  if (pct === 0) return { sub: rowTotal, gst: 0, total: rowTotal };
  if (taxType === "inclusive") {
    const gst = rowTotal * pct / (100 + pct);
    return { sub: rowTotal - gst, gst, total: rowTotal };
  }
  const gst = rowTotal * pct / 100;
  return { sub: rowTotal, gst, total: rowTotal + gst };
}

function calcAllTotals(items, gstOn, taxType = "exclusive") {
  return items.reduce((acc, it) => {
    const c = calcItemPrint(it, gstOn, taxType);
    return { sub: acc.sub + c.sub, gst: acc.gst + c.gst, total: acc.total + c.total };
  }, { sub: 0, gst: 0, total: 0 });
}

function getItemRows(bill) {
  if (bill.items && Array.isArray(bill.items) && bill.items.length > 0) {
    return bill.items;
  }
  return [{ name: bill.notes || "Consultation / Visit Charge", rate: bill.amount, qty: 1, gst_pct: 0 }];
}

// ── Premium Modern Borderless Table Rows ─────────────────────────────────────────
function ItemRows({ bill, altBg = "#f8fafc", gstOn, taxType }) {
  const items = getItemRows(bill);
  return (
    <>
      {items.map((item, i) => {
        const c = calcItemPrint(item, gstOn, taxType);
        return (
          <tr key={i} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 1 ? altBg : "transparent" }}>
            <td style={{ padding: "14px 16px", fontSize: 13, color: "#1e293b", fontWeight: 500 }}>
              {String(i + 1).padStart(2, "0")}
            </td>
            <td style={{ padding: "14px 16px", fontSize: 13, color: "#1e293b" }}>
              <div style={{ fontWeight: 600 }}>{item.name}</div>
              {item.description && <div style={{ fontSize: 11, color: "#64748b", marginTop: 4, fontWeight: 400 }}>{item.description}</div>}
            </td>
            <td style={{ textAlign: "center", padding: "14px 16px", fontSize: 13, color: "#475569" }}>{item.qty}</td>
            <td style={{ textAlign: "right",  padding: "14px 16px", fontSize: 13, color: "#475569" }}>₹{fmt(item.rate)}</td>
            {gstOn && (
              <td style={{ textAlign: "center", padding: "14px 10px", fontSize: 12.5, color: parseFloat(item.gst_pct || 0) > 0 ? "#4f46e5" : "#94a3b8", fontWeight: 500 }}>
                {parseFloat(item.gst_pct || 0) > 0 ? `${item.gst_pct}%` : "—"}
              </td>
            )}
            {gstOn && (
              <td style={{ textAlign: "right", padding: "14px 10px", fontSize: 12.5, color: c.gst > 0 ? "#4f46e5" : "#94a3b8", fontWeight: 500 }}>
                {c.gst > 0 ? `₹${fmt(c.gst)}` : "—"}
              </td>
            )}
            <td style={{ textAlign: "right",  padding: "14px 16px", fontSize: 13, color: "#0f172a", fontWeight: 700 }}>₹{fmt(c.total)}</td>
          </tr>
        );
      })}
    </>
  );
}

// ── Premium Modern Side Totals Card ──────────────────────────────────────────────
function SideTotals({ bill, totalColor = "#10b981", totalLabel = "Total Due", bgCard = "#f8fafc", borderCard = "1px solid #e2e8f0", gstOn, taxType }) {
  const items = getItemRows(bill);
  const T     = calcAllTotals(items, gstOn, taxType);
  const due   = Math.max(0, T.total - parseFloat(bill.paid || 0));

  return (
    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 24 }}>
      <div style={{ width: 280, background: bgCard, border: borderCard, borderRadius: 12, padding: "16px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: 12.5 }}>
          <span style={{ color: "#64748b" }}>Subtotal</span>
          <span style={{ color: "#1e293b", fontWeight: 500 }}>₹{fmt(T.sub)}</span>
        </div>
        {gstOn && T.gst > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: 12.5 }}>
            <span style={{ color: "#4f46e5", fontWeight: 500 }}>GST {taxType === "inclusive" ? "(included)" : "(added)"}</span>
            <span style={{ color: "#4f46e5", fontWeight: 600 }}>₹{fmt(T.gst)}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: 12.5 }}>
          <span style={{ color: "#059669", fontWeight: 500 }}>Amount Paid</span>
          <span style={{ color: "#059669", fontWeight: 600 }}>₹{fmt(bill.paid)}</span>
        </div>
        {due > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: 12.5 }}>
            <span style={{ color: "#dc2626", fontWeight: 500 }}>Balance Due</span>
            <span style={{ color: "#dc2626", fontWeight: 600 }}>₹{fmt(due)}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 0", fontSize: 15, fontWeight: 800, color: totalColor }}>
          <span>{totalLabel}</span>
          <span>₹{fmt(T.total)}</span>
        </div>
      </div>
    </div>
  );
}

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

// ══════════════════════════════════════════════════════════════════════════════
// T1 — Classic Medical (Redesigned with Premium Emerald & Sage Accent)
// ══════════════════════════════════════════════════════════════════════════════
function T1Classic({ clinic, bill, header, footer, gstOn, taxType }) {
  const badge = sc(bill.status);

  return (
    <div style={{ background: "#fff", padding: "10px 12px" }}>
      {/* Top Emerald Header Accent Bar */}
      <div style={{ height: 6, background: "#10b981", borderRadius: "3px 3px 0 0" }} />

      {/* Header Info */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "32px 16px 24px" }}>
        <div>
          {header ? (
            <div style={{ whiteSpace: "pre-line", fontSize: 13, color: "#1e293b", lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
          ) : (
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 900, color: "#065f46", margin: 0, letterSpacing: -0.5 }}>Invoice</h1>
              <p style={{ fontSize: 12.5, color: "#64748b", margin: "6px 0 0" }}>Premium Medical Consultation Services</p>
            </div>
          )}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-end" }}>
            <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 12, background: "#10b981" }} />
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", margin: 0 }}>{clinic.clinic_name || "Clinic Name"}</p>
              {clinic.tagline && <p style={{ fontSize: 11, color: "#10b981", fontStyle: "italic", margin: "2px 0 0" }}>{clinic.tagline}</p>}
            </div>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6, marginTop: 12 }}>
            {clinic.address && <div>{clinic.address}</div>}
            {[clinic.city, clinic.state, clinic.pin].filter(Boolean).join(", ")}
            {clinic.phone && <div>Ph: {clinic.phone}</div>}
            {gstOn && clinic.gst_number && <div style={{ color: "#047857", fontWeight: 600 }}>GSTIN: {clinic.gst_number}</div>}
          </div>
        </div>
      </div>

      <div style={{ height: 1, background: "#f1f5f9", margin: "0 16px" }} />

      {/* Bill To & Invoice Info */}
      <div style={{ padding: "24px 16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#10b981", textTransform: "uppercase", letterSpacing: 1.5, margin: "0 0 8px" }}>Invoice To</p>
          <p style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>{bill.patient_name}</p>
          {bill.consultation_id && <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>Consult Ref: #{String(bill.consultation_seq ?? bill.consultation_id).padStart(5, "0")}</p>}
        </div>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#10b981", textTransform: "uppercase", letterSpacing: 1.5, margin: "0 0 8px" }}>Invoice Details</p>
          <div style={{ fontSize: 12.5, lineHeight: 1.8, color: "#334155" }}>
            <div><span style={{ color: "#64748b" }}>Invoice No:</span> <strong style={{ color: "#0f172a" }}>{invNo(bill)}</strong></div>
            <div><span style={{ color: "#64748b" }}>Date Issued:</span> <strong style={{ color: "#0f172a" }}>{fmtDate(bill.created_at)}</strong></div>
          </div>
          <div style={{ display: "inline-block", padding: "4px 12px", borderRadius: 8, background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, fontSize: 11, fontWeight: 700, marginTop: 8 }}>
            {badge.text}
          </div>
        </div>
      </div>

      {/* Table Area */}
      <div style={{ padding: "8px 16px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>Billing Particulars</span>
          {gstOn && (
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "#4f46e5", background: "#f5f3ff", border: "1px solid #ddd6fe", padding: "3px 8px", borderRadius: 6 }}>
              Tax {taxType === "inclusive" ? "Inclusive" : "Exclusive"}
            </span>
          )}
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 44 }}>No</th>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700 }}>Description</th>
              <th style={{ textAlign: "center", padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>Qty</th>
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 110 }}>Rate</th>
              {gstOn && <th style={{ textAlign: "center", padding: "10px 10px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>GST%</th>}
              {gstOn && <th style={{ textAlign: "right",  padding: "10px 10px", fontSize: 11, color: "#475569", fontWeight: 700, width: 90 }}>GST (₹)</th>}
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 110 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <ItemRows bill={bill} altBg="#f8fafc" gstOn={gstOn} taxType={taxType} />
          </tbody>
        </table>
        
        <SideTotals bill={bill} totalColor="#10b981" totalLabel="Total Due" bgCard="#f8fafc" borderCard="1px solid #e2e8f0" gstOn={gstOn} taxType={taxType} />
      </div>

      {/* Footer */}
      <div style={{ padding: "40px 16px 20px", marginTop: 24, borderTop: "1px solid #f1f5f9" }}>
        <p style={{ fontSize: 12.5, color: "#64748b", margin: 0, textAlign: "center", fontStyle: "italic", lineHeight: 1.5 }}>
          {footer || "Thank you for trusting us with your health. Get well soon!"}
        </p>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T2 — Premium Blue (Modern Royal Indigo Redesign)
// ══════════════════════════════════════════════════════════════════════════════
function T2PremiumBlue({ clinic, bill, header, footer, gstOn, taxType }) {
  const badge = sc(bill.status);

  return (
    <div style={{ background: "#fff", padding: "10px 12px", display: "flex", minHeight: "280mm" }}>
      {/* Premium Left Color Stripe */}
      <div style={{ width: 8, background: "linear-gradient(180deg, #4f46e5, #312e81)", borderRadius: "4px 0 0 4px" }} />

      <div style={{ flex: 1, paddingLeft: 24 }}>
        {/* Header Info */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "32px 16px 24px" }}>
          <div>
            <h1 style={{ fontSize: 36, fontWeight: 900, color: "#1e1b4b", margin: "0 0 8px", letterSpacing: -1 }}>INVOICE</h1>
            <div style={{ display: "inline-block", padding: "4px 12px", borderRadius: 8, background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, fontSize: 11, fontWeight: 700 }}>
              {badge.text}
            </div>
            <div style={{ fontSize: 12.5, color: "#64748b", lineHeight: 1.8, marginTop: 16 }}>
              <div><span style={{ color: "#94a3b8" }}>Invoice No:</span> <strong style={{ color: "#1e293b" }}>{invNo(bill)}</strong></div>
              <div><span style={{ color: "#94a3b8" }}>Date Issued:</span> <strong style={{ color: "#1e293b" }}>{fmtDate(bill.created_at)}</strong></div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-end", marginBottom: 12 }}>
              <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 12, background: "linear-gradient(135deg, #4f46e5, #3730a3)" }} />
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>{clinic.clinic_name || "Clinic Name"}</p>
                {clinic.tagline && <p style={{ fontSize: 11, color: "#4f46e5", fontStyle: "italic", margin: "2px 0 0" }}>{clinic.tagline}</p>}
              </div>
            </div>
            {header ? (
              <div style={{ whiteSpace: "pre-line", fontSize: 11.5, color: "#64748b", lineHeight: 1.6, textAlign: "right" }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
            ) : (
              <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.7, textAlign: "right" }}>
                {clinic.address && <div>{clinic.address}</div>}
                {[clinic.city, clinic.state, clinic.pin].filter(Boolean).join(", ")}
                {clinic.phone && <div>Ph: {clinic.phone}</div>}
                {clinic.email && <div>{clinic.email}</div>}
              </div>
            )}
            {gstOn && clinic.gst_number && (
              <p style={{ fontSize: 11, color: "#4f46e5", margin: "6px 0 0", fontWeight: 600, textAlign: "right" }}>GSTIN: {clinic.gst_number}</p>
            )}
          </div>
        </div>

        <div style={{ height: 1, background: "#f1f5f9", margin: "0 16px" }} />

        {/* Bill To */}
        <div style={{ padding: "20px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: 1.5, margin: "0 0 6px" }}>Bill To</p>
            <p style={{ fontSize: 16, fontWeight: 800, color: "#1e1b4b", margin: "0 0 3px" }}>{bill.patient_name}</p>
            {bill.consultation_id && <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>Consultation Ref: #{String(bill.consultation_seq ?? bill.consultation_id).padStart(5, "0")}</p>}
          </div>
          {gstOn && (
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "#4f46e5", background: "#f5f3ff", border: "1px solid #ddd6fe", padding: "4px 10px", borderRadius: 6 }}>
              Tax {taxType === "inclusive" ? "Inclusive" : "Exclusive"}
            </span>
          )}
        </div>

        {/* Table */}
        <div style={{ padding: "0 16px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 44 }}>No</th>
                <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700 }}>Description</th>
                <th style={{ textAlign: "center", padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>Qty</th>
                <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 100 }}>Rate</th>
                {gstOn && <th style={{ textAlign: "center", padding: "10px 8px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>GST%</th>}
                {gstOn && <th style={{ textAlign: "right",  padding: "10px 8px", fontSize: 11, color: "#475569", fontWeight: 700, width: 90 }}>GST</th>}
                <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 100 }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <ItemRows bill={bill} altBg="#f8faff" gstOn={gstOn} taxType={taxType} />
            </tbody>
          </table>

          <SideTotals bill={bill} totalColor="#4f46e5" totalLabel="Grand Total" bgCard="#f8faff" borderCard="1px solid #e0e7ff" gstOn={gstOn} taxType={taxType} />
        </div>

        {/* Footer */}
        <div style={{ padding: "40px 16px 20px", marginTop: "auto", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ fontSize: 11.5, color: "#64748b", margin: 0, fontStyle: "italic" }}>
            {footer || "Thank you for choosing our clinic. Wishing you good health!"}
          </p>
          {clinic.phone && <p style={{ fontSize: 11.5, color: "#475569", margin: 0 }}>Support: {clinic.phone}</p>}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T3 — Clean Minimal (Premium Minimal Pitch Charcoal Redesign)
// ══════════════════════════════════════════════════════════════════════════════
function T3Minimal({ clinic, bill, header, footer, gstOn, taxType }) {
  const badge = sc(bill.status);

  return (
    <div style={{ background: "#fff", padding: "12px 16px" }}>
      {/* B&W Top Bar */}
      <div style={{ padding: "32px 16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #0f172a" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 8, background: "#0f172a" }} />
          <div>
            <p style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0 }}>{clinic.clinic_name || "Clinic Name"}</p>
            {clinic.tagline && <p style={{ fontSize: 12, color: "#64748b", margin: "2px 0 0" }}>{clinic.tagline}</p>}
          </div>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: 4, textTransform: "uppercase" }}>INVOICE</h1>
      </div>

      {/* Details Box */}
      <div style={{ padding: "0 16px", display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
        <div style={{ border: "2px solid #0f172a", padding: "12px 20px", minWidth: 260, borderRadius: 8 }}>
          <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 4px" }}>Invoice Number: <strong style={{ color: "#0f172a" }}>{invNo(bill)}</strong></p>
          <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 6px" }}>Date Issued: <strong style={{ color: "#0f172a" }}>{fmtDate(bill.created_at)}</strong></p>
          <div style={{ display: "inline-block", padding: "2px 10px", borderRadius: 4, background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, fontSize: 10.5, fontWeight: 800 }}>
            {badge.text}
          </div>
        </div>
      </div>

      {/* From / To Info Block */}
      <div style={{ padding: "24px 16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, borderBottom: "1px solid #e2e8f0", marginTop: 12 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#0f172a", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1.5 }}>Sender:</p>
          {header ? (
            <div style={{ whiteSpace: "pre-line", fontSize: 12.5, color: "#334155", lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
          ) : (
            <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.8 }}>
              <div style={{ fontWeight: 700 }}>{clinic.clinic_name || "Clinic Name"}</div>
              {clinic.address && <div>{clinic.address}</div>}
              {[clinic.city, clinic.state, clinic.pin].filter(Boolean).join(", ")}
              {clinic.phone && <div>Phone: {clinic.phone}</div>}
              {clinic.email && <div>Email: {clinic.email}</div>}
              {gstOn && clinic.gst_number && <div style={{ fontWeight: 700 }}>GSTIN: {clinic.gst_number}</div>}
            </div>
          )}
        </div>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#0f172a", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1.5 }}>Recipient:</p>
          <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.8 }}>
            <div style={{ fontWeight: 700 }}>{bill.patient_name}</div>
            {bill.consultation_id && <div>Consultation ID: #{String(bill.consultation_seq ?? bill.consultation_id).padStart(5, "0")}</div>}
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={{ padding: "24px 16px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", margin: 0 }}>Description of Services:</p>
          {gstOn && (
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "#0f172a", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "3px 8px", borderRadius: 6 }}>
              Tax {taxType === "inclusive" ? "Inclusive" : "Exclusive"}
            </span>
          )}
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderTop: "2px solid #0f172a", borderBottom: "2px solid #0f172a" }}>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 44 }}>Sl.No</th>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#0f172a", fontWeight: 700 }}>Service Details</th>
              <th style={{ textAlign: "center", padding: "10px 16px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 60 }}>Qty</th>
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 100 }}>Unit Price</th>
              {gstOn && <th style={{ textAlign: "center", padding: "10px 8px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 60 }}>GST%</th>}
              {gstOn && <th style={{ textAlign: "right",  padding: "10px 8px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 90 }}>GST</th>}
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#0f172a", fontWeight: 700, width: 110 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <ItemRows bill={bill} altBg="#f8fafc" gstOn={gstOn} taxType={taxType} />
          </tbody>
        </table>

        <SideTotals bill={bill} borderTop="2px solid #0f172a" totalColor="#0f172a" totalLabel="GRAND TOTAL" bgCard="transparent" borderCard="none" gstOn={gstOn} taxType={taxType} />
      </div>

      {/* Footer */}
      <div style={{ padding: "40px 16px 20px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
        <p style={{ fontSize: 12, color: "#475569", margin: 0 }}>
          {footer || "Thank you for using our consultation services."}
        </p>
        {clinic.phone && <p style={{ fontSize: 11.5, color: "#64748b", margin: 0 }}>Ph: {clinic.phone}</p>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T4 — Executive Dark (Premium Luxury Crimson & Slate Redesign)
// ══════════════════════════════════════════════════════════════════════════════
function T4Executive({ clinic, bill, header, footer, gstOn, taxType }) {
  const badge = sc(bill.status);

  return (
    <div style={{ background: "#fff", padding: "10px 12px", overflow: "hidden" }}>
      {/* Luxury Charcoal Header Block */}
      <div style={{ background: "linear-gradient(135deg, #1e293b, #0f172a)", padding: "36px 44px 28px", position: "relative", overflow: "hidden", borderRadius: "6px 6px 0 0" }}>
        <div style={{ position: "absolute", right: -24, top: -24, width: 120, height: 120, borderRadius: "50%", background: "rgba(244,63,94,0.12)" }} />
        <div style={{ position: "absolute", right: 48, bottom: -36, width: 90, height: 90, borderRadius: "50%", background: "rgba(244,63,94,0.06)" }} />

        <p style={{ fontSize: 10.5, fontWeight: 700, color: "#f43f5e", margin: "0 0 12px", textTransform: "uppercase", letterSpacing: 3, position: "relative" }}>Executive Medical Bill</p>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative" }}>
          <div>
            {header ? (
              <div style={{ whiteSpace: "pre-line", color: "#e2e8f0", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
            ) : (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: 12, background: "linear-gradient(135deg,#f43f5e,#be123c)" }} />
                  <div>
                    <p style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", margin: 0 }}>{clinic.clinic_name || "Clinic Name"}</p>
                    {clinic.tagline && <p style={{ fontSize: 11, color: "#94a3b8", margin: "2px 0 0" }}>{clinic.tagline}</p>}
                  </div>
                </div>
                <p style={{ fontSize: 11.5, color: "#94a3b8", margin: 0, lineHeight: 1.7 }}>
                  {[clinic.address, clinic.city].filter(Boolean).join("  ·  ")}
                  {clinic.phone ? `\nPh: ${clinic.phone}` : ""}
                </p>
                {gstOn && clinic.gst_number && (
                  <p style={{ fontSize: 11, color: "#f43f5e", margin: "4px 0 0", fontWeight: 600 }}>GSTIN: {clinic.gst_number}</p>
                )}
              </>
            )}
          </div>
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "14px 20px", textAlign: "center" }}>
            <p style={{ fontSize: 9.5, color: "#94a3b8", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 2 }}>Invoice No</p>
            <p style={{ fontSize: 20, fontWeight: 950, color: "#f43f5e", margin: "0 0 4px", letterSpacing: -0.5 }}>#{invNo(bill)}</p>
            <p style={{ fontSize: 11, color: "#64748b", margin: "0 0 8px" }}>{fmtDate(bill.created_at)}</p>
            <div style={{ background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, padding: "3px 12px", borderRadius: 6, fontSize: 10.5, fontWeight: 800, display: "inline-block" }}>
              {badge.text}
            </div>
          </div>
        </div>
      </div>

      {/* Patient Information Strip */}
      <div style={{ background: "#f8fafc", padding: "14px 44px", display: "grid", gridTemplateColumns: gstOn ? "1fr 1fr 1fr" : "1fr 1fr", borderBottom: "1px solid #e2e8f0" }}>
        <div>
          <p style={{ fontSize: 9.5, color: "#64748b", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Patient Name</p>
          <p style={{ fontSize: 14.5, fontWeight: 800, color: "#0f172a", margin: 0 }}>{bill.patient_name}</p>
        </div>
        {bill.consultation_id && (
          <div>
            <p style={{ fontSize: 9.5, color: "#64748b", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Consultation ID</p>
            <p style={{ fontSize: 13.5, fontWeight: 600, color: "#334155", margin: 0 }}>#{String(bill.consultation_seq ?? bill.consultation_id).padStart(5, "0")}</p>
          </div>
        )}
        {gstOn && (
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 9.5, color: "#64748b", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Tax Details</p>
            <p style={{ fontSize: 13.5, fontWeight: 700, color: "#f43f5e", margin: 0 }}>{taxType === "inclusive" ? "Inclusive" : "Exclusive"}</p>
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ padding: "24px 44px 0" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 44 }}>Sl.No</th>
              <th style={{ textAlign: "left",   padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700 }}>Billing Description</th>
              <th style={{ textAlign: "center", padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>Qty</th>
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 110 }}>Rate</th>
              {gstOn && <th style={{ textAlign: "center", padding: "10px 10px", fontSize: 11, color: "#475569", fontWeight: 700, width: 60 }}>GST%</th>}
              {gstOn && <th style={{ textAlign: "right",  padding: "10px 10px", fontSize: 11, color: "#475569", fontWeight: 700, width: 90 }}>GST</th>}
              <th style={{ textAlign: "right",  padding: "10px 16px", fontSize: 11, color: "#475569", fontWeight: 700, width: 110 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <ItemRows bill={bill} altBg="#fff5f5" gstOn={gstOn} taxType={taxType} />
          </tbody>
        </table>

        <SideTotals bill={bill} totalColor="#be123c" totalLabel="TOTAL OUTSTANDING" bgCard="#f8fafc" borderCard="1px solid #fecaca" gstOn={gstOn} taxType={taxType} />
      </div>

      {/* Footer */}
      <div style={{ background: "#f8fafc", padding: "18px 44px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", marginTop: 24 }}>
        <p style={{ fontSize: 12, color: "#64748b", margin: 0, fontStyle: "italic" }}>
          {footer || "This is a system-generated invoice. No signature required."}
        </p>
        {clinic.email && <p style={{ fontSize: 11.5, color: "#334155", margin: 0 }}>{clinic.email}</p>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// T5 — Healthcare Teal (Clinical Teal & Gold Redesign)
// ══════════════════════════════════════════════════════════════════════════════
function T5Healthcare({ clinic, bill, header, footer, gstOn, taxType }) {
  const badge = sc(bill.status);

  return (
    <div style={{ background: "#fff", padding: "10px 12px", border: "1px solid #e2e8f0" }}>
      {/* Modern Medical Teal Header */}
      <div style={{ background: "#0d9488", padding: "32px 44px 24px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderRadius: "4px 4px 0 0" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          <ClinicIcon clinic={clinic} size={72} style={{ borderRadius: "50%", background: "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.4)" }} />
          <div>
            {header ? (
              <div style={{ whiteSpace: "pre-line", color: "#fff", fontSize: 13, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: header.replace(/\n/g, "<br/>") }} />
            ) : (
              <>
                <h1 style={{ fontSize: 20, fontWeight: 800, color: "#fff", margin: "0 0 3px" }}>{clinic.clinic_name || "Clinic Name"}</h1>
                {clinic.tagline && <p style={{ fontSize: 11, color: "#99f6e4", margin: "0 0 6px" }}>{clinic.tagline}</p>}
                <p style={{ fontSize: 11.5, color: "#ccfbf1", margin: 0, lineHeight: 1.7 }}>
                  {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                  {clinic.phone ? `  ·  Ph: ${clinic.phone}` : ""}
                </p>
                {gstOn && clinic.gst_number && (
                  <p style={{ fontSize: 11, color: "#ccfbf1", margin: "4px 0 0", fontWeight: 600 }}>GSTIN: {clinic.gst_number}</p>
                )}
              </>
            )}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ fontSize: 10, color: "#99f6e4", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 2 }}>Medical Statement</p>
          <p style={{ fontSize: 22, fontWeight: 900, color: "#fff", margin: "0 0 4px", letterSpacing: -0.5 }}>#{invNo(bill)}</p>
          <p style={{ fontSize: 11, color: "#ccfbf1", margin: "0 0 8px" }}>{fmtDate(bill.created_at)}</p>
          <div style={{ background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, padding: "3px 14px", borderRadius: 20, fontSize: 11, fontWeight: 700, display: "inline-block" }}>
            {badge.text}
          </div>
        </div>
      </div>

      {/* Patient & Practitioner Details */}
      <div style={{ background: "#0f766e", padding: "14px 44px", display: "grid", gridTemplateColumns: gstOn ? "1fr 1fr 1fr" : "1fr 1fr", borderBottom: "1px solid #115e59" }}>
        <div>
          <p style={{ fontSize: 9.5, color: "#99f6e4", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Patient</p>
          <p style={{ fontSize: 15, fontWeight: 800, color: "#fff", margin: 0 }}>{bill.patient_name}</p>
          {bill.consultation_id && <p style={{ fontSize: 11.5, color: "#ccfbf1", margin: "3px 0 0" }}>Consult Ref: #{String(bill.consultation_seq ?? bill.consultation_id).padStart(5, "0")}</p>}
        </div>
        <div>
          <p style={{ fontSize: 9.5, color: "#99f6e4", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Treating Clinic</p>
          <p style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", margin: 0 }}>{clinic.clinic_name || "Clinic"}</p>
          {clinic.email && <p style={{ fontSize: 11.5, color: "#ccfbf1", margin: "3px 0 0" }}>{clinic.email}</p>}
        </div>
        {gstOn && (
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 9.5, color: "#99f6e4", margin: "0 0 3px", textTransform: "uppercase", letterSpacing: 1.5 }}>Taxation Mode</p>
            <p style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", margin: 0 }}>{taxType === "inclusive" ? "Inclusive" : "Exclusive"}</p>
          </div>
        )}
      </div>

      {/* Table Area */}
      <div style={{ padding: "24px 44px 0" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2.5px solid #0d9488" }}>
              <th style={{ textAlign: "left",   padding: "8px 16px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 44 }}>Sl.No</th>
              <th style={{ textAlign: "left",   padding: "8px 16px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700 }}>Item Name / Details</th>
              <th style={{ textAlign: "center", padding: "8px 16px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 60 }}>Qty</th>
              <th style={{ textAlign: "right",  padding: "8px 16px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 110 }}>Rate</th>
              {gstOn && <th style={{ textAlign: "center", padding: "8px 8px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 60 }}>GST%</th>}
              {gstOn && <th style={{ textAlign: "right",  padding: "8px 8px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 90 }}>GST</th>}
              <th style={{ textAlign: "right",  padding: "8px 16px 10px", fontSize: 11, color: "#0d9488", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, width: 110 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <ItemRows bill={bill} altBg="#f0fdfa" gstOn={gstOn} taxType={taxType} />
          </tbody>
        </table>

        <SideTotals bill={bill}
          totalColor="#0f766e"
          totalLabel="Outstanding Balance"
          bgCard="#f0fdfa"
          borderCard="1px solid #99f6e4"
          gstOn={gstOn}
          taxType={taxType}
        />
      </div>

      {/* Footer */}
      <div style={{ background: "#f0fdfa", borderTop: "1px solid #ccfbf1", padding: "16px 44px", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24, borderRadius: "0 0 4px 4px" }}>
        <p style={{ fontSize: 12, color: "#0f766e", margin: 0, fontStyle: "italic" }}>
          {footer || "Your health is our priority. Thank you for visiting us!"}
        </p>
        <p style={{ fontSize: 11, color: "#0f766e", fontWeight: 700, margin: 0 }}>#{invNo(bill)}</p>
      </div>
    </div>
  );
}

// ── Template map ───────────────────────────────────────────────────────────────
const TEMPLATES = { 1: T1Classic, 2: T2PremiumBlue, 3: T3Minimal, 4: T4Executive, 5: T5Healthcare };

// ── Main Modal ─────────────────────────────────────────────────────────────────
export default function PrintBillModal({ bill, clinic, templateSettings, gstOn = false, taxType = "exclusive", onClose }) {
  const printRef   = useRef(null);
  const templateId = templateSettings?.bill_template || 1;
  const header     = templateSettings?.bill_header   || "";
  const footer     = templateSettings?.bill_footer   || "";
  const Template   = TEMPLATES[templateId] || T1Classic;

  const TEMPLATE_NAMES = { 1: "Classic Medical", 2: "Premium Blue", 3: "Clean Minimal", 4: "Executive Dark", 5: "Healthcare Teal" };

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank", "width=820,height=700");
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Invoice #${invNo(bill)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #fff; font-family: 'Inter', sans-serif; }
    table { border-collapse: collapse; }
    td, th { border-top: none !important; border-bottom: none !important; }
    @media print { 
      @page { margin: 10mm; size: A4 portrait; } 
      body { margin: 0; } 
    }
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
      {/* Google Fonts import for browser preview */}
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      
      <div className="bg-white rounded-2xl shadow-2xl w-full flex flex-col overflow-hidden" style={{ maxWidth: 840, maxHeight: "92vh", fontFamily: "'Inter', sans-serif" }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
          <div>
            <p className="text-sm font-semibold text-slate-800">Print Preview</p>
            <p className="text-xs text-slate-400 mt-0.5">
              #{invNo(bill)} · {bill.patient_name} · <span className="text-blue-500 font-semibold">{TEMPLATE_NAMES[templateId]}</span>
              {gstOn && <span className="ml-2 text-blue-600 font-semibold">· GST {taxType === "inclusive" ? "Inclusive" : "Exclusive"}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={handlePrint}
              className="h-10 px-5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shadow-lg shadow-blue-600/10">
              <Printer size={14}/> Print / Save PDF
            </button>
            <button onClick={onClose}
              className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
              <X size={15}/>
            </button>
          </div>
        </div>
        {/* Preview Container acting as real A4 Sheet of paper */}
        <div className="flex-1 overflow-y-auto bg-slate-200 p-8 flex justify-center items-start">
          <div className="shadow-2xl bg-white w-full max-w-[760px] rounded-xl overflow-hidden" style={{ minHeight: "297mm", padding: "16px 20px" }}>
            <div ref={printRef} style={{ width: "100%", height: "100%", fontFamily: "'Inter', sans-serif" }}>
              <Template clinic={clinic} bill={bill} header={header} footer={footer} gstOn={gstOn} taxType={taxType} />
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
