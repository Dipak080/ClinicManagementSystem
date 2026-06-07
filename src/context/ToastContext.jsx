import { createContext, useContext, useState, useCallback } from "react";
import ReactDOM from "react-dom";
import { CheckCircle2, XCircle, AlertCircle, X } from "lucide-react";

const ToastCtx = createContext(null);

const STYLE = {
  success: { icon: <CheckCircle2 size={16} className="text-green-500 shrink-0"/>, border: "border-green-200", bar: "bg-green-500" },
  error:   { icon: <XCircle     size={16} className="text-red-500 shrink-0"/>,   border: "border-red-200",   bar: "bg-red-500"   },
  info:    { icon: <AlertCircle size={16} className="text-blue-500 shrink-0"/>,  border: "border-blue-200",  bar: "bg-blue-500"  },
};

function ToastItem({ toast, onRemove }) {
  const s = STYLE[toast.type] || STYLE.info;
  return (
    <div className={`flex items-center gap-3 px-4 py-3 bg-white rounded-xl border shadow-lg text-sm text-slate-700 max-w-xs animate-slide-up ${s.border}`}>
      {s.icon}
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button onClick={() => onRemove(toast.id)} className="text-slate-300 hover:text-slate-500 shrink-0 ml-1">
        <X size={13}/>
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  }, []);

  const remove = useCallback((id) => setToasts(p => p.filter(t => t.id !== id)), []);

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      {ReactDOM.createPortal(
        <div className="fixed bottom-5 right-5 flex flex-col gap-2 z-[999999] pointer-events-none">
          {toasts.map(t => (
            <div key={t.id} className="pointer-events-auto">
              <ToastItem toast={t} onRemove={remove}/>
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastCtx.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastCtx);
  return ctx ?? { show: () => {} };
};
