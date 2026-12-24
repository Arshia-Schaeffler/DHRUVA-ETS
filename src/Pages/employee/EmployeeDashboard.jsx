import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, FileClock, FileText, LoaderCircle,
  RefreshCw, Timer, XCircle,
} from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";
import useAuth from "../../hooks/useAuth";
import useAttendance from "../../hooks/useAttendance";

const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const dateOnly = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : localDate(parsed);
};
const rowsFrom = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
};
const getDuration = (entry) => {
  const value = entry.TotalTimeSpent ?? entry.Duration;
  if (typeof value === "number") return Math.max(0, Math.round(value * 3600));
  if (typeof value === "string" && value.trim()) {
    const parts = value.split(":").map(Number);
    if (!parts.some(Number.isNaN)) return Math.max(0, (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0));
  }
  const minutes = (time) => {
    const [hour, minute] = String(time || "").split(":").map(Number);
    return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : 0;
  };
  return Math.max(0, (minutes(entry.WorkEndTime) - minutes(entry.WorkStartTime)) * 60);
};
const formatDuration = (seconds) => `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}m`;
const formatDay = (date) => date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const formatTime = (value) => value ? String(value).slice(0, 5) : "—";
const statusClass = (status) => ({
  Approved: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
})[status] || "bg-slate-50 text-slate-600 ring-slate-200";
const getReviewNote = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";
const getWeek = (offset = 0) => {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { key: localDate(date), date, label: date.toLocaleDateString(undefined, { weekday: "short" }), day: date.getDate() };
  });
};

function SummaryCard({ label, value, note, icon: Icon, tone }) {
  return <article className="flex items-center gap-3 rounded-xl border border-[#E8ECE9] bg-white p-3.5"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></span><div className="min-w-0"><p className="text-xs font-medium text-[#78837D]">{label}</p><p className="mt-0.5 truncate text-lg font-bold tabular-nums text-[#1A211E]">{value}</p><p className="text-[11px] text-[#87938B]">{note}</p></div></article>;
}

