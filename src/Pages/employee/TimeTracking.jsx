import { useCallback, useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CalendarDays, Check, CheckCircle2, CircleHelp, Clock3, Coffee, Download, FileClock, LoaderCircle, Plus, Search, Timer, X, List } from "lucide-react";
import Swal from "sweetalert2";
import axiosInstance from "../../components/common/AxiosInstance";
import useAuth from "../../hooks/useAuth";
import useAttendance from "../../hooks/useAttendance";
import TimesheetCalendar from "../../components/common/TimesheetCalendar";

const localDate = (date = new Date()) => {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
};
const timeSeconds = (value) => {
  if (!/^\d{2}:\d{2}$/.test(value || "")) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return null;
  return hours * 3600 + minutes * 60;
};
const entrySeconds = (entry) => {
  if (entry.TotalTimeSpent) {
    const [hours = 0, minutes = 0, seconds = 0] = String(entry.TotalTimeSpent).split(":").map(Number);
    return hours * 3600 + minutes * 60 + seconds;
  }
  return Math.max(0, (timeSeconds(String(entry.WorkEndTime || "").slice(0, 5)) || 0) - (timeSeconds(String(entry.WorkStartTime || "").slice(0, 5)) || 0));
};
const durationLabel = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(safe / 3600)).padStart(2, "0")}:${String(Math.floor((safe % 3600) / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
};
const niceDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
};
const approvalStyles = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Approved: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};
const getReviewNote = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";

