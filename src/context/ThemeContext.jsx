import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext(null);

const FONT_SIZES = { small: "13px", medium: "15px", large: "17px" };

// Layout presets — override Tailwind v4 radius tokens + data-layout attr for CSS rules
const LAYOUT_VARS = {
  default:  {},
  rounded:  { "--radius-lg": "0.875rem", "--radius-xl": "1.25rem", "--radius-2xl": "1.75rem", "--radius-3xl": "2.25rem" },
  sharp:    { "--radius-lg": "0.125rem", "--radius-xl": "0.25rem",  "--radius-2xl": "0.375rem", "--radius-3xl": "0.5rem"  },
  elevated: {},
  minimal:  {},
  bordered: {},
};
const LAYOUT_VAR_KEYS = [...new Set(Object.values(LAYOUT_VARS).flatMap(v => Object.keys(v)))];

function applyLayout(layout) {
  const html = document.documentElement;
  html.setAttribute("data-layout", layout || "default");
  LAYOUT_VAR_KEYS.forEach(v => html.style.removeProperty(v));
  const vars = LAYOUT_VARS[layout] || {};
  Object.entries(vars).forEach(([k, v]) => html.style.setProperty(k, v));
}

// Tailwind v4 defines colors as CSS custom properties on :root.
// Overriding these on <html> at runtime remaps every bg-blue-*, text-blue-*, etc.
const ACCENT_COLORS = {
  blue: null, // default — clear any overrides
  purple: {
    "--color-blue-50":  "oklch(0.977 0.014 308.299)",
    "--color-blue-100": "oklch(0.946 0.033 307.174)",
    "--color-blue-200": "oklch(0.902 0.063 306.703)",
    "--color-blue-300": "oklch(0.827 0.119 306.383)",
    "--color-blue-400": "oklch(0.714 0.203 305.504)",
    "--color-blue-500": "oklch(0.627 0.265 303.9)",
    "--color-blue-600": "oklch(0.558 0.288 302.321)",
    "--color-blue-700": "oklch(0.496 0.265 301.924)",
    "--color-blue-800": "oklch(0.438 0.218 303.724)",
    "--color-blue-900": "oklch(0.381 0.176 304.987)",
    "--color-blue-950": "oklch(0.291 0.149 302.717)",
  },
  emerald: {
    "--color-blue-50":  "oklch(0.979 0.021 166.113)",
    "--color-blue-100": "oklch(0.950 0.052 163.051)",
    "--color-blue-200": "oklch(0.905 0.093 164.15)",
    "--color-blue-300": "oklch(0.845 0.143 164.978)",
    "--color-blue-400": "oklch(0.765 0.177 163.223)",
    "--color-blue-500": "oklch(0.696 0.170 162.48)",
    "--color-blue-600": "oklch(0.596 0.145 163.225)",
    "--color-blue-700": "oklch(0.508 0.118 165.612)",
    "--color-blue-800": "oklch(0.432 0.095 166.913)",
    "--color-blue-900": "oklch(0.378 0.077 168.94)",
    "--color-blue-950": "oklch(0.262 0.051 172.552)",
  },
  rose: {
    "--color-blue-50":  "oklch(0.969 0.015 12.422)",
    "--color-blue-100": "oklch(0.941 0.030 12.58)",
    "--color-blue-200": "oklch(0.892 0.058 10.001)",
    "--color-blue-300": "oklch(0.810 0.117 11.638)",
    "--color-blue-400": "oklch(0.712 0.194 13.428)",
    "--color-blue-500": "oklch(0.645 0.246 16.439)",
    "--color-blue-600": "oklch(0.586 0.253 17.585)",
    "--color-blue-700": "oklch(0.514 0.222 16.935)",
    "--color-blue-800": "oklch(0.455 0.188 13.697)",
    "--color-blue-900": "oklch(0.410 0.159 10.272)",
    "--color-blue-950": "oklch(0.271 0.105 12.094)",
  },
  orange: {
    "--color-blue-50":  "oklch(0.980 0.016 73.684)",
    "--color-blue-100": "oklch(0.954 0.038 75.164)",
    "--color-blue-200": "oklch(0.901 0.076 70.697)",
    "--color-blue-300": "oklch(0.837 0.128 66.290)",
    "--color-blue-400": "oklch(0.750 0.183 55.934)",
    "--color-blue-500": "oklch(0.705 0.213 47.604)",
    "--color-blue-600": "oklch(0.646 0.222 41.116)",
    "--color-blue-700": "oklch(0.553 0.195 38.402)",
    "--color-blue-800": "oklch(0.470 0.157 37.304)",
    "--color-blue-900": "oklch(0.408 0.123 38.172)",
    "--color-blue-950": "oklch(0.266 0.079 36.259)",
  },
};