export default function EmployeeDashboard() {
  const { auth, user } = useAuth();
  const { attendance, loading: attendanceLoading, error: attendanceError } = useAttendance(Boolean(auth?.empId));
  const [now, setNow] = useState(new Date());
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState(localDate(new Date()));

  const loadTimesheet = useCallback(async (background = false) => {
    if (!auth?.empId) {
      setLoading(false);
      setError("Your employee session could not be found. Please sign in again.");
      return;
    }
    if (background) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await axiosInstance.get("/empTimesheet/get-timesheets");
      const data = rowsFrom(response.data).map((entry, index) => ({
        ...entry,
        date: dateOnly(entry.WorkDate),
        seconds: getDuration(entry),
        reviewNote: getReviewNote(entry),
        id: entry.TimeSheetId ?? entry.DetailId ?? `${entry.WorkDate}-${entry.WorkStartTime}-${index}`,
      }));
      setEntries(data);
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your timesheet could not be loaded. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [auth?.empId]);

  useEffect(() => {
    loadTimesheet();
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") loadTimesheet(true);
    }, 60_000);
    const clockTimer = window.setInterval(() => setNow(new Date()), 1000);
    return () => { window.clearInterval(refreshTimer); window.clearInterval(clockTimer); };
  }, [loadTimesheet]);

  const week = useMemo(() => getWeek(weekOffset), [weekOffset, now.toDateString()]);
  const weekStart = week[0].key;
  const weekEnd = week[6].key;
  const weekEntries = useMemo(() => entries.filter((entry) => entry.date >= weekStart && entry.date <= weekEnd), [entries, weekStart, weekEnd]);
  const dayTotals = useMemo(() => {
    const totals = new Map();
    weekEntries.forEach((entry) => totals.set(entry.date, (totals.get(entry.date) || 0) + entry.seconds));
    return totals;
  }, [weekEntries]);
  const weekSeconds = weekEntries.reduce((sum, entry) => sum + entry.seconds, 0);
  const loggedDays = week.filter((day) => (dayTotals.get(day.key) || 0) > 0).length;
  const approvalCounts = weekEntries.reduce((counts, entry) => {
    const status = String(entry.ManagerApproval || "Pending").toLowerCase();
    if (status === "approved") counts.approved += 1;
    else if (status === "rejected") counts.rejected += 1;
    else counts.pending += 1;
    return counts;
  }, { approved: 0, pending: 0, rejected: 0 });
  const selectedEntries = weekEntries.filter((entry) => entry.date === selectedDate).sort((a, b) => String(a.WorkStartTime || "").localeCompare(String(b.WorkStartTime || "")));
  const selectedSeconds = dayTotals.get(selectedDate) || 0;
  const today = localDate(now);
  const isCurrentWeek = weekOffset === 0;
  const isWorking = Boolean(attendance?.CheckInAt && !attendance?.CheckOutAt);
  const isOnBreak = Boolean(attendance?.BreakStartedAt);
  const breakSeconds = Number(attendance?.TotalBreakSeconds || 0) + (isOnBreak ? Math.max(0, Math.floor((now.getTime() - new Date(attendance.BreakStartedAt).getTime()) / 1000)) : 0);
  const shiftSeconds = isWorking && attendance?.CheckInAt ? Math.max(0, Math.floor((now.getTime() - new Date(attendance.CheckInAt).getTime()) / 1000) - breakSeconds) : Number(attendance?.WorkedSeconds || 0);
  const todayWorkEntries = entries.filter((entry) => entry.date === today).length;
  const firstName = user?.FirstName || user?.Name?.split(" ")[0] || "there";
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const moveWeek = (direction) => {
    const nextOffset = weekOffset + direction;
    const nextWeek = getWeek(nextOffset);
    setWeekOffset(nextOffset);
    setSelectedDate(nextOffset === 0 ? localDate(new Date()) : nextWeek[0].key);
  };

  const nextStep = !isWorking
    ? { title: attendance?.CheckOutAt ? "Your shift is complete" : "Start your shift", detail: attendance?.CheckOutAt ? "You can still add any project work you completed today." : "Check in when you begin work. Your shift timer is on the time tracking page.", label: attendance?.CheckOutAt ? "Log project work" : "Check in", icon: Clock3 }
    : todayWorkEntries === 0
      ? { title: "Log the work you do today", detail: "Your shift is running. Add a project and task when you finish a piece of work.", label: "Log project work", icon: FileText }
      : { title: "Keep your timesheet up to date", detail: "Add each finished task so your project time and manager review stay accurate.", label: "Add work entry", icon: FileText };

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1440px] space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">MY TIMESHEET</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">{greeting}, {firstName}</h1><p className="mt-1 text-sm text-[#64716A]">Your weekly work log and the next step for today.</p></div><div className="flex flex-wrap gap-2"><Link to="/user/report" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:text-[#007A36]"><FileText size={15} />Detailed report</Link><button type="button" onClick={() => loadTimesheet()} disabled={loading || refreshing} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><RefreshCw size={15} className={loading || refreshing ? "animate-spin" : ""} />Refresh</button></div></header>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.8fr)]"><article className="rounded-2xl border border-[#DCE7DF] bg-white p-5 shadow-[0_4px_18px_rgba(26,33,30,0.045)] sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-[#00893D]"><Timer size={23} /></span><div><p className="text-xs font-bold uppercase tracking-wide text-[#78837D]">TODAY'S SHIFT</p><p className="mt-1 font-mono text-3xl font-bold tracking-tight text-[#1A211E]">{attendanceLoading ? "--:--:--" : formatDuration(shiftSeconds)}</p><p className="mt-1 text-sm text-[#68756E]">{isWorking ? `Checked in at ${new Date(attendance.CheckInAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : attendance?.CheckOutAt ? "Checked out for today" : "Shift timer starts when you check in."}{isOnBreak ? " · Break time is excluded" : ""}</p></div></div><div className="flex flex-wrap items-center gap-2"><span className={`inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold ${isOnBreak ? "bg-amber-50 text-amber-700" : isWorking ? "bg-[#E8F5ED] text-[#007A36]" : "bg-[#F3F6F4] text-[#68756E]"}`}><span className={`h-2 w-2 rounded-full ${isOnBreak ? "bg-amber-500" : isWorking ? "animate-pulse bg-[#16A34A]" : "bg-[#98A29C]"}`} />{attendanceLoading ? "Checking status" : isOnBreak ? "On break" : isWorking ? "Working now" : attendance?.CheckOutAt ? "Shift complete" : "Not checked in"}</span><Link to="/user/time-tracker" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white transition hover:bg-[#006B30]"><Clock3 size={16} />Open time tracking<ArrowRight size={15} /></Link></div></div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#EDF0EE] pt-4"><div><p className="text-xs text-[#87938B]">Project time today</p><p className="mt-1 text-sm font-bold text-[#344139]">{formatDuration(entries.filter((entry) => entry.date === today).reduce((sum, entry) => sum + entry.seconds, 0))}</p></div><div><p className="text-xs text-[#87938B]">Break time today</p><p className="mt-1 text-sm font-bold text-[#344139]">{formatDuration(breakSeconds)}</p></div></div></article>
          <aside className="rounded-2xl border border-[#BFE2CB] bg-[#F7FAF8] p-5 sm:p-6"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#00893D] shadow-sm"><nextStep.icon size={19} /></span><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">YOUR NEXT STEP</p><h2 className="mt-1 text-lg font-bold text-[#1A211E]">{nextStep.title}</h2><p className="mt-1 text-sm leading-5 text-[#64716A]">{nextStep.detail}</p></div></div><Link to="/user/time-tracker" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white transition hover:bg-[#006B30]">{nextStep.label}<ArrowRight size={15} /></Link><p className="mt-3 text-[11px] leading-5 text-[#78837D]">Check-in tracks your shift. Work entries track project tasks. They are separate records.</p></aside></section>

        {(error || attendanceError) && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"><span>{error || "Live shift status is unavailable. You can still view your saved work entries."}</span><button type="button" onClick={() => loadTimesheet()} className="inline-flex items-center gap-1.5 self-start font-semibold hover:underline"><RefreshCw size={14} />Try again</button></div>}

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_3px_14px_rgba(26,33,30,0.035)]"><header className="flex flex-col gap-3 border-b border-[#EDF0EE] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">WEEKLY TIMESHEET</p><h2 className="mt-1 text-lg font-bold text-[#1A211E]">Your logged work by day</h2><p className="mt-0.5 text-sm text-[#78837D]">Choose a day to see the project entries recorded for it.</p></div><div className="flex items-center justify-between gap-2 sm:justify-end"><button type="button" onClick={() => moveWeek(-1)} aria-label="Previous week" className="rounded-lg border border-[#D6DDD9] p-2 text-[#56625C] hover:bg-[#F4F8F5]"><ChevronLeft size={17} /></button><div className="min-w-[155px] text-center"><p className="text-sm font-bold text-[#26312B]">{new Date(`${weekStart}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {new Date(`${weekEnd}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p><p className="mt-0.5 text-[11px] text-[#87938B]">{isCurrentWeek ? "This week" : weekOffset < 0 ? `${Math.abs(weekOffset)} ${Math.abs(weekOffset) === 1 ? "week" : "weeks"} ago` : "Selected week"}</p></div><button type="button" onClick={() => moveWeek(1)} disabled={weekOffset >= 0} aria-label="Next week" className="rounded-lg border border-[#D6DDD9] p-2 text-[#56625C] hover:bg-[#F4F8F5] disabled:cursor-not-allowed disabled:opacity-35"><ChevronRight size={17} /></button></div></header>
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-5"><SummaryCard label="Hours logged" value={loading ? "—" : formatDuration(weekSeconds)} note="Selected week" icon={Clock3} tone="bg-[#E8F5ED] text-[#00893D]" /><SummaryCard label="Days with entries" value={loading ? "—" : `${loggedDays} of 7`} note="Days with saved work" icon={CalendarDays} tone="bg-blue-50 text-blue-700" /><SummaryCard label="Awaiting review" value={loading ? "—" : approvalCounts.pending} note="Timesheet entries" icon={FileClock} tone="bg-amber-50 text-amber-700" /><SummaryCard label="Needs attention" value={loading ? "—" : approvalCounts.rejected} note="Returned by manager" icon={XCircle} tone="bg-rose-50 text-rose-700" /></div>
          <div className="grid grid-cols-2 gap-2 border-t border-[#EDF0EE] bg-[#FAFCFB] p-3 sm:grid-cols-4 lg:grid-cols-7 sm:p-4">{week.map((day) => { const daySeconds = dayTotals.get(day.key) || 0; const isToday = day.key === today; const isSelected = day.key === selectedDate; return <button type="button" key={day.key} onClick={() => setSelectedDate(day.key)} aria-pressed={isSelected} className={`rounded-xl border p-3 text-left transition ${isSelected ? "border-[#00893D] bg-[#F1F8F3] ring-2 ring-[#00893D]/10" : "border-[#E8ECE9] bg-white hover:border-[#B9DCC6]"}`}><span className="flex items-center justify-between gap-1"><span className="text-xs font-semibold text-[#56625C]">{day.label}</span>{isToday && <span className="rounded-full bg-[#00893D] px-1.5 py-0.5 text-[9px] font-bold text-white">TODAY</span>}</span><span className="mt-2 block text-xl font-bold tabular-nums text-[#1A211E]">{day.day}</span><span className="mt-2 block text-xs font-semibold tabular-nums text-[#007A36]">{daySeconds ? formatDuration(daySeconds) : "No time"}</span><span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#E9EFEB]"><span className="block h-full rounded-full bg-[#22A05A]" style={{ width: `${weekSeconds ? Math.max(daySeconds ? 5 : 0, daySeconds / Math.max(...[...dayTotals.values(), 1]) * 100) : 0}%` }} /></span></button>; })}</div>

          <section className="border-t border-[#EDF0EE]"><header className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h3 className="font-bold text-[#1A211E]">{selectedDate === today ? "Today" : formatDay(new Date(`${selectedDate}T00:00:00`))}</h3><p className="mt-0.5 text-xs text-[#78837D]">{selectedEntries.length} {selectedEntries.length === 1 ? "work entry" : "work entries"} · {formatDuration(selectedSeconds)} logged</p></div><Link to="/user/time-tracker" className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg bg-[#00893D] px-3 text-xs font-semibold text-white hover:bg-[#006B30]"><FileText size={14} />Log project work</Link></header>
            {loading && !entries.length ? <div className="space-y-3 px-4 pb-4">{[1, 2].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-[#F3F6F4]" />)}</div> : selectedEntries.length ? <div className="divide-y divide-[#EEF1EF] border-t border-[#F0F2F1]">{selectedEntries.map((entry) => <article key={entry.id} className="grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_130px_115px] sm:items-center sm:px-5"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#26312B]">{entry.WorkTitle || "Work entry"}</p><p className="mt-0.5 truncate text-xs text-[#00893D]">{entry.ProjectName || entry.Project?.ProjectName || "Unassigned project"}</p>{entry.WorkDetails && <p className="mt-1 line-clamp-1 text-xs text-[#87938B]">{entry.WorkDetails}</p>}{entry.ManagerApproval === "Rejected" && <p className="mt-2 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-2 text-xs leading-5 text-rose-800"><strong>Manager's reason:</strong> {entry.reviewNote || "No reason was included. Please contact your manager."}</p>}</div><div className="flex items-center gap-2 text-xs tabular-nums text-[#526057]"><Clock3 size={14} className="text-[#89958E]" />{formatTime(entry.WorkStartTime)} – {formatTime(entry.WorkEndTime)}<strong className="ml-auto text-[#344139]">{formatDuration(entry.seconds)}</strong></div><span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass(entry.ManagerApproval || "Pending")}`}>{entry.ManagerApproval || "Pending"}</span></article>)}</div> : <div className="border-t border-[#F0F2F1] px-4 py-8 text-center sm:px-5"><div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F6F4] text-[#78837D]"><FileText size={18} /></div><p className="mt-2 text-sm font-semibold text-[#344139]">No work logged for this day</p><p className="mt-1 text-xs text-[#78837D]">If you worked on a project, add the task and time so it appears in your timesheet.</p><Link to="/user/time-tracker" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#00893D] hover:underline">Add a work entry <ArrowRight size={14} /></Link></div>}</section>
        </section>

        {approvalCounts.rejected > 0 && <Link to="/user/report" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900"><XCircle size={18} className="mt-0.5 shrink-0" /><span className="flex-1"><strong>{approvalCounts.rejected} entry{approvalCounts.rejected === 1 ? " needs" : "ies need"} your attention.</strong> Check the manager review details in your report and follow up before resubmitting.</span><ArrowRight size={16} /></Link>}
        <footer className="flex flex-col justify-between gap-1 px-1 text-xs text-[#78837D] sm:flex-row"><span>Shift time and project work time are separate. Your manager reviews project work entries.</span><span>{refreshing ? "Checking for new entries…" : updatedAt ? `Timesheet updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</span></footer>
      </div>
    </main>
  );
}
