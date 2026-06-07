import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, CalendarDays, Users, TrendingUp, Clock3, ArrowRight, CalendarCheck, Bell, Plus } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth, doctorName, can } from "../../context/AuthContext";
import { api } from "../../api";
import Avatar from "../../components/ui/Avatar";
import { fmtDate } from "../../utils/format";

const today = new Date().toISOString().split("T")[0];

export default function Dashboard() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const drName    = doctorName(user);

  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats().then(res => {
      if (res.status) setStats(res.data);
    }).finally(() => setLoading(false));
  }, []);

  const totalPatients      = stats?.total_patients          ?? "—";
  const totalConsultations = stats?.total_consultations     ?? "—";
  const todayCount         = stats?.today_consultations     ?? "—";
  const monthConsultations = stats?.this_month_consultations ?? "—";
  const recentList         = stats?.recent_consultations    ?? [];
  const tomorrowFollowups  = stats?.tomorrow_followups      ?? 0;
  const upcomingFollowups  = stats?.upcoming_followups      ?? 0;

  const todayVisits = recentList.filter(r => r.consultation_date === today);

  const statCards = [
    { title: "Total Patients",   value: totalPatients,      icon: <Users size={20}/>,        color: "bg-blue-100 text-blue-600",     to: "/patients"     },
    { title: "Today's Visits",   value: todayCount,         icon: <CalendarDays size={20}/>,  color: "bg-purple-100 text-purple-600", to: "/consultations" },
    { title: "This Month",       value: monthConsultations, icon: <TrendingUp size={20}/>,   color: "bg-emerald-100 text-emerald-600", to: "/consultations" },
    { title: "Total Consults",   value: totalConsultations, icon: <Activity size={20}/>,     color: "bg-orange-100 text-orange-600", to: "/consultations" },
  ];

  return (
    <DashboardLayout>

      {/* Welcome */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
            Welcome back, {drName}
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        {can(user, "appointments", "add") && (
          <button onClick={() => navigate("/consultations/create")}
            className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-xl font-medium flex items-center gap-2 transition-colors shrink-0">
            New Consultation <ArrowRight size={14}/>
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mt-5">
        {statCards.map((item, index) => (
          <button key={index} onClick={() => navigate(item.to)}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md hover:border-blue-200 transition-all text-left group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm">{item.title}</p>
                <h2 className="text-3xl font-bold mt-2 text-slate-800">
                  {loading ? <span className="inline-block w-12 h-8 bg-slate-100 animate-pulse rounded-lg" /> : item.value}
                </h2>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}>
                {item.icon}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Follow-up Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
        <button onClick={() => navigate("/followups?filter=tomorrow")}
          className={`rounded-2xl p-5 text-left transition-all hover:shadow-md border group ${tomorrowFollowups > 0 ? "bg-amber-50 border-amber-200 hover:border-amber-300" : "bg-white border-slate-200 hover:border-amber-200"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${tomorrowFollowups > 0 ? "bg-amber-100" : "bg-slate-100"}`}>
              <Bell size={20} className={tomorrowFollowups > 0 ? "text-amber-600" : "text-slate-400"}/>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Tomorrow's Follow-ups</p>
              <h2 className={`text-3xl font-bold mt-1 ${tomorrowFollowups > 0 ? "text-amber-700" : "text-slate-800"}`}>
                {loading ? <span className="inline-block w-10 h-8 bg-slate-100 animate-pulse rounded-lg"/> : tomorrowFollowups}
              </h2>
            </div>
          </div>
          <p className={`text-xs mt-3 flex items-center gap-1 ${tomorrowFollowups > 0 ? "text-amber-600" : "text-slate-400"}`}>
            View patients <ArrowRight size={11}/>
          </p>
        </button>

        <button onClick={() => navigate("/followups?filter=3days")}
          className={`rounded-2xl p-5 text-left transition-all hover:shadow-md border group ${upcomingFollowups > 0 ? "bg-teal-50 border-teal-200 hover:border-teal-300" : "bg-white border-slate-200 hover:border-teal-200"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${upcomingFollowups > 0 ? "bg-teal-100" : "bg-slate-100"}`}>
              <CalendarCheck size={20} className={upcomingFollowups > 0 ? "text-teal-600" : "text-slate-400"}/>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Upcoming 3 Days</p>
              <h2 className={`text-3xl font-bold mt-1 ${upcomingFollowups > 0 ? "text-teal-700" : "text-slate-800"}`}>
                {loading ? <span className="inline-block w-10 h-8 bg-slate-100 animate-pulse rounded-lg"/> : upcomingFollowups}
              </h2>
            </div>
          </div>
          <p className={`text-xs mt-3 flex items-center gap-1 ${upcomingFollowups > 0 ? "text-teal-600" : "text-slate-400"}`}>
            View all <ArrowRight size={11}/>
          </p>
        </button>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mt-5">

        {/* Recent Consultations */}
        <div className="xl:col-span-2 space-y-5">

          {/* Today's Patients */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block"/>
                  Today's Patients
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{todayCount === "—" ? "—" : todayCount} consultations today</p>
              </div>
              <button onClick={() => navigate("/consultations")}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                View all <ArrowRight size={12}/>
              </button>
            </div>
            {loading && (
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                    <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse shrink-0"/>
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 bg-slate-200 rounded animate-pulse w-32"/>
                      <div className="h-3 bg-slate-200 rounded animate-pulse w-20"/>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!loading && todayVisits.length === 0 && (
              <div className="text-center py-8 text-slate-400">
                <CalendarDays size={28} className="mx-auto mb-2 opacity-30"/>
                <p className="text-sm">No consultations recorded today</p>
              </div>
            )}
            {!loading && todayVisits.length > 0 && (
              <div className="space-y-2">
                {todayVisits.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
                    <Avatar name={item.patient_name} className="w-9 h-9 rounded-xl text-xs"/>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{item.patient_name}</p>
                      <p className="text-xs text-slate-400">
                        {item.gender}{item.age && ` · ${item.age} ${item.age_unit || ""}`}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">TODAY</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Consultations */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-800">Recent Consultations</h3>
                <p className="text-sm text-slate-500">Latest patient visits</p>
              </div>
              <button onClick={() => navigate("/consultations")}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                View all <ArrowRight size={12}/>
              </button>
            </div>

            {loading && (
              <div className="space-y-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="flex items-center gap-4 border border-slate-100 rounded-xl p-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 animate-pulse"/>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-100 rounded animate-pulse w-32"/>
                      <div className="h-3 bg-slate-100 rounded animate-pulse w-24"/>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && recentList.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                <CalendarDays size={32} className="mx-auto mb-3 opacity-40"/>
                <p className="text-sm">No consultations yet</p>
              </div>
            )}

            {!loading && recentList.length > 0 && (
              <div className="space-y-3">
                {recentList.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between border border-slate-100 rounded-xl p-3.5 hover:bg-slate-50 transition-all cursor-pointer"
                    onClick={() => navigate("/consultations")}>
                    <div className="flex items-center gap-3">
                      <Avatar name={item.patient_name} className="w-10 h-10 rounded-xl text-sm"/>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{item.patient_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.gender}{item.age && `, ${item.age} ${item.age_unit || ""}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 justify-end">
                        <Clock3 size={12}/>
                        {fmtDate(item.consultation_date)}
                      </div>
                      <span className="inline-block mt-1.5 bg-green-100 text-green-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                        Completed
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-5">

          {/* Monthly chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Activity size={18}/>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Monthly Visits</h3>
                <p className="text-xs text-slate-500">Last 6 months</p>
              </div>
            </div>

            {loading ? (
              <div className="flex items-end gap-2 h-28">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse" style={{height:`${40+i*10}%`, minHeight:8}}/>
                ))}
              </div>
            ) : (
              <div className="flex items-end gap-2 h-28">
                {(stats?.monthly_consultations ?? []).map((d, i) => {
                  const max = Math.max(...(stats?.monthly_consultations ?? [{value:1}]).map(x => x.value), 1);
                  const pct = Math.max((d.value / max) * 100, 4);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                      <span className="text-[9px] text-slate-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">{d.value}</span>
                      <div className="w-full rounded-t bg-blue-500 hover:bg-blue-600 transition-colors cursor-default" style={{height:`${pct}%`}}/>
                      <span className="text-[9px] text-slate-400">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary card */}
          <div className="bg-[#0F172A] rounded-2xl p-6 text-white">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">Total Consultations</p>
            <h2 className="text-4xl font-bold mt-2">
              {loading ? "—" : totalConsultations}
            </h2>
            <div className="mt-4 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-700"
                style={{width: stats ? `${Math.min(100, (stats.this_month_consultations / Math.max(stats.total_consultations, 1)) * 100 * 4)}%` : "0%"}}
              />
            </div>
            <p className="mt-2.5 text-blue-400 text-sm">
              {monthConsultations} this month
            </p>
          </div>

          {/* Quick Actions Card Launcher */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Quick Actions</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "New Consultation", to: "/consultations/create", color: "bg-blue-50/70 text-blue-600 border-blue-100 hover:bg-blue-100/70", icon: <Plus size={16}/> },
                { label: "View Patients",    to: "/patients",            color: "bg-purple-50/70 text-purple-600 border-purple-100 hover:bg-purple-100/70", icon: <Users size={16}/> },
                { label: "Generate Invoice",  to: "/billing",             color: "bg-emerald-50/70 text-emerald-600 border-emerald-100 hover:bg-emerald-100/70", icon: <Activity size={16}/> },
                { label: "Manage Staff",     to: "/staff",               color: "bg-orange-50/70 text-orange-600 border-orange-100 hover:bg-orange-100/70", icon: <Clock3 size={16}/> },
              ].map(l => (
                <button key={l.to} onClick={() => navigate(l.to)}
                  className={`flex flex-col items-start gap-2.5 p-3.5 rounded-xl border text-left transition-all hover:scale-[1.02] hover:shadow-sm ${l.color}`}>
                  <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0 border border-slate-100/40">
                    {l.icon}
                  </div>
                  <span className="text-xs font-bold leading-snug">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

    </DashboardLayout>
  );
}
