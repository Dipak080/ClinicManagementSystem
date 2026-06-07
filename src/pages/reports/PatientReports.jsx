import { useState, useEffect } from "react";
import { Users, TrendingUp, Calendar, Activity, Loader2, ClipboardList, Clock } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { api } from "../../api";
import Avatar from "../../components/ui/Avatar";

const TABS = ["Overview", "Patients", "Consultations"];

function StatCard({ label, value, sub, icon, color, trend, loading }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
        {trend && <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">{trend}</span>}
      </div>
      <p className="text-2xl font-bold text-slate-800">
        {loading ? <span className="inline-block w-16 h-7 bg-slate-100 animate-pulse rounded-lg" /> : value}
      </p>
      <p className="text-sm text-slate-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

function BarChart({ data = [], color = "bg-blue-600" }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-2 h-32">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 font-medium">{d.value}</span>
          <div className={`w-full rounded-t-md ${color}`} style={{ height: `${(d.value / max) * 100}%`, minHeight: 4 }} />
          <span className="text-[10px] text-slate-400 whitespace-nowrap">{d.label}</span>
        </div>
      ))}
    </div>
  );
}


export default function PatientReports() {
  const [tab,     setTab]     = useState("Overview");
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats().then(res => {
      if (res.status) setStats(res.data);
    }).finally(() => setLoading(false));
  }, []);

  const totalPatients      = stats?.total_patients              ?? "—";
  const totalConsultations = stats?.total_consultations         ?? "—";
  const todayConsultations = stats?.today_consultations         ?? "—";
  const thisMonth          = stats?.this_month_consultations    ?? "—";
  const thisMonthPatients  = stats?.this_month_patients         ?? "—";
  const monthlyConsults    = stats?.monthly_consultations       ?? [];
  const monthlyPatients    = stats?.monthly_patients            ?? [];
  const topPatients        = stats?.top_patients                ?? [];
  const recentConsults     = stats?.recent_consultations        ?? [];

  const currentMonth = new Date().toLocaleString("en-IN", { month: "long", year: "numeric" });

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 mb-5">
        <h1 className="text-lg font-semibold text-slate-800">Reports & Analytics</h1>
        <p className="text-xs text-slate-400 mt-0.5">Clinic performance overview — {currentMonth}</p>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl mb-5 px-5 pt-4 pb-0">
        <div className="flex gap-1 border-b border-slate-100 overflow-x-auto">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── Overview ── */}
      {tab === "Overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard loading={loading} label="Total Patients"       value={totalPatients}      sub={`+${thisMonthPatients} this month`} icon={<Users size={18}/>}       color="bg-blue-50 text-blue-600"    />
            <StatCard loading={loading} label="Total Consultations"  value={totalConsultations} sub="All time"                           icon={<Activity size={18}/>}     color="bg-green-50 text-green-600"  />
            <StatCard loading={loading} label="This Month"           value={thisMonth}          sub={currentMonth}                       icon={<Calendar size={18}/>}     color="bg-purple-50 text-purple-600" />
            <StatCard loading={loading} label="Today"                value={todayConsultations} sub="Consultations"                      icon={<TrendingUp size={18}/>}   color="bg-amber-50 text-amber-600"  />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Monthly Patients Registered</h3>
              {loading ? (
                <div className="flex items-end gap-2 h-32">
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse" style={{height:`${30+i*10}%`}} />
                  ))}
                </div>
              ) : (
                <BarChart data={monthlyPatients} color="bg-blue-600" />
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Monthly Consultations</h3>
              {loading ? (
                <div className="flex items-end gap-2 h-32">
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse" style={{height:`${20+i*12}%`}} />
                  ))}
                </div>
              ) : (
                <BarChart data={monthlyConsults} color="bg-emerald-500" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Patients ── */}
      {tab === "Patients" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard loading={loading} label="Total Registered"  value={totalPatients}    icon={<Users size={18}/>}       color="bg-blue-50 text-blue-600"   />
            <StatCard loading={loading} label="New This Month"    value={thisMonthPatients} icon={<TrendingUp size={18}/>}  color="bg-green-50 text-green-600" />
            <StatCard loading={loading} label="Consultations"     value={totalConsultations} icon={<Activity size={18}/>}  color="bg-purple-50 text-purple-600" />
            <StatCard loading={loading} label="Today's Visits"    value={todayConsultations} icon={<Calendar size={18}/>}  color="bg-orange-50 text-orange-600" />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-800">Top Patients by Visits</h3>
            </div>

            {loading ? (
              <div className="p-6 flex justify-center">
                <Loader2 size={20} className="animate-spin text-slate-400" />
              </div>
            ) : topPatients.length === 0 ? (
              <p className="text-center py-10 text-slate-400 text-sm">No patient data yet</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">#</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Patient</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Gender</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Total Visits</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Visit Frequency</th>
                  </tr>
                </thead>
                <tbody>
                  {topPatients.map((p, i) => (
                    <tr key={p.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50">
                      <td className="px-5 py-3 text-sm font-bold text-slate-400">#{i + 1}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.name} className="w-8 h-8 rounded-lg text-xs" />
                          <span className="text-sm font-medium text-slate-700">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-500">{p.gender || "—"}</td>
                      <td className="px-5 py-3 text-sm font-semibold text-slate-700">{p.visits}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-0.5">
                          {Array.from({ length: 8 }).map((_, j) => (
                            <div key={j} className={`w-2.5 h-2.5 rounded-sm ${j < p.visits ? "bg-blue-600" : "bg-slate-100"}`} />
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Consultations ── */}
      {tab === "Consultations" && (
        <div className="space-y-5">
          {/* Summary stats — no Upcoming/Completed */}
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
            <StatCard loading={loading} label="Total Consultations" value={totalConsultations} icon={<ClipboardList size={18}/>} color="bg-blue-50 text-blue-600"    />
            <StatCard loading={loading} label="This Month"          value={thisMonth}          icon={<Activity size={18}/>}      color="bg-green-50 text-green-600"  />
            <StatCard loading={loading} label="Today"               value={todayConsultations} icon={<Clock size={18}/>}          color="bg-purple-50 text-purple-600" sub="consultations" />
          </div>

          {/* Monthly trend chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Monthly Consultations Trend</h3>
            <p className="text-xs text-slate-400 mb-4">Last 6 months</p>
            {loading ? (
              <div className="flex items-end gap-3 h-40">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse" style={{ height: `${20 + i * 12}%` }}/>
                ))}
              </div>
            ) : monthlyConsults.every(d => d.value === 0) ? (
              <div className="flex flex-col items-center justify-center h-40 gap-2">
                <ClipboardList size={28} className="text-slate-300"/>
                <p className="text-sm text-slate-400">No consultation data yet</p>
              </div>
            ) : (
              <div className="flex items-end gap-3 h-40">
                {monthlyConsults.map((d, i) => {
                  const max = Math.max(...monthlyConsults.map(x => x.value), 1);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                      <span className="text-xs text-slate-500 font-semibold">{d.value || ""}</span>
                      <div className="w-full rounded-t-xl bg-gradient-to-t from-blue-600 to-blue-400"
                        style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 8 : 4, opacity: d.value ? 1 : 0.15 }}/>
                      <span className="text-xs text-slate-400">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent consultations list */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-800">Recent Consultations</h3>
              <p className="text-xs text-slate-400 mt-0.5">Latest 10 records</p>
            </div>
            {loading ? (
              <div className="p-6 flex justify-center"><Loader2 size={20} className="animate-spin text-slate-400"/></div>
            ) : recentConsults.length === 0 ? (
              <div className="flex flex-col items-center py-12 gap-2">
                <ClipboardList size={24} className="text-slate-300"/>
                <p className="text-sm text-slate-400">No consultations yet</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Patient</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Doctor</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentConsults.map((c, i) => {
                    const isToday = c.consultation_date === new Date().toISOString().split("T")[0];
                    return (
                      <tr key={c.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.patient_name} className="w-8 h-8 rounded-lg text-xs" />
                            <div>
                              <p className="text-sm font-medium text-slate-700">{c.patient_name}</p>
                              {(c.gender || c.age) && (
                                <p className="text-xs text-slate-400">{[c.gender, c.age ? `${c.age} ${c.age_unit || ""}`.trim() : ""].filter(Boolean).join(" · ")}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">{c.doctor_name || "—"}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-slate-600">
                              {c.consultation_date ? new Date(c.consultation_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                            </span>
                            {isToday && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">TODAY</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
