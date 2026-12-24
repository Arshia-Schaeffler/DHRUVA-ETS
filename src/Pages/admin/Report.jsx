import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Activity, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Clock3, Download, FileSpreadsheet, FileText,
  Filter, RefreshCw, Search, SlidersHorizontal, X,
} from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const PAGE_SIZES = [10, 20, 50];

const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getInitialRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return { startDate: localDate(start), endDate: localDate(end) };
};

const normalizeDate = (value) => {
  if (!value) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) return localDate(value);
  const text = String(value);
  const dateOnly = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) return dateOnly[1];
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? "" : localDate(parsed);
};

const parseDurationMinutes = (duration) => {
  if (typeof duration === "number") return Math.max(0, duration * 60);
  if (typeof duration !== "string") return 0;
  const parts = duration.split(":").map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return (parts[0] || 0) * 60 + (parts[1] || 0) + (parts[2] || 0) / 60;
};

const formatHours = (minutes) => `${(minutes / 60).toFixed(1)} h`;
const formatDuration = (minutes) => `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;
const formatDate = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const safeText = (value) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();
const getReviewNote = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";

const statusClass = (status) => {
  const value = String(status || "Pending").toLowerCase();
  if (value === "completed") return "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]";
  if (value === "in progress") return "bg-blue-50 text-blue-700 ring-blue-200";
  return "bg-amber-50 text-amber-700 ring-amber-200";
};

const Report = () => {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState(getInitialRange);
  const [datePreset, setDatePreset] = useState("30days");
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [employee, setEmployee] = useState("");
  const [taskStatus, setTaskStatus] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ field: "WorkDate", direction: "desc" });
  const [exporting, setExporting] = useState("");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [timesheetResult, employeesResult] = await Promise.allSettled([
        axiosInstance.get("/empTimesheet/get-allEmpTimesheetData"),
        axiosInstance.get("/employee/all"),
      ]);
      if (timesheetResult.status === "rejected") throw timesheetResult.reason;
      const timesheetPayload = timesheetResult.value.data;
      const timesheetRows = Array.isArray(timesheetPayload) ? timesheetPayload : timesheetPayload?.data || [];
      const employeePayload = employeesResult.status === "fulfilled" ? employeesResult.value.data : [];
      const employeeRows = Array.isArray(employeePayload) ? employeePayload : employeePayload?.data || [];
      const employeeMap = new Map(employeeRows.map((person) => [String(person.EmpID ?? person.EmpId), person]));

      setEmployees(employeeRows.map((person) => ({
        id: String(person.EmpID ?? person.EmpId),
        name: `${person.Name ?? person.FirstName ?? ""} ${person.LastName ?? ""}`.trim() || `Employee #${person.EmpID ?? person.EmpId}`,
      })));
      setRecords(timesheetRows.map((row) => {
        const person = employeeMap.get(String(row.resourceId ?? row.EmpId));
        return {
          ...row,
          WorkDate: normalizeDate(row.WorkDate),
          id: row.TimeSheetId ?? row.DetailId ?? `${row.resourceId}-${row.WorkDate}-${row.WorkStartTime}`,
          employeeId: String(row.resourceId ?? row.EmpId ?? ""),
          employeeName: row.EmployeeName || (person ? `${person.Name ?? person.FirstName ?? ""} ${person.LastName ?? ""}`.trim() : `Employee #${row.resourceId ?? row.EmpId ?? "—"}`),
          ProjectName: row.ProjectName || row.Project?.ProjectName || "Unassigned",
          TaskStatus: row.TaskStatus || "Pending",
          reviewNote: getReviewNote(row),
          minutes: parseDurationMinutes(row.TotalTimeSpent ?? row.Duration ?? row.TotalTimeSpentInMinutes / 60),
        };
      }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Timesheet report couldn't be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReport(); }, [loadReport]);

  const projectOptions = useMemo(() => [...new Set(records.map((row) => row.ProjectName).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [records]);
  const employeeOptions = useMemo(() => [...employees].sort((a, b) => a.name.localeCompare(b.name)), [employees]);
  const invalidRange = range.startDate && range.endDate && range.startDate > range.endDate;

  const filteredRecords = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((row) => {
      const matchesDate = (!range.startDate || row.WorkDate >= range.startDate) && (!range.endDate || row.WorkDate <= range.endDate);
      const matchesProject = !project || row.ProjectName === project;
      const matchesEmployee = !employee || row.employeeId === employee;
      const matchesStatus = !taskStatus || String(row.TaskStatus).toLowerCase() === taskStatus.toLowerCase();
      const matchesQuery = !needle || [row.employeeName, row.employeeId, row.ProjectName, row.WorkTitle, row.WorkDetails, row.TaskStatus]
        .some((value) => String(value ?? "").toLowerCase().includes(needle));
      return matchesDate && matchesProject && matchesEmployee && matchesStatus && matchesQuery;
    }).sort((a, b) => {
      const first = String(a[sort.field] ?? "").toLowerCase();
      const second = String(b[sort.field] ?? "").toLowerCase();
      return first.localeCompare(second, undefined, { numeric: true }) * (sort.direction === "asc" ? 1 : -1);
    });
  }, [records, range, project, employee, taskStatus, query, sort]);

  const summary = useMemo(() => ({
    minutes: filteredRecords.reduce((sum, row) => sum + row.minutes, 0),
    entries: filteredRecords.length,
    completed: filteredRecords.filter((row) => String(row.TaskStatus).toLowerCase() === "completed").length,
    pending: filteredRecords.filter((row) => String(row.TaskStatus).toLowerCase() === "pending").length,
  }), [filteredRecords]);

  const projectSummary = useMemo(() => {
    const totals = new Map();
    filteredRecords.forEach((row) => totals.set(row.ProjectName, (totals.get(row.ProjectName) || 0) + row.minutes));
    return [...totals.entries()].map(([name, minutes]) => ({ name, minutes })).sort((a, b) => b.minutes - a.minutes).slice(0, 5);
  }, [filteredRecords]);

  const dailySummary = useMemo(() => {
    const totals = new Map();
    filteredRecords.forEach((row) => totals.set(row.WorkDate, (totals.get(row.WorkDate) || 0) + row.minutes));
    if (!filteredRecords.length) return [];

    const lastDate = range.endDate || filteredRecords.reduce((latest, row) => row.WorkDate > latest ? row.WorkDate : latest, "");
    const lastDay = new Date(`${lastDate}T00:00:00`);
    const firstDay = new Date(lastDay);
    firstDay.setDate(firstDay.getDate() - 13);
    const firstDate = localDate(firstDay);
    const effectiveStart = range.startDate && range.startDate > firstDate ? range.startDate : firstDate;
    const result = [];
    const cursor = new Date(`${effectiveStart}T00:00:00`);
    const end = new Date(`${lastDate}T00:00:00`);

    while (cursor <= end) {
      const date = localDate(cursor);
      result.push({ date, minutes: totals.get(date) || 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }, [filteredRecords, range]);
  const dailyMaxMinutes = Math.max(...dailySummary.map((item) => item.minutes), 1);

  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(project)) + Number(Boolean(employee)) + Number(Boolean(taskStatus));

  const setDateRange = (preset) => {
    setDatePreset(preset);
    if (preset === "all") {
      setRange({ startDate: "", endDate: "" });
      setPage(1);
      return;
    }
    const end = new Date();
    const start = new Date();
    if (preset === "week") {
      const dayFromMonday = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - dayFromMonday);
    } else if (preset === "month") {
      start.setDate(1);
    } else if (preset === "7days") {
      start.setDate(start.getDate() - 6);
    } else {
      start.setDate(start.getDate() - 29);
    }
    setRange({ startDate: localDate(start), endDate: localDate(end) });
    setPage(1);
  };

  const resetFilters = () => {
    setRange({ startDate: "", endDate: "" });
    setDatePreset("all");
    setQuery("");
    setProject("");
    setEmployee("");
    setTaskStatus("");
    setPage(1);
  };

  const toggleSort = (field) => {
    setSort((current) => current.field === field
      ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
      : { field, direction: field === "WorkDate" ? "desc" : "asc" });
  };

  const exportRows = filteredRecords.map((row) => ({
    Date: row.WorkDate,
    Employee: row.employeeName,
    "Employee ID": row.employeeId,
    Project: row.ProjectName,
    "Work title": row.WorkTitle || "",
    "Work details": row.WorkDetails || "",
    "Start time": row.WorkStartTime || "",
    "End time": row.WorkEndTime || "",
    "Hours logged": Number((row.minutes / 60).toFixed(2)),
    "Task status": row.TaskStatus,
  }));

  const fileSuffix = range.startDate || range.endDate ? `${range.startDate || "all"}_to_${range.endDate || "all"}` : "all-dates";
  const exportExcel = async () => {
    setExporting("excel");
    try {
      const sheet = XLSX.utils.json_to_sheet(exportRows);
      sheet["!cols"] = [{ wch: 13 }, { wch: 24 }, { wch: 12 }, { wch: 24 }, { wch: 28 }, { wch: 42 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 16 }];
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Timesheets");
      saveAs(new Blob([XLSX.write(book, { bookType: "xlsx", type: "array" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `timesheet-report-${fileSuffix}.xlsx`);
    } finally {
      setExporting("");
    }
  };

  const exportCsv = () => {
    const headers = Object.keys(exportRows[0] || { Date: "", Employee: "", "Employee ID": "", Project: "", "Work title": "", "Work details": "", "Start time": "", "End time": "", "Hours logged": "", "Task status": "" });
    const quoteCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const content = [headers.map(quoteCsv).join(","), ...exportRows.map((row) => headers.map((header) => quoteCsv(row[header])).join(","))].join("\r\n");
    saveAs(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }), `timesheet-report-${fileSuffix}.csv`);
  };

  const exportPdf = () => {
    setExporting("pdf");
    try {
      const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      document.setTextColor(26, 33, 30);
      document.setFontSize(18);
      document.text("Timesheet report", 14, 17);
      document.setFontSize(9);
      document.setTextColor(86, 98, 92);
      document.text(`${range.startDate || "All dates"} to ${range.endDate || "All dates"}  |  ${filteredRecords.length} entries  |  ${formatDuration(summary.minutes)} logged`, 14, 24);
      autoTable(document, {
        startY: 30,
        head: [["Date", "Employee", "Project", "Work", "Start", "End", "Duration", "Task status"]],
        body: filteredRecords.map((row) => [row.WorkDate, row.employeeName, row.ProjectName, safeText(row.WorkTitle || row.WorkDetails).slice(0, 100), row.WorkStartTime || "—", row.WorkEndTime || "—", formatDuration(row.minutes), row.TaskStatus]),
        styles: { fontSize: 8, cellPadding: 2.5, textColor: [39, 50, 44], lineColor: [232, 236, 233] },
        headStyles: { fillColor: [0, 137, 61], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [247, 249, 248] },
        margin: { left: 14, right: 14 },
      });
      document.save(`timesheet-report-${fileSuffix}.pdf`);
    } finally {
      setExporting("");
    }
  };

  const selectClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
  const sortableHeader = (field, label) => <button type="button" onClick={() => toggleSort(field)} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">{label}<span className="text-[#00893D]">{sort.field === field ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button>;

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div><p className="mb-1 text-xs font-bold tracking-[0.16em] text-[#00893D]">INSIGHTS &amp; EXPORTS</p><h1 className="text-3xl font-bold tracking-tight text-[#1A211E]">Timesheet report</h1><p className="mt-1 text-sm text-[#64716A]">Review logged work, follow task progress and export a clean report.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3 text-xs font-semibold text-[#64716A] shadow-sm focus-within:border-[#00893D] focus-within:ring-2 focus-within:ring-[#00893D]/15">
              <CalendarDays size={16} className="text-[#00893D]" />
              <span className="sr-only">Choose date range</span>
              <select aria-label="Choose date range" value={datePreset} onChange={(event) => event.target.value === "custom" ? setDatePreset("custom") : setDateRange(event.target.value)} className="max-w-[155px] bg-transparent text-sm font-semibold text-[#26312B] outline-none">
                <option value="week">This week</option>
                <option value="7days">Last 7 days</option>
                <option value="month">This month</option>
                <option value="30days">Last 30 days</option>
                <option value="all">All dates</option>
                <option value="custom">Custom range</option>
              </select>
            </label>
            <button type="button" onClick={loadReport} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:bg-[#F9FCFA] disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh</button>
          </div>
        </header>

        <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[170px_170px_minmax(250px,1fr)] xl:min-w-[620px]">
              <label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">From date<div className="relative"><CalendarDays size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input type="date" value={range.startDate} max={range.endDate || undefined} onChange={(event) => { setDatePreset("custom"); setRange((value) => ({ ...value, startDate: event.target.value })); setPage(1); }} className={`${selectClass} w-full pl-9`} /></div></label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">To date<div className="relative"><CalendarDays size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input type="date" value={range.endDate} min={range.startDate || undefined} onChange={(event) => { setDatePreset("custom"); setRange((value) => ({ ...value, endDate: event.target.value })); setPage(1); }} className={`${selectClass} w-full pl-9`} /></div></label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Find an entry<div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Employee, project or work details" className={`${selectClass} w-full pl-9 pr-9 placeholder:font-normal placeholder:text-[#A0AAA4]`} />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#89958E] hover:bg-[#EEF5F0]"><X size={14} /></button>}</div></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setShowFilters((value) => !value)} aria-expanded={showFilters} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold ${showFilters || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><Filter size={15} /> More filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button>
              <button type="button" onClick={exportCsv} disabled={loading || filteredRecords.length === 0} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:border-[#B9DCC6] hover:text-[#00893D] disabled:cursor-not-allowed disabled:opacity-45"><Download size={15} /> CSV</button>
              <button type="button" onClick={exportExcel} disabled={loading || exporting !== "" || filteredRecords.length === 0} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-3.5 text-sm font-semibold text-white hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-50">{exporting === "excel" ? <RefreshCw size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />} Excel</button>
              <button type="button" onClick={exportPdf} disabled={loading || exporting !== "" || filteredRecords.length === 0} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#17201C] px-3.5 text-sm font-semibold text-white hover:bg-[#26352C] disabled:cursor-not-allowed disabled:opacity-50">{exporting === "pdf" ? <RefreshCw size={15} className="animate-spin" /> : <FileText size={15} />} PDF</button>
            </div>
          </div>
          {invalidRange && <p role="alert" className="mt-3 text-sm font-medium text-rose-700">Start date should be on or before the end date.</p>}
          {showFilters && <div className="mt-4 grid gap-3 border-t border-[#EDF0EE] pt-4 sm:grid-cols-3"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Project<select value={project} onChange={(event) => { setProject(event.target.value); setPage(1); }} className={selectClass}><option value="">All projects</option>{projectOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Employee<select value={employee} onChange={(event) => { setEmployee(event.target.value); setPage(1); }} className={selectClass}><option value="">All employees</option>{employeeOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Task status<select value={taskStatus} onChange={(event) => { setTaskStatus(event.target.value); setPage(1); }} className={selectClass}><option value="">All task statuses</option><option value="Pending">Pending</option><option value="In Progress">In progress</option><option value="Completed">Completed</option></select></label></div>}
        </section>

        {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button type="button" onClick={loadReport} className="self-start font-semibold hover:underline">Try again</button></div>}

        {filteredRecords.filter((row) => row.TaskStatus && row.reviewNote && String(row.ManagerApproval).toLowerCase() === "rejected").map((row) => <aside key={`review-${row.id}`} className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"><Activity size={17} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Manager review · {row.employeeName} · {formatDate(row.WorkDate)}</p><p className="mt-1 leading-5">{row.reviewNote}</p></div></aside>)}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Hours logged", value: formatHours(summary.minutes), note: "Across filtered entries", icon: Clock3, tone: "bg-[#E8F5ED] text-[#00893D]" },
            { label: "Timesheet entries", value: summary.entries, note: "Matching this report", icon: FileText, tone: "bg-blue-50 text-blue-700" },
            { label: "Tasks completed", value: summary.completed, note: "Marked complete", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
            { label: "Awaiting completion", value: summary.pending, note: "Task status pending", icon: Activity, tone: "bg-amber-50 text-amber-700" },
          ].map(({ label, value, note, icon, tone }) => (
            <article key={label} className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-[#68756E]">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">{loading ? <span className="inline-block h-7 w-14 animate-pulse rounded bg-[#EEF2F0]" /> : value}</p><p className="mt-0.5 text-xs text-[#8A9690]">{note}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>{createElement(icon, { size: 19 })}</span></div></article>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
          <section className="min-w-0 rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold text-[#1A211E]">Hours logged by day</h2><p className="mt-1 text-sm text-[#78837D]">The latest 14 dates in this report. Each bar is that day’s total; 0.0h means no time was logged.</p></div>
              <span className="shrink-0 rounded-xl bg-[#E8F5ED] p-2 text-[#00893D]"><CalendarDays size={18} /></span>
            </div>
            {dailySummary.length === 0 ? <div className="flex h-44 items-center justify-center text-sm text-[#8A9690]">No hours to chart for these filters.</div> : (
              <div role="img" aria-label={`Daily hours chart, ${dailySummary.length} dates shown`} className="overflow-x-auto pb-2">
                <div className="flex min-w-[620px] items-end gap-2 border-b border-[#E1E7E3] px-1 pt-3">
                  {dailySummary.map(({ date, minutes }) => {
                    const height = minutes === 0 ? 3 : Math.max(8, (minutes / dailyMaxMinutes) * 100);
                    const parsedDate = new Date(`${date}T00:00:00`);
                    const dayLabel = parsedDate.toLocaleDateString(undefined, { weekday: "short" });
                    const dateLabel = parsedDate.toLocaleDateString(undefined, { day: "numeric", month: "short" });
                    return (
                      <div key={date} className="flex min-w-9 flex-1 flex-col items-center">
                        <span className="mb-1.5 text-[10px] font-bold tabular-nums text-[#526057]">{(minutes / 60).toFixed(1)}h</span>
                        <div className="flex h-28 w-full items-end justify-center" title={`${formatDate(date)}: ${formatDuration(minutes)} logged`}>
                          <span className={`w-[min(100%,30px)] rounded-t-md transition-colors ${minutes ? "bg-[#22A05A] hover:bg-[#006B30]" : "bg-[#DCE5DF]"}`} style={{ height: `${height}%` }} />
                        </div>
                        <span className="mt-2 text-[10px] font-semibold text-[#68756E]">{dayLabel}</span>
                        <span className="mb-2 text-[10px] text-[#89958E]">{dateLabel}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#89958E]">Dates with no entry are included so gaps are easy to spot.</p>
              </div>
            )}
          </section>
          <section className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-6"><div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-[#1A211E]">Hours by project</h2><p className="mt-1 text-sm text-[#78837D]">Top projects in this report</p></div><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><SlidersHorizontal size={18} /></span></div>{projectSummary.length === 0 ? <div className="flex h-40 items-center justify-center text-sm text-[#8A9690]">No project hours to show.</div> : <div className="space-y-4">{projectSummary.map(({ name, minutes }) => { const percent = summary.minutes ? (minutes / summary.minutes) * 100 : 0; return <div key={name}><div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium text-[#3F4C44]">{name}</span><span className="shrink-0 text-xs font-semibold text-[#68756E]">{formatHours(minutes)}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EEF2F0]"><div className="h-full rounded-full bg-[#00893D]" style={{ width: `${percent}%` }} /></div></div>; })}</div>}</section>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.04)]">
          <div className="flex flex-col gap-1 border-b border-[#EDF0EE] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="text-lg font-bold text-[#1A211E]">Timesheet entries</h2><p className="mt-0.5 text-sm text-[#78837D]">Exports include only records matching the filters above.</p></div><p className="text-xs font-medium text-[#78837D]">{filteredRecords.length} {filteredRecords.length === 1 ? "entry" : "entries"}</p></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-4 py-3.5">{sortableHeader("WorkDate", "Date")}</th><th className="px-4 py-3.5">Employee</th><th className="px-4 py-3.5">Project</th><th className="px-4 py-3.5">Work details</th><th className="px-4 py-3.5">Time</th><th className="px-4 py-3.5">Duration</th><th className="px-4 py-3.5">Task status</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{loading && records.length === 0 && Array.from({ length: 5 }, (_, index) => <tr key={`loading-${index}`}><td colSpan={7} className="px-4 py-4"><div className="h-10 animate-pulse rounded-lg bg-[#F3F6F4]" /></td></tr>)}{!loading && !error && !invalidRange && pageRows.length === 0 && <tr><td colSpan={7} className="px-4 py-14 text-center"><div className="mx-auto flex max-w-sm flex-col items-center"><span className="rounded-2xl bg-[#E8F5ED] p-3 text-[#00893D]"><Clock3 size={21} /></span><p className="mt-3 font-semibold text-[#26312B]">No timesheet entries found</p><p className="mt-1 text-sm text-[#78837D]">Try another date range or clear your filters.</p><button type="button" onClick={resetFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear all filters</button></div></td></tr>}{pageRows.map((row) => <tr key={row.id} className="align-top transition-colors hover:bg-[#FAFCFB]"><td className="whitespace-nowrap px-4 py-3.5 text-sm font-medium text-[#4D5A53]">{formatDate(row.WorkDate)}</td><td className="px-4 py-3.5"><p className="whitespace-nowrap text-sm font-semibold text-[#26312B]">{row.employeeName}</p><p className="mt-0.5 text-xs text-[#89958E]">ID {row.employeeId || "—"}</p></td><td className="px-4 py-3.5 text-sm text-[#526057]">{row.ProjectName}</td><td className="max-w-[260px] px-4 py-3.5"><p className="truncate text-sm font-semibold text-[#3F4C44]" title={row.WorkTitle}>{row.WorkTitle || "Work entry"}</p><p className="mt-0.5 line-clamp-2 text-xs text-[#87938B]" title={row.WorkDetails}>{row.WorkDetails || "No details provided"}</p></td><td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-[#526057]">{row.WorkStartTime || "—"}<span className="px-1 text-[#A0AAA4]">→</span>{row.WorkEndTime || "—"}</td><td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold tabular-nums text-[#26312B]">{formatDuration(row.minutes)}</td><td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass(row.TaskStatus)}`}>{row.TaskStatus}</span></td></tr>)}</tbody></table></div>
          <footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>{filteredRecords.length ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filteredRecords.length)} of ${filteredRecords.length}` : "0 entries"}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer>
        </section>
        <footer className="flex flex-col justify-between gap-1 px-1 text-xs text-[#78837D] sm:flex-row"><span>Report values are calculated from submitted timesheet entries.</span><span>{loading ? "Updating report…" : `${employees.length} employees · ${projectOptions.length} projects`}</span></footer>
      </div>
    </section>
  );
};

export default Report;
