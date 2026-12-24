import { useCallback, useEffect, useMemo, useState } from "react";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Activity, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Clock3, Download, FileClock,
  FileSpreadsheet, FileText, Filter, RefreshCw, Search, Timer, X,
} from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const PAGE_SIZES = [10, 20, 50];
const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const dateOnly = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : localDate(parsed);
};
const initialRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return { startDate: localDate(start), endDate: localDate(end) };
};
const durationSeconds = (value) => {
  if (typeof value === "number") return Math.max(0, Math.round(value * 3600));
  if (typeof value !== "string" || !value.trim()) return 0;
  const parts = value.trim().split(":").map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 1) return Math.max(0, Math.round(parts[0] * 3600));
  return Math.max(0, (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0));
};
const formatDuration = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(safe / 3600)}h ${String(Math.floor((safe % 3600) / 60)).padStart(2, "0")}m`;
};
const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const formatTime = (value) => value ? String(value).slice(0, 5) : "—";
const displayStatus = (value, fallback = "Pending") => String(value || fallback).trim();
const getReviewNote = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";
const approvalTone = (value) => ({ Approved: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]", Rejected: "bg-rose-50 text-rose-700 ring-rose-200", Pending: "bg-amber-50 text-amber-700 ring-amber-200" })[value] || "bg-slate-50 text-slate-600 ring-slate-200";
const taskTone = (value) => ({ Completed: "bg-[#E8F5ED] text-[#007A36]", "In Progress": "bg-blue-50 text-blue-700", Pending: "bg-amber-50 text-amber-700" })[value] || "bg-slate-50 text-slate-600";

function Metric({ label, value, detail, icon: Icon, tone }) {
  return <article className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-[#68756E]">{label}</p><p className="mt-1 truncate text-2xl font-bold tracking-tight text-[#1A211E]">{value}</p><p className="mt-0.5 text-xs text-[#8A9690]">{detail}</p></div><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></span></div></article>;
}

export default function EmployeeReport() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [range, setRange] = useState(initialRange);
  const [preset, setPreset] = useState("30days");
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [approval, setApproval] = useState("");
  const [taskStatus, setTaskStatus] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState({ field: "WorkDate", direction: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [exporting, setExporting] = useState("");

  const loadReport = useCallback(async ({ background = false } = {}) => {
    if (background) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await axiosInstance.get("/empTimesheet/get-timesheets");
      const payload = response.data;
      const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
      setRecords(rows.map((entry, index) => ({
        ...entry,
        WorkDate: dateOnly(entry.WorkDate),
        ProjectName: entry.ProjectName || entry.Project?.ProjectName || "Unassigned",
        WorkTitle: entry.WorkTitle || "Work entry",
        WorkDetails: entry.WorkDetails || "",
        TaskStatus: displayStatus(entry.TaskStatus, "Completed"),
        ManagerApproval: displayStatus(entry.ManagerApproval),
        reviewNote: getReviewNote(entry),
        seconds: durationSeconds(entry.TotalTimeSpent ?? entry.Duration),
        rowId: entry.TimeSheetId ?? entry.DetailId ?? `${entry.WorkDate || "date"}-${entry.WorkStartTime || index}-${index}`,
      })));
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your timesheet report could not be loaded. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") loadReport({ background: true });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loadReport]);

  const projectOptions = useMemo(() => [...new Set(records.map((row) => row.ProjectName).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [records]);
  const filteredRecords = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((row) => {
      const inRange = (!range.startDate || row.WorkDate >= range.startDate) && (!range.endDate || row.WorkDate <= range.endDate);
      const matchesSearch = !needle || [row.ProjectName, row.WorkTitle, row.WorkDetails, row.TaskStatus, row.ManagerApproval].some((value) => String(value || "").toLowerCase().includes(needle));
      return inRange && matchesSearch && (!project || row.ProjectName === project) && (!approval || row.ManagerApproval.toLowerCase() === approval.toLowerCase()) && (!taskStatus || row.TaskStatus.toLowerCase() === taskStatus.toLowerCase());
    }).sort((a, b) => {
      const first = String(a[sort.field] ?? "").toLowerCase();
      const second = String(b[sort.field] ?? "").toLowerCase();
      return first.localeCompare(second, undefined, { numeric: true }) * (sort.direction === "asc" ? 1 : -1);
    });
  }, [records, range, query, project, approval, taskStatus, sort]);

  const summary = useMemo(() => ({
    seconds: filteredRecords.reduce((sum, row) => sum + row.seconds, 0),
    approved: filteredRecords.filter((row) => row.ManagerApproval === "Approved").length,
    pending: filteredRecords.filter((row) => row.ManagerApproval === "Pending").length,
    rejected: filteredRecords.filter((row) => row.ManagerApproval === "Rejected").length,
    completed: filteredRecords.filter((row) => row.TaskStatus.toLowerCase() === "completed").length,
  }), [filteredRecords]);

  const dailyData = useMemo(() => {
    if (!filteredRecords.length) return [];
    const totals = new Map();
    filteredRecords.forEach((row) => totals.set(row.WorkDate, (totals.get(row.WorkDate) || 0) + row.seconds));
    const latest = range.endDate || filteredRecords.reduce((max, row) => row.WorkDate > max ? row.WorkDate : max, "");
    const end = new Date(`${latest}T00:00:00`);
    const start = new Date(end);
    start.setDate(start.getDate() - 13);
    const first = range.startDate && range.startDate > localDate(start) ? new Date(`${range.startDate}T00:00:00`) : start;
    const points = [];
    for (const cursor = new Date(first); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
      const date = localDate(cursor);
      points.push({ date, seconds: totals.get(date) || 0 });
    }
    return points;
  }, [filteredRecords, range]);
  const dailyMax = Math.max(1, ...dailyData.map((item) => item.seconds));
  const projectData = useMemo(() => {
    const totals = new Map();
    filteredRecords.forEach((row) => totals.set(row.ProjectName, (totals.get(row.ProjectName) || 0) + row.seconds));
    return [...totals.entries()].map(([name, seconds]) => ({ name, seconds })).sort((a, b) => b.seconds - a.seconds).slice(0, 5);
  }, [filteredRecords]);
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(project)) + Number(Boolean(approval)) + Number(Boolean(taskStatus));

  const choosePreset = (value) => {
    setPreset(value);
    setPage(1);
    if (value === "all") return setRange({ startDate: "", endDate: "" });
    const end = new Date();
    const start = new Date();
    if (value === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    else if (value === "month") start.setDate(1);
    else if (value === "7days") start.setDate(start.getDate() - 6);
    else start.setDate(start.getDate() - 29);
    setRange({ startDate: localDate(start), endDate: localDate(end) });
  };
  const clearFilters = () => {
    setRange({ startDate: "", endDate: "" }); setPreset("all"); setQuery(""); setProject(""); setApproval(""); setTaskStatus(""); setPage(1);
  };
  const toggleSort = (field) => setSort((current) => current.field === field ? { field, direction: current.direction === "asc" ? "desc" : "asc" } : { field, direction: field === "WorkDate" ? "desc" : "asc" });
  const fileSuffix = range.startDate || range.endDate ? `${range.startDate || "all"}-to-${range.endDate || "all"}` : "all-dates";
  const exportRows = filteredRecords.map((row) => ({
    Date: row.WorkDate, Project: row.ProjectName, "Work title": row.WorkTitle, "Work details": row.WorkDetails,
    "Start time": formatTime(row.WorkStartTime), "End time": formatTime(row.WorkEndTime),
    "Hours logged": Number((row.seconds / 3600).toFixed(2)), "Task status": row.TaskStatus, "Manager approval": row.ManagerApproval, "Manager review note": row.reviewNote,
  }));
  const exportCsv = () => {
    const headers = Object.keys(exportRows[0] || { Date: "", Project: "", "Work title": "", "Work details": "", "Start time": "", "End time": "", "Hours logged": "", "Task status": "", "Manager approval": "", "Manager review note": "" });
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const content = [headers.map(quote).join(","), ...exportRows.map((row) => headers.map((header) => quote(row[header])).join(","))].join("\r\n");
    saveAs(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }), `my-timesheet-${fileSuffix}.csv`);
  };
  const exportExcel = async () => {
    setExporting("excel");
    try {
      const sheet = XLSX.utils.json_to_sheet(exportRows);
      sheet["!cols"] = [{ wch: 13 }, { wch: 24 }, { wch: 30 }, { wch: 48 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 18 }, { wch: 48 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "My timesheet");
      saveAs(new Blob([XLSX.write(workbook, { bookType: "xlsx", type: "array" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `my-timesheet-${fileSuffix}.xlsx`);
    } finally { setExporting(""); }
  };
  const exportPdf = () => {
    setExporting("pdf");
    try {
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      pdf.setTextColor(26, 33, 30); pdf.setFontSize(18); pdf.text("My timesheet report", 14, 17);
      pdf.setFontSize(9); pdf.setTextColor(86, 98, 92); pdf.text(`${range.startDate || "All dates"} to ${range.endDate || "All dates"} | ${filteredRecords.length} entries | ${formatDuration(summary.seconds)} logged`, 14, 24);
      autoTable(pdf, { startY: 30, head: [["Date", "Project", "Work", "Start", "End", "Duration", "Task status", "Manager review", "Review note"]], body: filteredRecords.map((row) => [row.WorkDate, row.ProjectName, `${row.WorkTitle}${row.WorkDetails ? ` - ${row.WorkDetails}` : ""}`.slice(0, 120), formatTime(row.WorkStartTime), formatTime(row.WorkEndTime), formatDuration(row.seconds), row.TaskStatus, row.ManagerApproval, row.reviewNote || ""]), styles: { fontSize: 8, cellPadding: 2.5, textColor: [39, 50, 44], lineColor: [232, 236, 233] }, headStyles: { fillColor: [0, 137, 61], textColor: [255, 255, 255] }, alternateRowStyles: { fillColor: [247, 249, 248] }, margin: { left: 14, right: 14 } });
      pdf.save(`my-timesheet-${fileSuffix}.pdf`);
    } finally { setExporting(""); }
  };

  const inputClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#26312B] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
  const sortButton = (field, label) => <button type="button" onClick={() => toggleSort(field)} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">{label}<span className="text-[#00893D]">{sort.field === field ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button>;

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1440px] space-y-5">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">PEOPLE &amp; TIME</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">Timesheet report</h1><p className="mt-1 max-w-2xl text-sm text-[#64716A]">See your logged hours, project mix and manager reviews in one place.</p><p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#87938B]"><span className={`h-2 w-2 rounded-full ${refreshing ? "animate-pulse bg-amber-500" : "bg-[#20A05A]"}`} />{lastUpdated ? `Live updates every minute · Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connecting to your timesheet…"}</p></div>
          <div className="flex flex-wrap gap-2"><label className="flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm font-semibold text-[#26312B]"><CalendarDays size={16} className="text-[#00893D]" /><select aria-label="Date range preset" value={preset} onChange={(event) => choosePreset(event.target.value)} className="max-w-[150px] bg-transparent outline-none"><option value="week">This week</option><option value="7days">Last 7 days</option><option value="month">This month</option><option value="30days">Last 30 days</option><option value="all">All dates</option><option value="custom">Custom range</option></select></label><button type="button" onClick={() => loadReport()} disabled={loading || refreshing} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><RefreshCw size={15} className={loading || refreshing ? "animate-spin" : ""} />Refresh</button></div>
        </header>

        <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between"><div className="grid flex-1 gap-3 sm:grid-cols-2 xl:max-w-[760px] xl:grid-cols-3"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">From date<input type="date" value={range.startDate} max={range.endDate || undefined} onChange={(event) => { setPreset("custom"); setRange((current) => ({ ...current, startDate: event.target.value })); setPage(1); }} className={inputClass} /></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">To date<input type="date" value={range.endDate} min={range.startDate || undefined} onChange={(event) => { setPreset("custom"); setRange((current) => ({ ...current, endDate: event.target.value })); setPage(1); }} className={inputClass} /></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Search work<div className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Project, task or details" className={`${inputClass} w-full pl-9 pr-9 placeholder:font-normal placeholder:text-[#A0AAA4]`} />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#89958E] hover:bg-[#EEF5F0]"><X size={14} /></button>}</div></label></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><Filter size={15} />Filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button><button type="button" onClick={exportCsv} disabled={loading || !filteredRecords.length} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm font-semibold text-[#56625C] hover:text-[#007A36] disabled:opacity-45"><Download size={15} />CSV</button><button type="button" onClick={exportExcel} disabled={loading || Boolean(exporting) || !filteredRecords.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-3 text-sm font-semibold text-white hover:bg-[#006B30] disabled:opacity-50">{exporting === "excel" ? <RefreshCw size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}Excel</button><button type="button" onClick={exportPdf} disabled={loading || Boolean(exporting) || !filteredRecords.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#17201C] px-3 text-sm font-semibold text-white hover:bg-[#26352C] disabled:opacity-50">{exporting === "pdf" ? <RefreshCw size={15} className="animate-spin" /> : <FileText size={15} />}PDF</button></div></div>
          {filtersOpen && <div className="mt-4 grid gap-3 border-t border-[#EDF0EE] pt-4 sm:grid-cols-3"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Project<select value={project} onChange={(event) => { setProject(event.target.value); setPage(1); }} className={inputClass}><option value="">All projects</option>{projectOptions.map((name) => <option key={name}>{name}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Manager review<select value={approval} onChange={(event) => { setApproval(event.target.value); setPage(1); }} className={inputClass}><option value="">All reviews</option><option>Pending</option><option>Approved</option><option>Rejected</option></select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Task status<select value={taskStatus} onChange={(event) => { setTaskStatus(event.target.value); setPage(1); }} className={inputClass}><option value="">All task statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option></select></label><div className="flex items-end sm:col-span-3"><button type="button" onClick={clearFilters} disabled={!activeFilters && !query && preset === "all"} className="text-xs font-semibold text-[#00893D] hover:underline disabled:opacity-40">Clear all filters</button><span className="ml-auto text-xs text-[#87938B]">{filteredRecords.length} matching entries</span></div></div>}</section>

        {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button type="button" onClick={() => loadReport()} className="self-start font-semibold hover:underline">Try again</button></div>}

        {filteredRecords.filter((row) => row.ManagerApproval === "Rejected").map((row) => <aside key={`review-${row.rowId}`} className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"><Activity size={17} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Manager returned “{row.WorkTitle}” · {formatDate(row.WorkDate)}</p><p className="mt-1 leading-5">{row.reviewNote || "No reason was included. Please contact your manager before changing this entry."}</p></div></aside>)}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
          { label: "Hours logged", value: loading ? "—" : formatDuration(summary.seconds), detail: `${filteredRecords.length} matching entries`, icon: Clock3, tone: "bg-[#E8F5ED] text-[#00893D]" },
          { label: "Approved", value: loading ? "—" : summary.approved, detail: "Reviewed by your manager", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Awaiting review", value: loading ? "—" : summary.pending, detail: "Pending manager approval", icon: FileClock, tone: "bg-amber-50 text-amber-700" },
          { label: "Needs attention", value: loading ? "—" : summary.rejected, detail: `${summary.completed} tasks completed`, icon: Activity, tone: "bg-rose-50 text-rose-700" },
        ].map((item) => <Metric key={item.label} {...item} />)}</section>

        <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.8fr)]"><article className="min-w-0 rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-6"><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-[#1A211E]">Hours logged by day</h2><p className="mt-1 text-sm text-[#78837D]">Daily project time for the latest dates in your selected range.</p></div><span className="rounded-xl bg-[#E8F5ED] p-2 text-[#00893D]"><CalendarDays size={18} /></span></div>{loading && !records.length ? <div className="h-44 animate-pulse rounded-xl bg-[#F3F6F4]" /> : !dailyData.length ? <div className="flex h-44 items-center justify-center text-sm text-[#8A9690]">No hours to chart for these filters.</div> : <div role="img" aria-label={`Daily hours chart, ${dailyData.length} dates shown`} className="overflow-x-auto pb-2"><div className="flex min-w-[560px] items-end gap-2 border-b border-[#E1E7E3] px-1 pt-3">{dailyData.map(({ date, seconds }) => { const day = new Date(`${date}T00:00:00`); const height = seconds ? Math.max(7, seconds / dailyMax * 100) : 3; return <div key={date} className="flex min-w-8 flex-1 flex-col items-center"><span className="mb-1.5 text-[10px] font-bold tabular-nums text-[#526057]">{(seconds / 3600).toFixed(1)}h</span><div className="flex h-28 w-full items-end justify-center" title={`${formatDate(date)}: ${formatDuration(seconds)}`}><span className={`w-[min(100%,28px)] rounded-t-md ${seconds ? "bg-[#22A05A] hover:bg-[#006B30]" : "bg-[#DCE5DF]"}`} style={{ height: `${height}%` }} /></div><span className="mt-2 text-[10px] font-semibold text-[#68756E]">{day.toLocaleDateString(undefined, { weekday: "short" })}</span><span className="mb-2 text-[10px] text-[#89958E]">{day.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></div>; })}</div><p className="mt-2 text-[11px] text-[#89958E]">Days without entries stay visible so gaps are easy to spot.</p></div>}</article>
          <article className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-6"><div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-[#1A211E]">Time by project</h2><p className="mt-1 text-sm text-[#78837D]">Your top projects in this report.</p></div><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Timer size={18} /></span></div>{!projectData.length ? <div className="flex h-40 items-center justify-center text-sm text-[#8A9690]">No project hours to show.</div> : <div className="space-y-4">{projectData.map(({ name, seconds }) => { const percent = summary.seconds ? seconds / summary.seconds * 100 : 0; return <div key={name}><div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium text-[#3F4C44]">{name}</span><span className="shrink-0 text-xs font-semibold text-[#68756E]">{formatDuration(seconds)}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EEF2F0]"><div className="h-full rounded-full bg-[#00893D]" style={{ width: `${percent}%` }} /></div></div>; })}</div>}</article></section>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.04)]"><header className="flex flex-col gap-1 border-b border-[#EDF0EE] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="text-lg font-bold text-[#1A211E]">Timesheet entries</h2><p className="mt-0.5 text-sm text-[#78837D]">Use filters to review a specific project or approval status.</p></div><span className="text-xs font-medium text-[#78837D]">{filteredRecords.length} {filteredRecords.length === 1 ? "entry" : "entries"}</span></header><div className="overflow-x-auto"><table className="w-full min-w-[930px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-4 py-3.5">{sortButton("WorkDate", "Date")}</th><th className="px-4 py-3.5">{sortButton("ProjectName", "Project & work")}</th><th className="px-4 py-3.5">Time</th><th className="px-4 py-3.5">{sortButton("seconds", "Duration")}</th><th className="px-4 py-3.5">{sortButton("TaskStatus", "Task status")}</th><th className="px-4 py-3.5">{sortButton("ManagerApproval", "Manager review")}</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{loading && !records.length && Array.from({ length: 5 }, (_, index) => <tr key={index}><td colSpan={6} className="px-4 py-3"><div className="h-10 animate-pulse rounded-lg bg-[#F3F6F4]" /></td></tr>)}{!loading && !error && !pageRows.length && <tr><td colSpan={6} className="px-4 py-14 text-center"><div className="mx-auto flex max-w-sm flex-col items-center"><span className="rounded-2xl bg-[#E8F5ED] p-3 text-[#00893D]"><FileClock size={21} /></span><p className="mt-3 font-semibold text-[#26312B]">{records.length ? "No timesheet entries match" : "No timesheet entries yet"}</p><p className="mt-1 text-sm text-[#78837D]">{records.length ? "Try a different date range or clear your filters." : "Your logged project work will appear here."}</p>{records.length > 0 && <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear all filters</button>}</div></td></tr>}{pageRows.map((row) => <tr key={row.rowId} className="align-top transition-colors hover:bg-[#FAFCFB]"><td className="whitespace-nowrap px-4 py-3.5 text-sm font-medium text-[#4D5A53]">{formatDate(row.WorkDate)}</td><td className="max-w-[340px] px-4 py-3.5"><p className="truncate text-sm font-semibold text-[#26312B]" title={row.WorkTitle}>{row.WorkTitle}</p><p className="mt-0.5 text-xs font-medium text-[#00893D]">{row.ProjectName}</p>{row.WorkDetails && <p className="mt-1 line-clamp-2 text-xs text-[#87938B]" title={row.WorkDetails}>{row.WorkDetails}</p>}</td><td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-[#526057]">{formatTime(row.WorkStartTime)} <span className="px-1 text-[#A0AAA4]">→</span> {formatTime(row.WorkEndTime)}</td><td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold tabular-nums text-[#26312B]">{formatDuration(row.seconds)}</td><td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${taskTone(row.TaskStatus)}`}>{row.TaskStatus}</span></td><td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${approvalTone(row.ManagerApproval)}`}>{row.ManagerApproval}</span></td></tr>)}</tbody></table></div><footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size}>{size}</option>)}</select><span>{filteredRecords.length ? `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredRecords.length)} of ${filteredRecords.length}` : "0 entries"}</span><span className="ml-1 border-l border-[#D6DDD9] pl-2">{formatDuration(summary.seconds)} total · {summary.approved} approved · {summary.pending} pending</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer></section>
        <footer className="flex flex-col justify-between gap-1 px-1 text-xs text-[#78837D] sm:flex-row"><span>Totals update from your latest saved timesheet entries.</span><span>{refreshing ? "Checking for updates…" : `${projectOptions.length} ${projectOptions.length === 1 ? "project" : "projects"} in range`}</span></footer>
      </div>
    </main>
  );
}