const ACCENT_VARS = Object.keys(ACCENT_COLORS).flatMap(k =>
  ACCENT_COLORS[k] ? Object.keys(ACCENT_COLORS[k]) : []
).filter((v, i, a) => a.indexOf(v) === i);

function applyAccent(accent) {
  const html = document.documentElement;
  ACCENT_VARS.forEach(v => html.style.removeProperty(v));
  const vars = ACCENT_COLORS[accent];
  if (vars) Object.entries(vars).forEach(([k, v]) => html.style.setProperty(k, v));
}

export function ThemeProvider({ children }) {
  const [theme,    setThemeState]    = useState(() => localStorage.getItem("app-theme")    || "light");
  const [fontSize, setFontSizeState] = useState(() => {
    const saved = localStorage.getItem("app-fontSize");
    if (saved) return saved;

    // First-time auto-detect based on screen width
    const width = (window.screen && window.screen.width) || window.innerWidth || 1024;
    let detected = "medium";
    if (width < 1024) {
      detected = "small";
    } else if (width >= 1600) {
      detected = "large";
    }

    // Save it immediately so it doesn't change automatically in the future
    localStorage.setItem("app-fontSize", detected);
    return detected;
  });
  const [accent,   setAccentState]   = useState(() => localStorage.getItem("app-accent")   || "blue");
  const [compact,  setCompactState]  = useState(() => localStorage.getItem("app-compact")  === "true");
  const [layout,      setLayoutState]      = useState(() => localStorage.getItem("app-layout")      || "default");
  const [dashLayout,  setDashLayoutState]  = useState(() => localStorage.getItem("app-dashLayout")  || "icon");

  // Theme
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark");
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    if (resolved === "dark") html.classList.add("dark");
    localStorage.setItem("app-theme", theme);
  }, [theme]);

  // Font size
  useEffect(() => {
    document.documentElement.style.fontSize = FONT_SIZES[fontSize];
    localStorage.setItem("app-fontSize", fontSize);
  }, [fontSize]);

  // Accent — override Tailwind v4 CSS color vars on <html>
  useEffect(() => {
    applyAccent(accent);
    localStorage.setItem("app-accent", accent);
  }, [accent]);

  // Compact
  useEffect(() => {
    document.documentElement.classList.toggle("compact", compact);
    localStorage.setItem("app-compact", String(compact));
  }, [compact]);

  // Layout (card style)
  useEffect(() => {
    applyLayout(layout);
    localStorage.setItem("app-layout", layout);
  }, [layout]);

  // Dashboard layout (sidebar/navbar structure)
  useEffect(() => {
    localStorage.setItem("app-dashLayout", dashLayout);
  }, [dashLayout]);

  // Restore on first load
  useEffect(() => {
    applyAccent(accent);
    applyLayout(layout);
    document.documentElement.style.fontSize = FONT_SIZES[fontSize];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ThemeContext.Provider value={{
      theme,    setTheme:    setThemeState,
      fontSize, setFontSize: setFontSizeState,
      accent,   setAccent:   setAccentState,
      compact,  setCompact:  setCompactState,
      layout,      setLayout:      setLayoutState,
      dashLayout,  setDashLayout:  setDashLayoutState,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
