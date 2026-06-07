const COLORS = [
  "bg-blue-500","bg-purple-500","bg-emerald-500",
  "bg-orange-500","bg-pink-500","bg-teal-500","bg-indigo-500",
];

export default function Avatar({ name = "", gender = "", className = "w-9 h-9 rounded-xl text-xs" }) {
  const initials = name.split(" ").filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  const color = gender === "F" ? "bg-pink-500"
              : gender === "M" ? "bg-blue-500"
              : COLORS[(name.charCodeAt(0) || 0) % COLORS.length];
  return (
    <div className={`flex items-center justify-center text-white font-semibold shrink-0 ${color} ${className}`}>
      {initials}
    </div>
  );
}
