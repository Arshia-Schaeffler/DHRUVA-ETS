import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown, ArrowUp, ArrowUpDown, BriefcaseBusiness, Check, ChevronLeft,
  ChevronRight, CirclePlus, Clock3, Download, Mail, Phone, RefreshCw,
  Search, SlidersHorizontal, UserRound, Users, X,
} from "lucide-react";
import axiosInstance from "../../../components/common/AxiosInstance";

const PAGE_SIZES = [10, 20, 50];
const VALID_TEAMS = ["sales", "it", "project", "design", "other"];
const STATUS_OPTIONS = ["Active", "Idle", "On Leave"];
const STATUS_STYLES = {
  Active: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  Idle: "bg-amber-50 text-amber-700 ring-amber-200",
  "On Leave": "bg-rose-50 text-rose-700 ring-rose-200",
};

const formatTeamName = (value) => {
  const team = String(value || "").toLowerCase();
  return team.length <= 3 ? team.toUpperCase() : team.charAt(0).toUpperCase() + team.slice(1);
};

const normalizeStatus = (value) => {
  const status = String(value || "Idle").trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (status === "active") return "Active";
  if (status === "on leave" || status === "leave") return "On Leave";
  if (status === "idle") return "Idle";
  return value ? String(value).trim() : "Idle";
};

const normalizeEmployee = (employee, index) => ({
  ...employee,
  id: employee.id ?? employee.EmpId ?? employee.EmpID ?? index,
  name: employee.name || [employee.FirstName, employee.LastName].filter(Boolean).join(" ") || "Team member",
  email: employee.email || employee.Email || "",
  phone: employee.phone || employee.Mobile || employee.Phone || "",
  designation: employee.designation || employee.Designation || employee.role || "Team member",
  status: normalizeStatus(employee.status || employee.Status),
  avatar: employee.avatar || employee.Photo || "",
});

