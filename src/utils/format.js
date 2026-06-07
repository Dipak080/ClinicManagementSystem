export function fmtDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const GENDER_LABEL = { M: "Male", F: "Female", Other: "Other" };
export const GENDER_COLOR  = {
  M:     "bg-blue-50 text-blue-600 border border-blue-100",
  F:     "bg-pink-50 text-pink-600 border border-pink-100",
  Other: "bg-slate-100 text-slate-500 border border-slate-200",
};

export const genderLabel = (g) => GENDER_LABEL[g] ?? (g || "—");
export const genderColor  = (g) => GENDER_COLOR[g]  ?? GENDER_COLOR.Other;
