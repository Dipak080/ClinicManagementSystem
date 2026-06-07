import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarCheck, Pencil, Check, X, History, Trash2,
  Loader2, RefreshCcw, ArrowRight,
} from "lucide-react";
import ReactDOM from "react-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import Avatar from "../../components/ui/Avatar";
import { fmtDate } from "../../utils/format";
import { useToast } from "../../context/ToastContext";
import { useCan } from "../../context/AuthContext";

const TABS = [
  { id: "all",      label: "All"         },
  { id: "tomorrow", label: "Tomorrow"    },
  { id: "3days",    label: "Next 3 Days" },
  { id: "pending",  label: "Pending"     },
  { id: "done",     label: "Done"        },
];

function daysUntil(dateStr) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d     = new Date(dateStr); d.setHours(0, 0, 0, 0);
  const diff  = Math.round((d - today) / 86400000);
  if (diff < 0)   return { label: `${Math.abs(diff)}d overdue`, cls: "bg-red-50 text-red-600 border-red-200" };
  if (diff === 0) return { label: "Today",    cls: "bg-orange-50 text-orange-600 border-orange-200" };
  if (diff === 1) return { label: "Tomorrow", cls: "bg-blue-50 text-blue-600 border-blue-200" };
  if (diff <= 7)  return { label: `In ${diff} days`, cls: "bg-teal-50 text-teal-600 border-teal-200" };
  return { label: `In ${diff} days`, cls: "bg-slate-50 text-slate-500 border-slate-200" };
}

