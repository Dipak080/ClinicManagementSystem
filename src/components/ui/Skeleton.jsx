// Inject shimmer keyframe once into the document
if (typeof document !== "undefined" && !document.getElementById("__skeleton_shimmer__")) {
  const s = document.createElement("style");
  s.id = "__skeleton_shimmer__";
  s.textContent = `
    @keyframes sk-shimmer {
      0%   { transform: translateX(-100%); }
      100% { transform: translateX(200%);  }
    }
    .sk-shimmer::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(
        90deg,
        transparent 0%,
        rgba(255,255,255,0.65) 50%,
        transparent 100%
      );
      animation: sk-shimmer 1.5s ease-in-out infinite;
    }
    @keyframes fade-in {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0);   }
    }
    .animate-fade-in { animation: fade-in 0.25s ease both; }
    @keyframes slide-up {
      from { opacity: 0; transform: translateY(16px); }
      to   { opacity: 1; transform: translateY(0);    }
    }
    .animate-slide-up { animation: slide-up 0.3s cubic-bezier(0.16,1,0.3,1) both; }
    @keyframes scale-in {
      from { opacity: 0; transform: scale(0.95); }
      to   { opacity: 1; transform: scale(1);    }
    }
    .animate-scale-in { animation: scale-in 0.2s cubic-bezier(0.16,1,0.3,1) both; }
  `;
  document.head.appendChild(s);
}

/** Single shimmer block */
export function Skeleton({ className = "", rounded = "rounded-xl" }) {
  return (
    <div
      className={`relative overflow-hidden bg-slate-100 ${rounded} ${className}`}
      style={{ isolation: "isolate" }}
    />
  );
}

// Use the CSS class for the shimmer sweep
function Shim({ className = "", rounded = "rounded-xl" }) {
  return (
    <div
      className={`sk-shimmer relative overflow-hidden bg-slate-100 ${rounded} ${className}`}
      style={{ isolation: "isolate" }}
    />
  );
}

/** One skeleton table row — pass cols count or custom widths */
export function SkeletonRow({ cols = 5, widths = [] }) {
  const ws = widths.length ? widths : Array(cols).fill("w-24");
  return (
    <tr className="border-b border-slate-100">
      {ws.map((w, i) => (
        <td key={i} className="px-5 py-4">
          <Shim className={`h-4 ${w}`} rounded="rounded-lg" />
        </td>
      ))}
    </tr>
  );
}

/** Full table body skeleton */
export function SkeletonTable({ rows = 6, cols = 5, widths = [] }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} widths={widths} />
      ))}
    </>
  );
}

/** Card skeleton */
export function SkeletonCard({ className = "" }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-2xl p-5 space-y-3 ${className}`}>
      <div className="flex items-center gap-3">
        <Shim className="w-10 h-10" rounded="rounded-xl" />
        <div className="flex-1 space-y-2">
          <Shim className="h-4 w-32" rounded="rounded-lg" />
          <Shim className="h-3 w-20" rounded="rounded-lg" />
        </div>
      </div>
      <Shim className="h-3 w-full" rounded="rounded-lg" />
      <Shim className="h-3 w-4/5" rounded="rounded-lg" />
    </div>
  );
}

/** Stat card skeleton */
export function SkeletonStat({ className = "" }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 ${className}`}>
      <Shim className="w-10 h-10" rounded="rounded-xl" />
      <div className="space-y-2">
        <Shim className="h-3 w-16" rounded="rounded-lg" />
        <Shim className="h-7 w-12" rounded="rounded-lg" />
      </div>
    </div>
  );
}

/** Facebook-style patient table row skeleton */
export function SkeletonPatientRow() {
  return (
    <tr className="border-b border-slate-100">
      <td className="px-5 py-4"><Shim className="h-4 w-6" rounded="rounded-md" /></td>
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Shim className="w-9 h-9 shrink-0" rounded="rounded-xl" />
          <div className="space-y-2">
            <Shim className="h-3.5 w-32" rounded="rounded-md" />
            <Shim className="h-3 w-20" rounded="rounded-md" />
          </div>
        </div>
      </td>
      <td className="px-5 py-4"><Shim className="h-4 w-28" rounded="rounded-lg" /></td>
      <td className="px-5 py-4"><Shim className="h-6 w-16" rounded="rounded-full" /></td>
      <td className="px-5 py-4"><Shim className="h-4 w-12" rounded="rounded-lg" /></td>
      <td className="px-5 py-4"><Shim className="h-4 w-20" rounded="rounded-lg" /></td>
      <td className="px-5 py-4"><Shim className="h-4 w-16" rounded="rounded-lg" /></td>
      <td className="px-5 py-4">
        <div className="flex gap-1.5">
          <Shim className="h-6 w-14" rounded="rounded-full" />
          <Shim className="h-6 w-14" rounded="rounded-full" />
        </div>
      </td>
      <td className="px-5 py-4">
        <div className="flex gap-1.5">
          <Shim className="h-8 w-16" rounded="rounded-lg" />
          <Shim className="h-8 w-28" rounded="rounded-lg" />
        </div>
      </td>
    </tr>
  );
}

export default Skeleton;
