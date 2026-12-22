import { createElement, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useNavigate, useParams } from "react-router-dom";
import { saveAs } from "file-saver";
import {
  ArrowLeft, BriefcaseBusiness, CalendarDays, ChevronLeft,
  ChevronRight, ChevronsLeft, ChevronsRight, Clock3, Download, FileClock,
  Filter, Mail, RefreshCw, Search, Users, X,
} from "lucide-react";
import useAxios from "../../hooks/useAxios";
import useAuth from "../../hooks/useAuth";
const PROJECT_TEAM_IMAGE = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1800&q=85";

const PAGE_SIZES = [10, 20, 50];
const API_ORIGIN = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "");

const dateOnly = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] || "";
};

const formatDate = (value, empty = "Not set") => {
  const date = dateOnly(value);
  return date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : empty;
};

const durationToSeconds = (value) => {
  if (typeof value === "number") return Math.max(0, value * 3600);
  if (typeof value !== "string") return 0;
  const [hours = 0, minutes = 0, seconds = 0] = value.split(":").map(Number);
  return [hours, minutes, seconds].some(Number.isNaN) ? 0 : hours * 3600 + minutes * 60 + seconds;
};

const formatDuration = (seconds) => `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;

const statusStyles = {
  Completed: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  "In Progress": "bg-blue-50 text-blue-700 ring-blue-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
};

const taskStatusStyles = {
  Completed: "bg-[#E8F5ED] text-[#007A36]",
  "In Progress": "bg-blue-50 text-blue-700",
  Pending: "bg-amber-50 text-amber-700",
};

const approvalStyles = {
  Approved: "bg-[#E8F5ED] text-[#007A36]",
  Pending: "bg-amber-50 text-amber-700",
  Rejected: "bg-rose-50 text-rose-700",
};

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const role = auth?.role || localStorage.getItem("role") || "User";
  const [query, setQuery] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [taskFilter, setTaskFilter] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ field: "WorkDate", direction: "desc" });
  const [bannerImageFailed, setBannerImageFailed] = useState(false);

  const projectRequest = useAxios(`/project/get-project-by-id/${id}`, {}, true, [id]);
  const historyRequest = useAxios(`/project/${id}/work-history`, {}, true, [id]);
  const project = projectRequest.data && !Array.isArray(projectRequest.data) ? projectRequest.data : null;
  const historyIsEmpty = historyRequest.error?.response?.status === 404;
  const rawHistory = useMemo(() => Array.isArray(historyRequest.data) ? historyRequest.data : Array.isArray(historyRequest.data?.data) ? historyRequest.data.data : [], [historyRequest.data]);

  const workHistory = useMemo(() => rawHistory.map((entry) => ({
    ...entry,
    WorkDate: dateOnly(entry.WorkDate),
    EmployeeName: entry.EmployeeName?.trim() || "Employee",
    TaskStatus: entry.TaskStatus || "Pending",
    ManagerApproval: entry.ManagerApproval || "Pending",
    seconds: durationToSeconds(entry.TotalTimeSpent),
  })), [rawHistory]);

  const employeeOptions = useMemo(() => [...new Set(workHistory.map((entry) => entry.EmployeeName).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [workHistory]);

  const filteredHistory = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return workHistory.filter((entry) => {
      const matchesSearch = !needle || [entry.EmployeeName, entry.WorkTitle, entry.WorkDetails, entry.TaskStatus, entry.ManagerApproval]
        .some((value) => String(value ?? "").toLowerCase().includes(needle));
      return matchesSearch
        && (!employeeFilter || entry.EmployeeName === employeeFilter)
        && (!taskFilter || entry.TaskStatus === taskFilter)
        && (!approvalFilter || entry.ManagerApproval === approvalFilter)
        && (!dateFrom || entry.WorkDate >= dateFrom)
        && (!dateTo || entry.WorkDate <= dateTo);
    }).sort((a, b) => {
      const first = String(a[sort.field] ?? "").toLowerCase();
      const second = String(b[sort.field] ?? "").toLowerCase();
      return first.localeCompare(second, undefined, { numeric: true }) * (sort.direction === "asc" ? 1 : -1);
    });
  }, [workHistory, query, employeeFilter, taskFilter, approvalFilter, dateFrom, dateTo, sort]);

  const totals = useMemo(() => ({
    seconds: filteredHistory.reduce((total, entry) => total + entry.seconds, 0),
    approved: filteredHistory.filter((entry) => entry.ManagerApproval === "Approved").length,
    waiting: filteredHistory.filter((entry) => entry.ManagerApproval === "Pending").length,
  }), [filteredHistory]);

  const pageCount = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredHistory.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(employeeFilter)) + Number(Boolean(taskFilter)) + Number(Boolean(approvalFilter)) + Number(Boolean(dateFrom)) + Number(Boolean(dateTo));
  const members = Array.isArray(project?.Members) ? project.Members : [];

  const clearFilters = () => {
    setQuery("");
    setEmployeeFilter("");
    setTaskFilter("");
    setApprovalFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const toggleSort = (field) => {
    setSort((current) => current.field === field
      ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
      : { field, direction: field === "WorkDate" ? "desc" : "asc" });
  };

  const exportCsv = () => {
    const headers = ["Date", "Employee", "Work title", "Work details", "Start time", "End time", "Duration", "Task status", "Manager approval"];
    const rows = filteredHistory.map((entry) => [entry.WorkDate, entry.EmployeeName, entry.WorkTitle || "", entry.WorkDetails || "", entry.WorkStartTime || "", entry.WorkEndTime || "", formatDuration(entry.seconds), entry.TaskStatus, entry.ManagerApproval]);
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const contents = [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
    saveAs(new Blob(["\ufeff", contents], { type: "text/csv;charset=utf-8" }), `${(project?.ProjectCode || "project").replace(/[^a-z0-9-_]/gi, "-")}-work-history.csv`);
  };

  const selectClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#26312B] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
  const sortableHeader = (field, label) => <button type="button" onClick={() => toggleSort(field)} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">{label}<span className="text-[#00893D]">{sort.field === field ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button>;

  if (projectRequest.loading && !project) {
    return <ProjectDetailsLoading />;
  }

  if (projectRequest.error || !project) {
    return <div className="min-h-full bg-[#F4F6F5] px-4 py-10 sm:px-6" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}><div className="mx-auto max-w-xl rounded-2xl border border-[#E5EAE7] bg-white p-8 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700"><BriefcaseBusiness size={22} /></span><h1 className="mt-4 text-xl font-bold text-[#1A211E]">Project details unavailable</h1><p className="mt-2 text-sm text-[#78837D]">The project may have been removed or the server could not be reached.</p><div className="mt-5 flex justify-center gap-2"><button type="button" onClick={() => navigate(`/${String(role).toLowerCase()}/projects`)} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] hover:bg-[#F4F6F5]">Back to projects</button><button type="button" onClick={() => projectRequest.refetch()} className="h-10 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white hover:bg-[#006B30]">Try again</button></div></div></div>;
  }

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-5">
        <button type="button" onClick={() => navigate(`/${String(role).toLowerCase()}/projects`)} className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-[#56625C] transition hover:text-[#00893D]"><ArrowLeft size={17} /> Back to projects</button>

        <article className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_8px_28px_rgba(26,33,30,0.06)]">
          <div className="relative h-48 overflow-hidden sm:h-56 lg:h-64">
            {!bannerImageFailed && <img src={PROJECT_TEAM_IMAGE} alt="Project team collaborating in a modern workspace" onError={() => setBannerImageFailed(true)} className="h-full w-full object-cover object-center" />}
            <div className="absolute inset-0 bg-gradient-to-r from-[#102219]/85 via-[#102219]/55 to-[#102219]/15" />
            <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-10">
              <div className="mb-3 flex flex-wrap items-center gap-2"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm">{project.Department || "Project"}</span><span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[project.CompletionStatus] || statusStyles.Pending}`}>{project.CompletionStatus || "Pending"}</span></div>
              <h1 className="max-w-4xl text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">{project.ProjectName || "Untitled project"}</h1>
              <p className="mt-2 text-sm font-medium text-white/80 sm:text-base">Project code <span className="font-bold text-white">{project.ProjectCode || "Not assigned"}</span>{project.Manager ? <span> · Managed by {project.Manager}</span> : null}</p>
            </div>
          </div>

          <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Project start", value: formatDate(project.ProjectStartDate), icon: CalendarDays, tone: "bg-[#E8F5ED] text-[#00893D]" },
                { label: "Target end", value: formatDate(project.ProjectEndDate, "No target date"), icon: CalendarDays, tone: "bg-blue-50 text-blue-700" },
                { label: "Time logged", value: formatDuration(totals.seconds), icon: Clock3, tone: "bg-emerald-50 text-emerald-700" },
                { label: "Work entries", value: filteredHistory.length, icon: FileClock, tone: "bg-amber-50 text-amber-700" },
              ].map(({ label, value, icon, tone }) => (
                <article key={label} className="flex items-center gap-3 rounded-xl border border-[#E8ECE9] bg-[#FBFCFB] p-4"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>{createElement(icon, { size: 18 })}</span><div className="min-w-0"><p className="text-xs font-medium text-[#78837D]">{label}</p><p className="mt-1 truncate text-sm font-bold text-[#26312B]">{historyRequest.loading && (label === "Time logged" || label === "Work entries") ? "Loading…" : value}</p></div></article>
              ))}
            </div>

            <section className="rounded-2xl border border-[#E8ECE9] bg-white">
              <header className="flex flex-col gap-1 border-b border-[#EDF0EE] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="text-lg font-bold text-[#1A211E]">Project team</h2><p className="mt-0.5 text-sm text-[#78837D]">People assigned to this project</p></div><span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#F3F6F4] px-2.5 py-1.5 text-xs font-semibold text-[#56625C]"><Users size={14} /> {members.length} {members.length === 1 ? "member" : "members"}</span></header>
              {members.length ? <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:p-5">{members.map((member) => { const name = `${member.FirstName || ""} ${member.LastName || ""}`.trim() || "Project member"; const image = member.Photo ? `${API_ORIGIN}/uploads/${member.Photo}` : ""; return <article key={member.EmpId || name} className="flex min-w-0 items-center gap-3 rounded-xl border border-[#EDF0EE] bg-[#FBFCFB] p-3"><MemberAvatar name={name} image={image} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#26312B]">{name}</p><p className="mt-0.5 truncate text-xs text-[#87938B]">{member.Designation || member.RoleInProject || "Project member"}</p>{member.Email && <a href={`mailto:${member.Email}`} className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] font-medium text-[#00893D] hover:underline"><Mail size={11} />{member.Email}</a>}</div></article>; })}</div> : <div className="px-5 py-10 text-center text-sm text-[#87938B]">No team members are assigned to this project.</div>}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_3px_14px_rgba(26,33,30,0.035)]">
              <header className="flex flex-col gap-4 border-b border-[#EDF0EE] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="text-lg font-bold text-[#1A211E]">Work history</h2><p className="mt-0.5 text-sm text-[#78837D]">Timesheet entries and their task and approval status.</p></div><div className="flex flex-wrap gap-2"><label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search work history…" aria-label="Search work history" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-8 text-sm outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" />{query && <button type="button" onClick={() => { setQuery(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#89958E] hover:bg-[#EEF5F0]"><X size={14} /></button>}</label><button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><Filter size={15} /> Filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button><button type="button" onClick={exportCsv} disabled={historyRequest.loading || !filteredHistory.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-3.5 text-sm font-semibold text-white hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-45"><Download size={15} /> Export CSV</button></div></header>

              {filtersOpen && <div className="grid gap-3 border-b border-[#EDF0EE] bg-[#FAFCFB] p-4 sm:grid-cols-2 lg:grid-cols-5 sm:px-5"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Employee<select value={employeeFilter} onChange={(event) => { setEmployeeFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All employees</option>{employeeOptions.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Task status<select value={taskFilter} onChange={(event) => { setTaskFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All task statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option></select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Approval<select value={approvalFilter} onChange={(event) => { setApprovalFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All approvals</option><option>Pending</option><option>Approved</option><option>Rejected</option></select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">From date<input type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className={selectClass} /></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">To date<input type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className={selectClass} /></label><div className="flex items-end sm:col-span-2 lg:col-span-5"><button type="button" onClick={clearFilters} disabled={!activeFilters && !query} className="text-xs font-semibold text-[#00893D] hover:underline disabled:opacity-40">Clear filters</button><span className="ml-auto text-xs text-[#87938B]">{filteredHistory.length} matching entries</span></div></div>}

              {historyRequest.loading ? <div className="space-y-3 p-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-[#F3F6F4]" />)}</div>
                : historyRequest.error && !historyIsEmpty ? <div role="alert" className="flex flex-col gap-3 px-5 py-12 text-center sm:flex-row sm:items-center sm:justify-center"><span className="text-sm text-rose-700">Work history couldn't be loaded.</span><button type="button" onClick={() => historyRequest.refetch()} className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#00893D] hover:underline"><RefreshCw size={14} /> Try again</button></div>
                  : filteredHistory.length === 0 ? <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><FileClock size={20} /></span><p className="mt-3 font-semibold text-[#26312B]">{workHistory.length ? "No work entries match these filters" : "No work history yet"}</p><p className="mt-1 text-sm text-[#78837D]">{workHistory.length ? "Try a different search or clear the filters." : "Timesheet entries for this project will appear here."}</p>{workHistory.length > 0 && <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button>}</div>
                    : <><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-4 py-3.5">{sortableHeader("WorkDate", "Date")}</th><th className="px-4 py-3.5">{sortableHeader("EmployeeName", "Employee")}</th><th className="px-4 py-3.5">Work details</th><th className="px-4 py-3.5">Time</th><th className="px-4 py-3.5">Duration</th><th className="px-4 py-3.5">Task status</th><th className="px-4 py-3.5">Approval</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{pageRows.map((entry) => <tr key={entry.TimeSheetId} className="align-top transition-colors hover:bg-[#FAFCFB]"><td className="whitespace-nowrap px-4 py-3.5 text-sm font-medium text-[#4D5A53]">{formatDate(entry.WorkDate)}</td><td className="px-4 py-3.5 text-sm font-semibold text-[#26312B]">{entry.EmployeeName}<p className="mt-0.5 text-xs font-normal text-[#87938B]">{entry.Designation || entry.Role || "Team member"}</p></td><td className="max-w-[280px] px-4 py-3.5"><p className="truncate text-sm font-semibold text-[#3F4C44]" title={entry.WorkTitle}>{entry.WorkTitle || "Work entry"}</p><p className="mt-0.5 line-clamp-2 text-xs text-[#87938B]" title={entry.WorkDetails}>{entry.WorkDetails || "No description"}</p></td><td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-[#526057]">{entry.WorkStartTime || "—"}<span className="px-1 text-[#A0AAA4]">→</span>{entry.WorkEndTime || "—"}</td><td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold tabular-nums text-[#26312B]">{formatDuration(entry.seconds)}</td><td className="px-4 py-3.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${taskStatusStyles[entry.TaskStatus] || taskStatusStyles.Pending}`}>{entry.TaskStatus}</span></td><td className="px-4 py-3.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${approvalStyles[entry.ManagerApproval] || approvalStyles.Pending}`}>{entry.ManagerApproval}</span></td></tr>)}</tbody></table></div><footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredHistory.length)} of {filteredHistory.length}</span><span className="ml-1 border-l border-[#D6DDD9] pl-2">{formatDuration(totals.seconds)} total · {totals.approved} approved · {totals.waiting} waiting</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer></>}
            </section>
          </div>
        </article>
      </div>
    </section>
  );
};

const MemberAvatar = ({ name, image }) => {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";
  const [imageFailed, setImageFailed] = useState(false);
  return <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8F5ED] text-xs font-bold text-[#00893D]">{image && !imageFailed ? <img src={image} alt="" onError={() => setImageFailed(true)} className="h-full w-full object-cover" /> : initials}</span>;
};

const ProjectDetailsLoading = () => <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1500px] overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white"><div className="h-56 animate-pulse bg-[#E7EEE9]" /><div className="space-y-4 p-6"><div className="h-8 w-1/2 animate-pulse rounded bg-[#F0F3F1]" /><div className="grid gap-3 sm:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-20 animate-pulse rounded-xl bg-[#F3F6F4]" />)}</div></div></div></section>;

MemberAvatar.propTypes = { name: PropTypes.string.isRequired, image: PropTypes.string };

export default ProjectDetails;