const TimeTracking = () => {
  const { auth } = useAuth();
  const { attendance, loading: attendanceLoading, saving: attendanceSaving, error: attendanceError, perform: attendanceAction } = useAttendance(Boolean(auth?.empId));
  const [now, setNow] = useState(new Date());
  const [entries, setEntries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [workView, setWorkView] = useState("list");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ ProjectId: "", WorkTitle: "", WorkDetails: "", WorkDate: localDate(), WorkStartTime: "09:00", WorkEndTime: "10:00", TaskStatus: "Completed" });
  const [formError, setFormError] = useState("");

  const refreshEntries = useCallback(async () => {
    const response = await axiosInstance.get("/empTimesheet/get-timesheets");
    setEntries(Array.isArray(response.data?.data) ? response.data.data : []);
  }, []);

  const loadPage = useCallback(async () => {
    if (!auth?.empId) return;
    setLoading(true);
    setError("");
    try {
      const [entryResponse, projectResponse] = await Promise.all([
        axiosInstance.get("/empTimesheet/get-timesheets"),
        axiosInstance.get("/project/get-projects-by-user-id"),
      ]);
      setEntries(Array.isArray(entryResponse.data?.data) ? entryResponse.data.data : []);
      setProjects(Array.isArray(projectResponse.data) ? projectResponse.data : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Time tracking could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [auth?.empId]);

  useEffect(() => { loadPage(); }, [loadPage]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isActive = Boolean(attendance?.CheckInAt && !attendance?.CheckOutAt);
  const isOnBreak = Boolean(attendance?.BreakStartedAt);
  const breakSeconds = Number(attendance?.TotalBreakSeconds || 0) + (isOnBreak ? Math.max(0, Math.floor((now.getTime() - new Date(attendance.BreakStartedAt).getTime()) / 1000)) : 0);
  const liveWorkSeconds = isActive && attendance?.CheckInAt
    ? Math.max(0, Math.floor((now.getTime() - new Date(attendance.CheckInAt).getTime()) / 1000) - breakSeconds)
    : Number(attendance?.WorkedSeconds || 0);

  const today = localDate();
  const todayEntries = entries.filter((entry) => String(entry.WorkDate).slice(0, 10) === today);
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  dayStart.setDate(dayStart.getDate() - ((dayStart.getDay() + 6) % 7));
  const weekStart = localDate(dayStart);
  const weekEntries = entries.filter((entry) => String(entry.WorkDate).slice(0, 10) >= weekStart && String(entry.WorkDate).slice(0, 10) <= today);
  const todayLoggedSeconds = todayEntries.reduce((sum, entry) => sum + entrySeconds(entry), 0);
  const weekLoggedSeconds = weekEntries.reduce((sum, entry) => sum + entrySeconds(entry), 0);
  const pendingCount = entries.filter((entry) => entry.ManagerApproval === "Pending").length;

  const visibleEntries = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...entries].filter((entry) => {
      const matchesQuery = !needle || [entry.WorkTitle, entry.WorkDetails, entry.ProjectName, entry.TaskStatus, entry.ManagerApproval].some((value) => String(value || "").toLowerCase().includes(needle));
      return matchesQuery && (filter === "All" || entry.ManagerApproval === filter);
    }).sort((a, b) => String(b.WorkDate).localeCompare(String(a.WorkDate)) || Number(b.TimeSheetId) - Number(a.TimeSheetId));
  }, [entries, filter, query]);

  const checkOut = async () => {
    const result = await Swal.fire({ title: "End today’s shift?", text: `Tracked work: ${durationLabel(liveWorkSeconds)}. ${isOnBreak ? "Your active break will end too." : ""}`, icon: "question", showCancelButton: true, confirmButtonColor: "#00893D", confirmButtonText: "Check out" });
    if (!result.isConfirmed) return;
    try { await attendanceAction("checkOut"); }
    catch (actionError) { await Swal.fire({ title: "Could not check out", text: actionError.message, icon: "error", confirmButtonColor: "#00893D" }); }
  };

  const toggleAttendance = async () => {
    if (isActive) return checkOut();
    try { await attendanceAction("checkIn"); }
    catch (actionError) { await Swal.fire({ title: "Could not check in", text: actionError.message, icon: "error", confirmButtonColor: "#00893D" }); }
  };

  const toggleBreak = async () => {
    try { await attendanceAction(isOnBreak ? "endBreak" : "startBreak"); }
    catch (actionError) { await Swal.fire({ title: "Break could not be updated", text: actionError.message, icon: "error", confirmButtonColor: "#00893D" }); }
  };

  const openNewEntry = (date = today) => {
    setForm({ ProjectId: projects.length === 1 ? String(projects[0].ProjectId) : "", WorkTitle: "", WorkDetails: "", WorkDate: date <= today ? date : today, WorkStartTime: "09:00", WorkEndTime: "10:00", TaskStatus: "Completed" });
    setFormError("");
    setFormOpen(true);
  };

  const saveEntry = async (event) => {
    event.preventDefault();
    setFormError("");
    const start = timeSeconds(form.WorkStartTime);
    const end = timeSeconds(form.WorkEndTime);
    if (!form.ProjectId) return setFormError("Choose a project assigned to you.");
    if (!form.WorkTitle.trim()) return setFormError("Add a short, clear work title.");
    if (form.WorkTitle.trim().length > 255) return setFormError("Keep the work title under 256 characters.");
    if (!form.WorkDate || form.WorkDate > today) return setFormError("Choose today or an earlier work date.");
    if (start === null || end === null || end <= start) return setFormError("End time must be later than start time.");
    setSaving(true);
    try {
      await axiosInstance.post("/empTimesheet/create-empTimeSheet", { ...form, ProjectId: Number(form.ProjectId), WorkTitle: form.WorkTitle.trim(), WorkDetails: form.WorkDetails.trim(), WorkStartTime: `${form.WorkStartTime}:00`, WorkEndTime: `${form.WorkEndTime}:00` });
      await refreshEntries();
      setFormOpen(false);
      await Swal.fire({ title: "Work saved", text: "Your entry is saved and waiting for manager review.", icon: "success", confirmButtonColor: "#00893D" });
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || "The work entry could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const cells = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const content = [["Date", "Project", "Work", "Duration", "Task status", "Manager approval"], ...visibleEntries.map((entry) => [entry.WorkDate, entry.ProjectName, entry.WorkTitle, durationLabel(entrySeconds(entry)), entry.TaskStatus, entry.ManagerApproval])].map((row) => row.map(cells).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-timesheet.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1320px] space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">PEOPLE &amp; TIME</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">Time tracking</h1><p className="mt-1 max-w-2xl text-sm text-[#64716A]">Track your shift, take breaks, and record the project work you completed.</p></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={loadPage} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><LoaderCircle size={15} className={loading ? "animate-spin" : "hidden"} /> Refresh</button><button type="button" onClick={openNewEntry} disabled={!projects.length} title={!projects.length ? "You need an active project assignment to log work" : "Add a project work entry"} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-50"><Plus size={16} /> Log project work</button></div>
        </header>

        <aside className="flex gap-3 rounded-xl border border-[#DDE9E1] bg-[#F7FAF8] p-4 text-sm text-[#536159]"><CircleHelp size={18} className="mt-0.5 shrink-0 text-[#00893D]" /><p><strong className="text-[#26312B]">Two useful records:</strong> Check-in/out records your attendance shift. A work log records the project, task, and time you spent; your manager reviews each work log.</p></aside>

        {(error || attendanceError) && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error || attendanceError}</div>}
        {entries.filter((entry) => entry.ManagerApproval === "Rejected").map((entry) => <aside key={`review-${entry.TimeSheetId}`} className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"><X size={17} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Manager returned “{entry.WorkTitle || "this work entry"}”</p><p className="mt-1 leading-5">{getReviewNote(entry) || "No reason was included. Please contact your manager before changing this entry."}</p></div></aside>)}

        <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <article className="overflow-hidden rounded-2xl border border-[#DCE7DF] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.045)]"><div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-[#00893D]"><Timer size={23} /></span><div><p className="text-xs font-bold uppercase tracking-wide text-[#78837D]">Today’s shift · {niceDate(today)}</p><p className="mt-1 font-mono text-3xl font-bold tracking-tight text-[#1A211E] sm:text-4xl">{attendanceLoading ? "--:--:--" : durationLabel(liveWorkSeconds)}</p><p className="mt-1 text-sm text-[#68756E]">{attendance?.CheckInAt ? `Checked in at ${new Date(attendance.CheckInAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Your work timer starts when you check in."}{isOnBreak ? " · Break time is excluded" : ""}</p></div></div><div className="flex flex-wrap gap-2"><button type="button" onClick={toggleAttendance} disabled={attendanceLoading || attendanceSaving || Boolean(attendance?.CheckOutAt)} className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? "bg-amber-500 hover:bg-amber-600" : "bg-[#00893D] hover:bg-[#006B30]"}`}>{attendanceSaving ? <LoaderCircle size={16} className="animate-spin" /> : isActive ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}{attendanceSaving ? "Saving…" : attendance?.CheckOutAt ? "Shift complete" : isActive ? "Check out" : "Check in"}</button>{isActive && <button type="button" onClick={toggleBreak} disabled={attendanceSaving} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-4 text-sm font-semibold text-[#526057] hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><Coffee size={16} />{isOnBreak ? "End break" : "Start break"}</button>}</div></div><div className="grid grid-cols-2 divide-x divide-[#E9EEEB] border-t border-[#EDF0EE] bg-[#FAFCFB] text-sm"><div className="px-5 py-3.5 sm:px-6"><p className="text-xs text-[#87938B]">Status</p><p className={`mt-1 font-semibold ${attendance?.CheckOutAt ? "text-[#64716A]" : isOnBreak ? "text-amber-700" : isActive ? "text-[#007A36]" : "text-[#64716A]"}`}>{attendanceLoading ? "Loading…" : attendance?.CheckOutAt ? "Checked out" : isOnBreak ? "On break" : isActive ? "Working" : "Not checked in"}</p></div><div className="px-5 py-3.5 sm:px-6"><p className="text-xs text-[#87938B]">Break today</p><p className="mt-1 font-semibold text-[#344139]">{durationLabel(breakSeconds)}</p></div></div></article>
          <div className="grid grid-cols-2 gap-3"><Metric label="Project time today" value={durationLabel(todayLoggedSeconds)} detail={`${todayEntries.length} ${todayEntries.length === 1 ? "entry" : "entries"}`} icon={CalendarDays} tone="green" /><Metric label="Project time this week" value={durationLabel(weekLoggedSeconds)} detail="Since Monday" icon={BriefcaseBusiness} tone="blue" /><Metric label="Awaiting manager" value={pendingCount} detail="Work log entries" icon={FileClock} tone="amber" /><Metric label="Work-log approval" value={entries.filter((entry) => entry.ManagerApproval === "Approved").length} detail="Approved entries" icon={Check} tone="green" /></div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.045)]"><header className="flex flex-col gap-3 border-b border-[#EDF0EE] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="text-lg font-bold text-[#1A211E]">Project work log</h2><p className="mt-0.5 text-sm text-[#78837D]">Write down what you worked on and how long it took.</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="flex h-10 rounded-xl bg-[#F3F6F4] p-1" role="group" aria-label="Work log view"><button type="button" onClick={() => setWorkView("list")} aria-pressed={workView === "list"} className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${workView === "list" ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E]"}`}><List size={14} />List</button><button type="button" onClick={() => setWorkView("calendar")} aria-pressed={workView === "calendar"} className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${workView === "calendar" ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E]"}`}><CalendarDays size={14} />Calendar</button></div><label className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search work" aria-label="Search work entries" className="h-10 w-full rounded-xl border border-[#D6DDD9] pl-9 pr-3 text-sm outline-none focus:border-[#00893D] sm:w-48" /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter approval status" className="h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#526057] outline-none focus:border-[#00893D]"><option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option></select><button type="button" onClick={exportCsv} disabled={!visibleEntries.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D6DDD9] px-3 text-sm font-semibold text-[#56625C] hover:text-[#007A36] disabled:opacity-50"><Download size={15} />Export</button></div></header>
          {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map((row) => <div key={row} className="h-14 animate-pulse rounded-xl bg-[#F3F6F4]" />)}</div> : workView === "calendar" ? <div className="p-4 sm:p-5"><TimesheetCalendar entries={visibleEntries} onDateSelect={openNewEntry} /></div> : !visibleEntries.length ? <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><FileClock size={20} /></span><p className="mt-3 font-semibold text-[#26312B]">{query || filter !== "All" ? "No entries match your search" : "No project work logged yet"}</p><p className="mt-1 text-sm text-[#78837D]">{query || filter !== "All" ? "Change the search or approval filter." : projects.length ? "Add your first work entry to start your timesheet." : "You don’t have an active project assignment yet."}</p>{!query && filter === "All" && projects.length > 0 && <button type="button" onClick={openNewEntry} className="mt-4 text-sm font-semibold text-[#00893D] hover:underline">Log project work</button>}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-5 py-3.5">Date</th><th className="px-4 py-3.5">Project &amp; work</th><th className="px-4 py-3.5">Duration</th><th className="px-4 py-3.5">Task status</th><th className="px-4 py-3.5">Manager review</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{visibleEntries.map((entry) => <tr key={entry.TimeSheetId} className="align-top hover:bg-[#FAFCFB]"><td className="whitespace-nowrap px-5 py-4 text-sm text-[#526057]">{niceDate(entry.WorkDate)}</td><td className="px-4 py-4"><p className="text-sm font-semibold text-[#26312B]">{entry.WorkTitle || "Work entry"}</p><p className="mt-0.5 text-xs font-medium text-[#00893D]">{entry.ProjectName || "Project"}</p>{entry.WorkDetails && <p className="mt-1 max-w-lg text-xs text-[#78837D]">{entry.WorkDetails}</p>}</td><td className="whitespace-nowrap px-4 py-4 font-mono text-sm font-semibold tabular-nums text-[#344139]">{durationLabel(entrySeconds(entry))}</td><td className="px-4 py-4 text-sm text-[#526057]">{entry.TaskStatus || "Completed"}</td><td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${approvalStyles[entry.ManagerApproval] || approvalStyles.Pending}`}>{entry.ManagerApproval || "Pending"}</span></td></tr>)}</tbody></table></div>}</section>
      </div>

      {formOpen && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#17201C]/50 p-3 backdrop-blur-[3px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="work-form-title" className="flex max-h-[min(94vh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]"><header className="flex items-start justify-between border-b border-[#E8ECE9] bg-[#FAFCFB] px-5 py-4 sm:px-6"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">PROJECT WORK LOG</p><h2 id="work-form-title" className="mt-1 text-lg font-bold text-[#1A211E]">What did you work on?</h2><p className="mt-0.5 text-xs text-[#78837D]">Choose the project and enter the time spent on one task.</p></div><button type="button" onClick={() => setFormOpen(false)} disabled={saving} aria-label="Close work entry form" className="rounded-xl p-2 text-[#65726B] hover:bg-[#EEF2F0] disabled:opacity-40"><X size={19} /></button></header><form onSubmit={saveEntry} className="overflow-y-auto p-4 sm:p-6"><div className="grid gap-4 sm:grid-cols-2"><Field label="Project"><select value={form.ProjectId} onChange={(event) => setForm({ ...form, ProjectId: event.target.value })} className={inputClass}><option value="">Choose a project</option>{projects.map((project) => <option key={project.ProjectId} value={project.ProjectId}>{project.ProjectName}</option>)}</select></Field><Field label="Work date"><input type="date" max={today} value={form.WorkDate} onChange={(event) => setForm({ ...form, WorkDate: event.target.value })} className={inputClass} /></Field><Field label="Work title"><input maxLength={255} value={form.WorkTitle} onChange={(event) => setForm({ ...form, WorkTitle: event.target.value })} placeholder="For example: Fix login validation" className={inputClass} /></Field><Field label="Task status"><select value={form.TaskStatus} onChange={(event) => setForm({ ...form, TaskStatus: event.target.value })} className={inputClass}><option>Completed</option><option>In Progress</option><option>Pending</option></select></Field><Field label="Start time"><input type="time" value={form.WorkStartTime} onChange={(event) => setForm({ ...form, WorkStartTime: event.target.value })} className={inputClass} /></Field><Field label="End time"><input type="time" value={form.WorkEndTime} onChange={(event) => setForm({ ...form, WorkEndTime: event.target.value })} className={inputClass} /></Field><div className="sm:col-span-2"><Field label="What changed or got done?"><textarea maxLength={5000} rows={4} value={form.WorkDetails} onChange={(event) => setForm({ ...form, WorkDetails: event.target.value })} placeholder="Add enough detail for your manager to review this work." className={`${inputClass} h-auto min-h-24 resize-y py-3`} /></Field></div></div>{formError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{formError}</p>}<p className="mt-3 text-xs text-[#78837D]">Entries are sent for manager approval after saving.</p><footer className="mt-5 flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setFormOpen(false)} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white hover:bg-[#006B30] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? "Saving…" : "Save work entry"}</button></footer></form></section></div>}
    </main>
  );
};

const inputClass = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
const Field = ({ label, children }) => <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-[#56625C]">{label}{children}</label>;
const Metric = ({ label, value, detail, icon: Icon, tone }) => {
  const tones = { green: "bg-[#E8F5ED] text-[#00893D]", blue: "bg-blue-50 text-blue-700", amber: "bg-amber-50 text-amber-700" };
  return <article className="rounded-2xl border border-[#E5EAE7] bg-white p-3.5 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-medium text-[#78837D]">{label}</p><p className="mt-1 truncate font-mono text-xl font-bold tabular-nums text-[#1A211E] sm:text-2xl">{value}</p><p className="mt-1 text-[11px] text-[#87938B]">{detail}</p></div><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={16} /></span></div></article>;
};

export default TimeTracking;
