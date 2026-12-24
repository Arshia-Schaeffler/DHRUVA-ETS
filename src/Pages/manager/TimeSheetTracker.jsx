import { useCallback, useEffect, useMemo, useState } from "react";
import { saveAs } from "file-saver";
import {
  Activity, CalendarDays, Check, CheckCheck, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Clock3, Download, FileClock, Filter,
  MessageSquareText, RefreshCw, Search, ShieldCheck, X, XCircle, List,
} from "lucide-react";
import Swal from "sweetalert2";
import axiosInstance from "../../components/common/AxiosInstance";
import TimesheetCalendar from "../../components/common/TimesheetCalendar";

const PAGE_SIZES = [10, 20, 50];
const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const dateOnly = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : localDate(date);
};
const getRows = (payload) => Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.data?.data) ? payload.data.data : [];
const durationSeconds = (value) => {
  if (typeof value === "number") return Math.max(0, Math.round(value * 3600));
  if (typeof value !== "string") return 0;
  const parts = value.split(":").map(Number);
  return parts.some(Number.isNaN) ? 0 : Math.max(0, (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0));
};
const formatDuration = (seconds) => `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}m`;
const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const reviewNote = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";
const approvalTone = (status) => ({ Approved: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]", Pending: "bg-amber-50 text-amber-700 ring-amber-200", Rejected: "bg-rose-50 text-rose-700 ring-rose-200" })[status] || "bg-slate-50 text-slate-600 ring-slate-200";

function Metric({ label, value, note, icon: Icon, tone }) {
  return <article className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-[#68756E]">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">{value}</p><p className="mt-0.5 text-xs text-[#8A9690]">{note}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></span></div></article>;
}

export default function TimeSheetTracker() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [tab, setTab] = useState("Pending");
  const [workView, setWorkView] = useState("list");
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [busyId, setBusyId] = useState(null);

  const loadEntries = useCallback(async (background = false) => {
    if (background) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await axiosInstance.get("/empTimesheet/get-allEmpTimesheetData");
      const rows = getRows(response.data).map((entry, index) => {
        const employeeId = entry.EmpId ?? entry.EmpID ?? entry.resourceId ?? entry.Employee?.EmpId ?? entry.Employee?.EmpID ?? "";
        const employeeName = entry.EmployeeName || [entry.Employee?.FirstName, entry.Employee?.LastName].filter(Boolean).join(" ") || [entry.User?.FirstName, entry.User?.LastName].filter(Boolean).join(" ") || `Employee ${employeeId}`;
        return {
          ...entry,
          WorkDate: dateOnly(entry.WorkDate),
          EmployeeId: String(employeeId),
          EmployeeName: employeeName,
          ProjectName: entry.ProjectName || entry.Project?.ProjectName || "Unassigned",
          ManagerApproval: entry.ManagerApproval || "Pending",
          seconds: durationSeconds(entry.TotalTimeSpent ?? entry.Duration),
          id: entry.TimeSheetId ?? entry.DetailId ?? `${employeeId}-${entry.WorkDate}-${index}`,
          reviewNote: reviewNote(entry),
        };
      });
      setEntries(rows);
      setUpdatedAt(new Date());
      return rows;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Team timesheets could not be loaded. Please try again.");
      return null;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") loadEntries(true);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loadEntries]);

  const projectOptions = useMemo(() => [...new Set(entries.map((entry) => entry.ProjectName).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [entries]);
  const pendingCount = entries.filter((entry) => entry.ManagerApproval === "Pending").length;
  const approvedCount = entries.filter((entry) => entry.ManagerApproval === "Approved").length;
  const rejectedCount = entries.filter((entry) => entry.ManagerApproval === "Rejected").length;
  const pendingHours = entries.filter((entry) => entry.ManagerApproval === "Pending").reduce((sum, entry) => sum + entry.seconds, 0);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesTab = tab === "All" || entry.ManagerApproval === tab;
      const matchesSearch = !needle || [entry.EmployeeName, entry.EmployeeId, entry.ProjectName, entry.WorkTitle, entry.WorkDetails, entry.TaskStatus].some((value) => String(value || "").toLowerCase().includes(needle));
      return matchesTab && matchesSearch && (!project || entry.ProjectName === project) && (!fromDate || entry.WorkDate >= fromDate) && (!toDate || entry.WorkDate <= toDate);
    }).sort((a, b) => b.WorkDate.localeCompare(a.WorkDate) || String(a.EmployeeName).localeCompare(String(b.EmployeeName)));
  }, [entries, tab, query, project, fromDate, toDate]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(project)) + Number(Boolean(fromDate)) + Number(Boolean(toDate));

  const review = async (entry, approvalStatus) => {
    let rejectionReason = "";
    if (approvalStatus === "Rejected") {
      const result = await Swal.fire({
        title: "Return this timesheet?",
        text: "Give the employee a clear reason and what to correct. They will see this on their work entry.",
        input: "textarea",
        inputLabel: "Reason for returning this entry",
        inputPlaceholder: "For example: Please correct the end time; it overlaps with your other entry.",
        inputAttributes: { maxlength: 1000, "aria-label": "Reason for returning this timesheet entry" },
        inputValidator: (value) => !value?.trim() ? "Add a reason so the employee knows what to fix." : value.trim().length < 8 ? "Please give a little more detail (at least 8 characters)." : undefined,
        showCancelButton: true,
        confirmButtonText: "Return with reason",
        cancelButtonText: "Keep entry pending",
        confirmButtonColor: "#B42332",
        cancelButtonColor: "#87938B",
      });
      if (!result.isConfirmed) return;
      rejectionReason = result.value.trim();
    } else {
      const result = await Swal.fire({ title: "Approve this work entry?", text: `${entry.EmployeeName} · ${entry.ProjectName} · ${formatDuration(entry.seconds)}`, icon: "question", showCancelButton: true, confirmButtonText: "Approve entry", confirmButtonColor: "#00893D" });
      if (!result.isConfirmed) return;
    }

    setBusyId(entry.id);
    try {
      await axiosInstance.put(`/empTimesheet/manager/approve-timesheet/${entry.TimeSheetId ?? entry.id}`, {
        approvalStatus,
        ...(approvalStatus === "Rejected" ? { rejectionReason, ManagerComment: rejectionReason } : {}),
      });
      setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, ManagerApproval: approvalStatus, reviewNote: rejectionReason, RejectionReason: rejectionReason, ManagerComment: rejectionReason } : item));
      const refreshedRows = await loadEntries(true);
      const refreshedEntry = refreshedRows?.find((item) => String(item.TimeSheetId ?? item.id) === String(entry.TimeSheetId ?? entry.id));
      const notePersisted = refreshedEntry?.reviewNote?.trim() === rejectionReason;
      await Swal.fire({ title: approvalStatus === "Approved" ? "Entry approved" : "Entry returned", text: approvalStatus === "Approved" ? `${entry.EmployeeName}'s timesheet entry was approved.` : notePersisted ? "The employee can see the reason on their timesheet." : "The status was saved, but the server did not return the review reason. The backend must save and return it for the employee to see it.", icon: approvalStatus === "Rejected" && !notePersisted ? "warning" : "success", confirmButtonColor: "#00893D" });
    } catch (requestError) {
      await Swal.fire({ title: "Review could not be saved", text: requestError.response?.data?.message || "Please refresh and try again.", icon: "error", confirmButtonColor: "#00893D" });
    } finally {
      setBusyId(null);
    }
  };

  const clearFilters = () => { setProject(""); setFromDate(""); setToDate(""); setQuery(""); setPage(1); };
  const exportCsv = () => {
    const headers = ["Date", "Employee", "Employee ID", "Project", "Work title", "Work details", "Start", "End", "Duration", "Task status", "Manager approval", "Review reason"];
    const rows = filtered.map((entry) => [entry.WorkDate, entry.EmployeeName, entry.EmployeeId, entry.ProjectName, entry.WorkTitle, entry.WorkDetails, entry.WorkStartTime, entry.WorkEndTime, formatDuration(entry.seconds), entry.TaskStatus, entry.ManagerApproval, entry.reviewNote]);
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    saveAs(new Blob(["\ufeff", [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }), "team-timesheet-review.csv");
  };

  const tabs = ["Pending", "Approved", "Rejected", "All"];
  const inputClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#26312B] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">TEAM OPERATIONS</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">Timesheet review</h1><p className="mt-1 max-w-2xl text-sm text-[#64716A]">Review project work, approve accurate entries, and return anything that needs a correction with a clear reason.</p><p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#87938B]"><span className={`h-2 w-2 rounded-full ${refreshing ? "animate-pulse bg-amber-500" : "bg-[#20A05A]"}`} />{updatedAt ? `Auto-refresh every minute · Updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Loading team entries…"}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={exportCsv} disabled={loading || !filtered.length} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:text-[#007A36] disabled:opacity-45"><Download size={15} />Export CSV</button><button type="button" onClick={() => loadEntries()} disabled={loading || refreshing} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><RefreshCw size={15} className={loading || refreshing ? "animate-spin" : ""} />Refresh</button></div></header>

        <aside className="flex gap-3 rounded-xl border border-[#DDE9E1] bg-[#F7FAF8] p-4 text-sm text-[#536159]"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#00893D]" /><p><strong className="text-[#26312B]">Review fairly:</strong> check the date, project, time and work details. If returning an entry, give a specific reason and tell the employee what to correct. Their status and review note appear in the employee timesheet.</p></aside>
        {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button type="button" onClick={() => loadEntries()} className="self-start font-semibold hover:underline">Try again</button></div>}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Needs your review" value={loading ? "—" : pendingCount} note={`${formatDuration(pendingHours)} awaiting a decision`} icon={FileClock} tone="bg-amber-50 text-amber-700" /><Metric label="Approved entries" value={loading ? "—" : approvedCount} note="All loaded team records" icon={CheckCheck} tone="bg-[#E8F5ED] text-[#00893D]" /><Metric label="Returned for updates" value={loading ? "—" : rejectedCount} note="Employee can view your reason" icon={XCircle} tone="bg-rose-50 text-rose-700" /><Metric label="Total work entries" value={loading ? "—" : entries.length} note="Across your available team data" icon={Activity} tone="bg-blue-50 text-blue-700" /></section>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_3px_14px_rgba(26,33,30,0.035)]"><div className="border-b border-[#EDF0EE] px-4 pt-4 sm:px-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-bold text-[#1A211E]">Team work entries</h2><p className="mt-0.5 text-sm text-[#78837D]">Open a status tab to work through the review queue.</p></div><div className="flex flex-wrap items-center gap-2"><div className="flex h-10 rounded-xl bg-[#F3F6F4] p-1" role="group" aria-label="Timesheet view"><button type="button" onClick={() => setWorkView("list")} aria-pressed={workView === "list"} className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${workView === "list" ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E]"}`}><List size={14} />List</button><button type="button" onClick={() => setWorkView("calendar")} aria-pressed={workView === "calendar"} className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${workView === "calendar" ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E]"}`}><CalendarDays size={14} />Calendar</button></div><div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F6F4] p-1">{tabs.map((item) => { const count = item === "Pending" ? pendingCount : item === "Approved" ? approvedCount : item === "Rejected" ? rejectedCount : entries.length; return <button type="button" key={item} onClick={() => { setTab(item); setPage(1); }} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${tab === item ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E] hover:text-[#26312B]"}`}>{item}<span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${tab === item ? "bg-[#E8F5ED] text-[#007A36]" : "bg-white/70 text-[#7C8780]"}`}>{count}</span></button>; })}</div></div></div>
          <div className="mt-4 flex flex-col gap-2 pb-4 sm:flex-row"><label className="relative min-w-0 flex-1"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search employee, project or task" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-3 text-sm outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D]" /></label><button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><Filter size={15} />Filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button><span className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F7F9F8] px-3 text-xs font-medium text-[#78837D]"><CalendarDays size={15} />{filtered.length} entries</span></div>
          {filtersOpen && <div className="grid gap-3 border-t border-[#EDF0EE] bg-[#FAFCFB] p-4 sm:grid-cols-3"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Project<select value={project} onChange={(event) => { setProject(event.target.value); setPage(1); }} className={inputClass}><option value="">All projects</option>{projectOptions.map((name) => <option key={name}>{name}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">From date<input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} className={inputClass} /></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">To date<input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} className={inputClass} /></label><div className="flex items-end sm:col-span-3"><button type="button" onClick={clearFilters} disabled={!activeFilters && !query} className="text-xs font-semibold text-[#00893D] hover:underline disabled:opacity-40">Clear filters</button><span className="ml-auto text-xs text-[#87938B]">Showing {filtered.length} {filtered.length === 1 ? "entry" : "entries"}</span></div></div>}</div>

          {loading && !entries.length ? <div className="space-y-3 p-4">{[1, 2, 3, 4].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[#F3F6F4]" />)}</div> : workView === "calendar" ? <div className="p-4 sm:p-5"><TimesheetCalendar entries={filtered} manager onReview={review} /></div> : !filtered.length ? <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><Check size={20} /></span><p className="mt-3 font-semibold text-[#26312B]">{entries.length ? `No ${tab.toLowerCase()} entries match` : "No team timesheets available"}</p><p className="mt-1 text-sm text-[#78837D]">{entries.length ? "Try another tab or clear your filters." : "New employee work entries will appear here when the team timesheet endpoint returns them."}</p>{entries.length > 0 && <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button>}</div> : <><div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-left"><thead className="bg-[#F7F9F8] text-[11px] font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Project &amp; work</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Task status</th><th className="px-4 py-3">Manager review</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{pageRows.map((entry) => <tr key={entry.id} className="align-top hover:bg-[#FAFCFB]"><td className="whitespace-nowrap px-4 py-3.5 text-sm text-[#526057]">{formatDate(entry.WorkDate)}</td><td className="px-4 py-3.5"><p className="whitespace-nowrap text-sm font-semibold text-[#26312B]">{entry.EmployeeName}</p><p className="mt-0.5 text-xs text-[#87938B]">ID {entry.EmployeeId || "—"}</p></td><td className="max-w-[280px] px-4 py-3.5"><p className="truncate text-sm font-semibold text-[#344139]" title={entry.WorkTitle}>{entry.WorkTitle || "Work entry"}</p><p className="mt-0.5 truncate text-xs text-[#00893D]">{entry.ProjectName}</p>{entry.WorkDetails && <p className="mt-1 line-clamp-2 text-xs text-[#87938B]" title={entry.WorkDetails}>{entry.WorkDetails}</p>}{entry.reviewNote && <div className="mt-2 flex gap-1.5 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-2 text-xs text-rose-800"><MessageSquareText size={13} className="mt-0.5 shrink-0" /><span><strong>Previous review:</strong> {entry.reviewNote}</span></div>}</td><td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-[#526057]">{entry.WorkStartTime ? String(entry.WorkStartTime).slice(0, 5) : "—"} – {entry.WorkEndTime ? String(entry.WorkEndTime).slice(0, 5) : "—"}</td><td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold tabular-nums text-[#26312B]">{formatDuration(entry.seconds)}</td><td className="px-4 py-3.5 text-sm text-[#526057]">{entry.TaskStatus || "—"}</td><td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${approvalTone(entry.ManagerApproval)}`}>{entry.ManagerApproval}</span></td><td className="px-4 py-3.5 text-right">{entry.ManagerApproval === "Pending" ? <div className="flex justify-end gap-1.5"><button type="button" onClick={() => review(entry, "Approved")} disabled={busyId === entry.id} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#BFE2CB] bg-[#F3F9F5] px-2.5 text-xs font-semibold text-[#007A36] transition hover:bg-[#E5F3E9] disabled:opacity-50">{busyId === entry.id ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}Approve</button><button type="button" onClick={() => review(entry, "Rejected")} disabled={busyId === entry.id} className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"><X size={13} />Return</button></div> : <span className="text-xs text-[#87938B]">Reviewed</span>}</td></tr>)}</tbody></table></div>
            <footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size}>{size}</option>)}</select><span>{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer></>}
        </section>
        <footer className="flex justify-between gap-3 px-1 text-xs text-[#78837D]"><span>Approve only after checking the project, work description and logged time.</span><span>{refreshing ? "Checking for new entries…" : `${entries.length} total entries loaded`}</span></footer>
      </div>
    </main>
  );
}
