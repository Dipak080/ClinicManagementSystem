import { FlaskConical } from "lucide-react";

export default function DevFillButton({ onFill, label = "Fill Test Data" }) {
  if (!import.meta.env.DEV) return null;
  return (
    <button
      type="button"
      onClick={onFill}
      title="Dev only — fills form with test data"
      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 active:scale-95 transition-all select-none"
    >
      <FlaskConical size={11} />
      {label}
    </button>
  );
}