const compareValues = (a, b) => String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const TeamPage = () => {
  const { team = "" } = useParams();
  const navigate = useNavigate();
  const normalizedTeam = team.toLowerCase();
  const teamName = formatTeamName(normalizedTeam);
  const teamIsValid = VALID_TEAMS.includes(normalizedTeam);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [designationFilter, setDesignationFilter] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ field: "name", direction: "asc" });
  const [expanded, setExpanded] = useState(() => new Set());
  const controllerRef = useRef(null);

  const fetchTeam = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const response = await axiosInstance.get(`/employee/teams/${normalizedTeam}`, { signal: controller.signal });
      const payload = response.data;
      const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
      setEmployees(list.map(normalizeEmployee));
      setUpdatedAt(new Date());
    } catch (requestError) {
      if (requestError?.name === "CanceledError" || requestError?.code === "ERR_CANCELED") return;
      setError(requestError?.response?.data?.message || `Couldn't load the ${teamName} team. Check your connection and try again.`);
    } finally {
      if (controllerRef.current === controller) setLoading(false);
    }
  }, [normalizedTeam, teamName]);

  useEffect(() => {
    setEmployees([]);
    setQuery("");
    setStatusFilter("");
    setDesignationFilter("");
    setPage(1);
    if (teamIsValid) fetchTeam();
    else {
      setLoading(false);
      setError("This team was not found. Choose a team from the sidebar.");
    }
    return () => controllerRef.current?.abort();
  }, [fetchTeam, teamIsValid]);

  useEffect(() => {
    document.title = `${teamName} team · Schaeffler Admin`;
  }, [teamName]);

  const stats = useMemo(() => ({
    total: employees.length,
    active: employees.filter((employee) => employee.status === "Active").length,
    idle: employees.filter((employee) => employee.status === "Idle").length,
    leave: employees.filter((employee) => employee.status === "On Leave").length,
  }), [employees]);

  const designations = useMemo(() => [...new Set(employees.map((employee) => employee.designation).filter(Boolean))].sort(compareValues), [employees]);
  const filteredEmployees = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesQuery = !needle || [employee.name, employee.email, employee.phone, employee.designation, employee.status]
        .some((value) => String(value || "").toLowerCase().includes(needle));
      return matchesQuery && (!statusFilter || employee.status === statusFilter) && (!designationFilter || employee.designation === designationFilter);
    }).sort((a, b) => compareValues(a[sort.field], b[sort.field]) * (sort.direction === "asc" ? 1 : -1));
  }, [employees, query, statusFilter, designationFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredEmployees.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(statusFilter)) + Number(Boolean(designationFilter));

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("");
    setDesignationFilter("");
    setPage(1);
  };

  const toggleSort = (field) => {
    setSort((current) => current.field === field
      ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
      : { field, direction: "asc" });
  };

  const exportCsv = () => {
    const headers = ["Employee", "Email", "Phone", "Designation", "Status"];
    const rows = filteredEmployees.map((employee) => [employee.name, employee.email, employee.phone, employee.designation, employee.status]);
    const content = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${normalizedTeam}-team.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const selectClass = "h-10 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#26312B] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
  const sortButton = (field, label) => <button type="button" onClick={() => toggleSort(field)} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">{label}{sort.field === field ? sort.direction === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} /> : <ArrowUpDown size={13} className="opacity-40" />}</button>;

  return (
    <main className="min-h-full space-y-5 bg-[#F4F6F5] p-4 sm:p-6 lg:p-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">TEAM DIRECTORY</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">{teamName} team</h1><p className="mt-1 text-sm text-[#64716A]">People, availability and contact details for this team.</p></div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">{updatedAt && <span className="mr-1 text-xs text-[#87938B]">Updated {updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}<button type="button" onClick={fetchTeam} disabled={loading || !teamIsValid} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh</button><button type="button" onClick={() => navigate("/admin/employees")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-3.5 text-sm font-semibold text-white transition hover:bg-[#006B30]"><CirclePlus size={16} /> Manage employees</button></div>
        </header>

        {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"><p className="flex-1">{error}</p>{teamIsValid && <button type="button" onClick={fetchTeam} className="inline-flex items-center gap-1.5 font-semibold hover:underline"><RefreshCw size={14} /> Try again</button>}</div>}

        <section aria-label="Team summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total members" value={stats.total} note="In this team" icon={Users} tone="blue" />
          <StatCard label="Active" value={stats.active} note={stats.total ? `${Math.round(stats.active / stats.total * 100)}% of team` : "No members yet"} icon={Check} tone="green" />
          <StatCard label="Idle" value={stats.idle} note={stats.total ? `${Math.round(stats.idle / stats.total * 100)}% of team` : "No members yet"} icon={Clock3} tone="amber" />
          <StatCard label="On leave" value={stats.leave} note={stats.total ? `${Math.round(stats.leave / stats.total * 100)}% of team` : "No members yet"} icon={UserRound} tone="rose" />
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.045)]">
          <div className="flex flex-col gap-3 border-b border-[#EDF0EE] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-col gap-2 sm:flex-row"><label className="relative w-full sm:w-72"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search people or contact details" aria-label="Search team members" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-9 text-sm outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" />{query && <button type="button" onClick={() => { setQuery(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#89958E] hover:bg-[#F0F4F1]"><X size={14} /></button>}</label><button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><SlidersHorizontal size={15} /> Filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button></div>
            <div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-xs font-medium text-[#78837D]">{filteredEmployees.length} {filteredEmployees.length === 1 ? "member" : "members"}</span><button type="button" onClick={exportCsv} disabled={!filteredEmployees.length || loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:bg-[#F8FAF9] disabled:cursor-not-allowed disabled:opacity-45"><Download size={15} /> Export</button></div>
          </div>

          {filtersOpen && <div className="grid gap-3 border-b border-[#EDF0EE] bg-[#FAFCFB] p-4 sm:grid-cols-3 sm:px-5"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Availability<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All statuses</option>{STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Designation<select value={designationFilter} onChange={(event) => { setDesignationFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All designations</option>{designations.map((designation) => <option key={designation}>{designation}</option>)}</select></label><div className="flex items-end"><button type="button" onClick={clearFilters} disabled={!activeFilters && !query} className="text-xs font-semibold text-[#00893D] hover:underline disabled:opacity-40">Clear filters</button><span className="ml-auto text-xs text-[#87938B]">{filteredEmployees.length} matching</span></div></div>}

          {loading ? <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-16 animate-pulse rounded-xl bg-[#F3F6F4]" />)}</div>
            : filteredEmployees.length === 0 ? <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><Users size={20} /></span><p className="mt-3 font-semibold text-[#26312B]">{error ? "Team data unavailable" : employees.length ? "No members match these filters" : `No members in the ${teamName} team yet`}</p><p className="mt-1 text-sm text-[#78837D]">{error ? "Refresh the page or try loading the team again." : employees.length ? "Adjust your search or clear the filters." : "Employees assigned to this department will appear here."}</p>{employees.length > 0 && <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button>}</div>
                : <><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="w-14 px-5 py-3.5">#</th><th className="px-4 py-3.5">{sortButton("name", "Employee")}</th><th className="px-4 py-3.5">{sortButton("email", "Email")}</th><th className="px-4 py-3.5">{sortButton("designation", "Designation")}</th><th className="px-4 py-3.5">Phone</th><th className="px-4 py-3.5">{sortButton("status", "Status")}</th><th className="w-20 px-4 py-3.5 text-right">Contact</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{pageRows.map((employee, index) => <TeamMemberRow key={employee.id} employee={employee} teamName={teamName} number={(currentPage - 1) * pageSize + index + 1} expanded={expanded.has(employee.id)} onToggle={() => setExpanded((current) => { const next = new Set(current); if (next.has(employee.id)) next.delete(employee.id); else next.add(employee.id); return next; })} />)}</tbody></table></div><footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows per page</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>Showing {filteredEmployees.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredEmployees.length)} of {filteredEmployees.length}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button></div></footer></>}
        </section>
      </div>
    </main>
  );
};

// JSX component references are not counted by this project's base rule.
// eslint-disable-next-line no-unused-vars
const StatCard = ({ label, value, note, icon: Icon, tone }) => {
  const tones = { blue: "bg-blue-50 text-blue-700", green: "bg-[#E8F5ED] text-[#00893D]", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700" };
  return <article className="flex items-center justify-between rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div><p className="text-sm font-medium text-[#78837D]">{label}</p><p className="mt-1 text-3xl font-bold tracking-tight text-[#1A211E]">{value}</p><p className="mt-1 text-xs text-[#87938B]">{note}</p></div><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={19} /></span></article>;
};

const TeamMemberRow = ({ employee, teamName, number, expanded, onToggle }) => {
  const initials = employee.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "T";
  const [imageFailed, setImageFailed] = useState(false);
  const statusStyle = STATUS_STYLES[employee.status] || "bg-slate-50 text-slate-700 ring-slate-200";
  return <>
    <tr className="group transition-colors hover:bg-[#FAFCFB]">
      <td className="px-5 py-4 text-sm font-medium text-[#78837D]">{number}</td>
      <td className="px-4 py-3.5"><div className="flex min-w-[190px] items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8F5ED] text-xs font-bold text-[#00893D]">{employee.avatar && !imageFailed ? <img src={employee.avatar} alt="" onError={() => setImageFailed(true)} className="h-full w-full object-cover" /> : initials}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#26312B]">{employee.name}</p><button type="button" aria-expanded={expanded} onClick={onToggle} className="mt-0.5 text-xs font-medium text-[#00893D] hover:underline">{expanded ? "Hide details" : "View details"}</button></div></div></td>
      <td className="px-4 py-4 text-sm text-[#526057]">{employee.email ? <a href={`mailto:${employee.email}`} className="hover:text-[#00893D] hover:underline">{employee.email}</a> : <span className="text-[#A0AAA4]">Not provided</span>}</td>
      <td className="px-4 py-4 text-sm text-[#526057]">{employee.designation}</td>
      <td className="px-4 py-4 text-sm tabular-nums text-[#526057]">{employee.phone || <span className="text-[#A0AAA4]">Not provided</span>}</td>
      <td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{employee.status}</span></td>
      <td className="px-4 py-4 text-right"><div className="inline-flex items-center gap-1">{employee.email && <a href={`mailto:${employee.email}`} aria-label={`Email ${employee.name}`} title="Send email" className="rounded-lg p-2 text-[#64716A] hover:bg-[#E8F5ED] hover:text-[#00893D]"><Mail size={16} /></a>}{employee.phone && <a href={`tel:${employee.phone.replace(/[^+\d]/g, "")}`} aria-label={`Call ${employee.name}`} title="Call" className="rounded-lg p-2 text-[#64716A] hover:bg-[#E8F5ED] hover:text-[#00893D]"><Phone size={16} /></a>}{!employee.email && !employee.phone && <span className="pr-2 text-xs text-[#A0AAA4]">—</span>}</div></td>
    </tr>
    {expanded && <tr className="bg-[#FAFCFB]"><td colSpan={7} className="px-5 pb-4 pt-0"><div className="grid gap-3 rounded-xl border border-[#E7ECE9] bg-white p-4 text-sm sm:grid-cols-3"><Detail label="Employee" value={employee.name} icon={UserRound} /><Detail label="Designation" value={employee.designation} icon={BriefcaseBusiness} /><Detail label="Department" value={teamName} icon={Users} /></div></td></tr>}
  </>;
};

// eslint-disable-next-line no-unused-vars
const Detail = ({ label, value, icon: Icon }) => <div className="flex items-start gap-2.5"><Icon size={15} className="mt-0.5 shrink-0 text-[#00893D]" /><div><p className="text-[11px] font-semibold uppercase tracking-wide text-[#87938B]">{label}</p><p className="mt-0.5 font-medium text-[#36423A]">{value || "Not provided"}</p></div></div>;

export default TeamPage;
