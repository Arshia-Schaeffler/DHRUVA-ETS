import { createElement, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, ArrowRight, ArrowUpRight, CalendarDays,
  CalendarOff, RefreshCw, UserCheck, Users, UserX,
} from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";
import MonthlyOverviewChart from "./Monthly OverviewChart";
import TeamDistribution from "./TeamDistribution";

const EMPTY_STATS = { totalMembers: 0, activeMembers: 0, idleMembers: 0, onLeaveMembers: 0 };
const cards = [
  { key: "totalMembers", label: "Total members", icon: Users, tone: "green", to: "/admin/employees", hint: "People in your workspace" },
  { key: "activeMembers", label: "Active members", icon: UserCheck, tone: "green", to: "/admin/employees", hint: "Currently active" },
  { key: "idleMembers", label: "Idle members", icon: UserX, tone: "amber", to: "/admin/employees", hint: "Marked idle" },
  { key: "onLeaveMembers", label: "On leave today", icon: CalendarOff, tone: "rose", to: "/admin/leave", hint: "Approved leave today" },
];

const Dashboard = () => {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get("/employee/dashboard/stats");
      if (!res.data?.success || !res.data?.data) throw new Error("Dashboard data was unavailable.");
      setStats({ ...EMPTY_STATS, ...res.data.data });
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't load the latest dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(today);

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-semibold text-[#00893D]">ADMINISTRATION</p>
            <h1 className="text-3xl font-bold tracking-tight text-[#1A211E]">Dashboard</h1>
            <p className="mt-1 text-sm text-[#56625C]">A clear view of your people and team activity.</p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D6DDD9] bg-white px-4 py-3 sm:justify-start">
            <CalendarDays size={18} className="text-[#00893D]" />
            <div>
              <p className="text-xs font-medium text-[#78837D]">Today</p>
              <p className="text-sm font-semibold text-[#1A211E]">{dateLabel}</p>
            </div>
            <button type="button" onClick={loadStats} disabled={loading} aria-label="Refresh dashboard" title="Refresh dashboard" className="ml-2 rounded-lg p-2 text-[#56625C] transition hover:bg-[#EEF5F0] hover:text-[#00893D] disabled:opacity-50">
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={loadStats} className="inline-flex items-center gap-2 self-start font-semibold hover:underline"><RefreshCw size={15} /> Try again</button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ key, label, icon: Icon, tone, to, hint }) => {
            const tones = {
              green: "bg-[#E8F5ED] text-[#00893D]",
              amber: "bg-amber-50 text-amber-700",
              rose: "bg-rose-50 text-rose-600",
            };
            return (
              <Link key={key} to={to} className="group rounded-2xl border border-[#E8ECE9] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.03)] transition hover:-translate-y-0.5 hover:border-[#B9DCC6] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#56625C]">{label}</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-[#1A211E]" aria-live="polite">{loading ? <span className="inline-block h-9 w-12 animate-pulse rounded bg-[#EEF2F0]" /> : (stats[key] ?? 0)}</p>
                  </div>
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}>{createElement(Icon, { size: 21 })}</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#EEF1EF] pt-3">
                  <span className="text-xs text-[#78837D]">{hint}</span>
                  <ArrowRight size={16} className="text-[#9AA49E] transition group-hover:translate-x-0.5 group-hover:text-[#00893D]" />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.9fr)]">
          <section className="min-w-0 rounded-2xl border border-[#E8ECE9] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.03)] sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold text-[#1A211E]">Monthly overview</h2><p className="mt-1 text-sm text-[#78837D]">Worked and approved hours by month</p></div>
              <span className="rounded-lg bg-[#E8F5ED] p-2 text-[#00893D]"><Activity size={18} /></span>
            </div>
            <MonthlyOverviewChart />
          </section>

          <section className="min-w-0 rounded-2xl border border-[#E8ECE9] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.03)] sm:p-6">
            <div className="mb-4"><h2 className="text-lg font-bold text-[#1A211E]">Team distribution</h2><p className="mt-1 text-sm text-[#78837D]">Members by department</p></div>
            <TeamDistribution />
            <Link to="/admin/teams" className="mt-2 flex items-center justify-between rounded-xl bg-[#F4F8F5] px-4 py-3 text-sm font-semibold text-[#006B30] transition hover:bg-[#E8F5ED]">
              Explore teams <span className="flex items-center gap-1"><ArrowUpRight size={16} /></span>
            </Link>
          </section>
        </div>

        <footer className="flex items-center justify-between gap-3 px-1 text-xs text-[#78837D]">
          <span>Dashboard figures are sourced from your workspace data.</span>
          <span className="hidden sm:inline">{updatedAt ? `Updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</span>
        </footer>
      </div>
    </section>
  );
};

export default Dashboard;