function HistoryModal({ item, onClose }) {
  const [hist,    setHist]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getFollowupHistory(item.id)
      .then(res => { if (res.status) setHist(res.data ?? []); })
      .finally(() => setLoading(false));
  }, [item.id]);

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Date Change History</h2>
            <p className="text-xs text-slate-400 mt-0.5">{item.patient_name}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">
            <X size={15}/>
          </button>
        </div>

        {loading && <div className="flex justify-center py-8"><Loader2 size={20} className="animate-spin text-slate-300"/></div>}
        {!loading && hist.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-8">No date changes recorded yet.</p>
        )}
        {!loading && hist.length > 0 && (
          <div className="space-y-2.5">
            {hist.map(h => (
              <div key={h.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                  <RefreshCcw size={12} className="text-blue-600"/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700">
                    <span className="line-through text-slate-400">{fmtDate(h.old_date)}</span>
                    <span className="mx-1.5 text-slate-300">→</span>
                    <span className="text-blue-600 font-semibold">{fmtDate(h.new_date)}</span>
                  </p>
                  {h.note && <p className="text-xs text-slate-500 mt-0.5 italic">"{h.note}"</p>}
                  <p className="text-[10px] text-slate-400 mt-1">{fmtDate(h.changed_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function FollowupList() {
  const toast                           = useToast();
  const navigate                        = useNavigate();
  const canEdit            = useCan("followups", "edit");
  const canDelete          = useCan("followups", "delete");
  const canAddConsultation = useCan("appointments", "add");
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter,       setFilter]       = useState(searchParams.get("filter") || "all");
  const [followups,    setFollowups]    = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [editId,       setEditId]       = useState(null);
  const [editDate,     setEditDate]     = useState("");
  const [saving,       setSaving]       = useState(false);
  const [historyItem,  setHistoryItem]  = useState(null);

  const load = (f) =>
    api.getFollowups(f).then(res => { if (res.status) setFollowups(res.data ?? []); });

  useEffect(() => {
    setLoading(true);
    load(filter).finally(() => setLoading(false));
    setSearchParams(filter !== "all" ? { filter } : {}, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const startEdit  = (item) => { setEditId(item.id); setEditDate(item.followup_date); };
  const cancelEdit = ()     => { setEditId(null); setEditDate(""); };

  const saveDate = async (id) => {
    if (!editDate) { cancelEdit(); return; }
    setSaving(true);
    const res = await api.updateFollowup(id, { followup_date: editDate });
    setSaving(false);
    if (res.status) {
      setFollowups(prev => prev.map(f => f.id === id ? { ...f, followup_date: editDate } : f));
      toast.show("Follow-up date updated.", "success");
    } else {
      toast.show(res.message || "Failed to update.", "error");
    }
    cancelEdit();
  };

  const markDone = async (id) => {
    const res = await api.updateFollowup(id, { status: "Done" });
    if (res.status) {
      setFollowups(prev => prev.map(f => f.id === id ? { ...f, status: "Done" } : f));
      toast.show("Marked as done.", "success");
    }
  };

  const reopen = async (id) => {
    const res = await api.updateFollowup(id, { status: "Pending" });
    if (res.status) {
      setFollowups(prev => prev.map(f => f.id === id ? { ...f, status: "Pending" } : f));
      toast.show("Follow-up reopened.", "info");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this follow-up?")) return;
    const res = await api.deleteFollowup(id);
    if (res.status) {
      setFollowups(prev => prev.filter(f => f.id !== id));
      toast.show("Deleted.", "info");
    }
  };

  const pending = followups.filter(f => f.status === "Pending").length;
  const done    = followups.filter(f => f.status === "Done").length;

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">Follow-ups</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {loading ? "Loading…" : `${pending} pending · ${done} done`}
          </p>
        </div>
        {canAddConsultation && (
          <button onClick={() => navigate("/consultations/create")}
            className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors">
            New Consultation <ArrowRight size={14}/>
          </button>
        )}
      </div>

      {/* Table card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Filter tabs */}
        <div className="flex items-center gap-1 px-5 pt-4 pb-0 border-b border-slate-100 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setFilter(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap
                ${filter === t.id ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Patient</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Follow-up Date</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">When</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400">
                  <Loader2 size={20} className="animate-spin mx-auto mb-2"/>Loading…
                </td></tr>
              )}
              {!loading && followups.length === 0 && (
                <tr><td colSpan={5} className="text-center py-16">
                  <CalendarCheck size={36} className="mx-auto mb-3 text-slate-200"/>
                  <p className="text-slate-400 text-sm">No follow-ups found</p>
                  <p className="text-slate-300 text-xs mt-1">Follow-ups are created automatically when you set a next visit in a consultation</p>
                </td></tr>
              )}
              {!loading && followups.map(f => {
                const isEditing = editId === f.id;
                const du = daysUntil(isEditing ? (editDate || f.followup_date) : f.followup_date);
                return (
                  <tr key={f.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">

                    {/* Patient */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={f.patient_name || "?"} className="w-8 h-8 rounded-lg text-xs shrink-0"/>
                        <div>
                          <p className="text-sm font-medium text-slate-700">{f.patient_name || "—"}</p>
                          {(f.gender || f.age) && (
                            <p className="text-xs text-slate-400">{f.gender}{f.age ? ` · ${f.age}${f.age_unit || ""}` : ""}</p>
                          )}
                          {f.consultation_id && (
                            <p className="text-[10px] text-blue-400">
                              Consult #{String(f.consultation_id).padStart(4, "0")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Follow-up Date (editable) */}
                    <td className="px-5 py-3.5">
                      {isEditing ? (
                        <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)}
                          className="h-8 border border-blue-400 rounded-lg px-2 text-sm outline-none focus:ring-2 focus:ring-blue-100"/>
                      ) : (
                        <span className="text-sm text-slate-700 font-medium">{fmtDate(f.followup_date)}</span>
                      )}
                    </td>

                    {/* Days until */}
                    <td className="px-5 py-3.5">
                      {f.status !== "Done" && (
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${du.cls}`}>{du.label}</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                        f.status === "Done"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-yellow-50 text-yellow-700 border-yellow-200"
                      }`}>{f.status}</span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {isEditing ? (
                          <>
                            <button onClick={() => saveDate(f.id)} disabled={saving}
                              className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white hover:bg-blue-700 disabled:opacity-60 transition-colors">
                              {saving ? <Loader2 size={13} className="animate-spin"/> : <Check size={13}/>}
                            </button>
                            <button onClick={cancelEdit}
                              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                              <X size={13}/>
                            </button>
                          </>
                        ) : (
                          <>
                            {f.status !== "Done" && canEdit && (
                              <button onClick={() => startEdit(f)} title="Change date"
                                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors">
                                <Pencil size={13}/>
                              </button>
                            )}
                            <button onClick={() => setHistoryItem(f)} title="Date history"
                              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 transition-colors">
                              <History size={13}/>
                            </button>
                             {canEdit && (
                              f.status !== "Done" ? (
                                <button onClick={() => markDone(f.id)} title="Mark done"
                                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition-colors">
                                  <Check size={13}/>
                                </button>
                              ) : (
                                <button onClick={() => reopen(f.id)} title="Reopen"
                                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition-colors">
                                  <RefreshCcw size={13}/>
                                </button>
                              )
                            )}
                            {canDelete && (
                              <button onClick={() => handleDelete(f.id)} title="Delete"
                                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
                                <Trash2 size={13}/>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {historyItem && <HistoryModal item={historyItem} onClose={() => setHistoryItem(null)}/>}
    </DashboardLayout>
  );
}
