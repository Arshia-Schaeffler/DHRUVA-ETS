import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../components/common/AxiosInstance";
import Swal from "sweetalert2";
import {
  ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, Check, CheckCircle2,
  ChevronLeft, ChevronRight, CirclePlus, Clock3, Download, FileClock,
  Bell, HeartPulse, LoaderCircle, Search, ShieldCheck, SlidersHorizontal, Umbrella, X, XCircle,
} from "lucide-react";

const LEAVE_TYPES = ["Casual Leave", "Sick Leave", "Earned Leave", "Comp Off"];
const STATUSES = ["Pending", "Approved", "Rejected"];
const PAGE_SIZES = [10, 20, 50];
const statusClass = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Approved: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};

const getRows = (response) => Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [];
const dateInputValue = (date = new Date()) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};
const dayCount = (start, end) => {
  if (!start || !end || end < start) return 0;
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  return Math.floor((to - from) / 86400000) + 1;
};
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
const compareValues = (a, b) => String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });

const Leave = () => {
  const { auth, user } = useAuth();
  const role = String(auth?.role || "User").toLowerCase();
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const canReview = isAdmin || isManager;
  const empId = auth?.empId;
  const name = [user?.FirstName, user?.LastName].filter(Boolean).join(" ") || "Your";

  const [requests, setRequests] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({ totalLeaves: 24, used: 0, remaining: 24, compOff: 0 });
  const [employeeSummaries, setEmployeeSummaries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ EmpId: "", LeaveType: "", StartDate: "", EndDate: "", Reason: "" });
  const [activeView, setActiveView] = useState(isManager ? "team" : "all");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ field: "StartDate", direction: "desc" });

  const fetchData = useCallback(async (isRefresh = false) => {
    setError("");
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const requestEndpoint = isAdmin ? "/employee/leave/all" : isManager ? "/employee/leave/manager/leaves" : "/employee/leave/my-leaves";
      const requestsToMake = [axiosInstance.get(requestEndpoint)];
      if (!isAdmin) requestsToMake.push(axiosInstance.get("/employee/leave/stats"));
      if (isManager) requestsToMake.push(axiosInstance.get("/employee/leave/my-leaves"));
      if (isAdmin) {
        requestsToMake.push(axiosInstance.get("/employee/leave/all/stats"));
        requestsToMake.push(axiosInstance.get("/employee/all"));
      }
      const results = await Promise.all(requestsToMake);
      setRequests(getRows(results[0].data));
      let index = 1;
      if (!isAdmin) setStats({ totalLeaves: 24, used: 0, remaining: 24, compOff: 0, ...(results[index++].data || {}) });
      if (isManager) setMyRequests(getRows(results[index++].data));
      if (isAdmin) {
        setEmployeeSummaries(getRows(results[index++].data));
        setEmployees(getRows(results[index++].data).map((employee) => ({
          ...employee,
          EmpId: employee.EmpId ?? employee.EmpID,
          FirstName: employee.FirstName ?? employee.Name,
          LastName: employee.LastName ?? "",
        })));
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Leave information couldn’t be loaded. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, isManager]);

  useEffect(() => { if (empId) fetchData(); }, [empId, fetchData]);

  const fetchNotifications = useCallback(async () => {
    try { const response = await axiosInstance.get("/employee/leave/notifications"); setNotifications(getRows(response.data)); } catch { setNotifications([]); }
  }, []);
  useEffect(() => {
    if (!empId) return undefined;
    fetchNotifications();
    const timer = window.setInterval(fetchNotifications, 30000);
    return () => window.clearInterval(timer);
  }, [empId, fetchNotifications]);

  const currentRequests = useMemo(() => {
    if (isManager && activeView === "mine") return myRequests;
    return requests;
  }, [activeView, isManager, myRequests, requests]);

  const normalizedRequests = useMemo(() => currentRequests.map((item) => ({
    ...item,
    EmployeeName: item.EmployeeName || [item.User?.FirstName, item.User?.LastName].filter(Boolean).join(" ") || name,
    Status: item.Status || "Pending",
    TotalDays: Number(item.TotalDays) || dayCount(String(item.StartDate || "").slice(0, 10), String(item.EndDate || "").slice(0, 10)),
  })), [currentRequests, name]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return normalizedRequests.filter((item) => {
      const matchesText = !needle || [item.EmployeeName, item.LeaveType, item.Reason, item.Status, item.EmpId]
        .some((value) => String(value ?? "").toLowerCase().includes(needle));
      return matchesText && (!statusFilter || item.Status === statusFilter) && (!typeFilter || item.LeaveType === typeFilter);
    }).sort((a, b) => compareValues(a[sort.field], b[sort.field]) * (sort.direction === "asc" ? 1 : -1));
  }, [normalizedRequests, query, statusFilter, typeFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(statusFilter)) + Number(Boolean(typeFilter));
  const formDays = dayCount(form.StartDate, form.EndDate);

  const clearFilters = () => { setQuery(""); setStatusFilter(""); setTypeFilter(""); setPage(1); };
  const setFormField = (event) => { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); setFormError(""); };
  const openForm = () => {
    setForm({ EmpId: isAdmin ? "" : String(empId || ""), LeaveType: "", StartDate: "", EndDate: "", Reason: "" });
    setFormError("");
    setFormOpen(true);
  };

  const submitLeave = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.LeaveType) { setFormError("Choose a leave type to continue."); return; }
    if (!form.StartDate || !form.EndDate) { setFormError("Choose both a start and end date."); return; }
    if (form.EndDate < form.StartDate) { setFormError("End date must be on or after the start date."); return; }
    if (isAdmin && !form.EmpId) { setFormError("Choose the employee this request is for."); return; }
    if (form.Reason.trim().length < 10) { setFormError("Add a short reason (at least 10 characters) so the reviewer has context."); return; }
    setSaving(true);
    try {
      await axiosInstance.post("/employee/leave/apply", {
        EmpId: isAdmin ? Number(form.EmpId) : empId,
        LeaveType: form.LeaveType,
        StartDate: form.StartDate,
        EndDate: form.EndDate,
        Reason: form.Reason.trim(),
      });
      setFormOpen(false);
      await fetchData(true);
      await Swal.fire({ title: "Request submitted", text: `Your ${form.LeaveType.toLowerCase()} request for ${formDays} ${formDays === 1 ? "day" : "days"} is pending review.`, icon: "success", confirmButtonColor: "#00893D" });
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || "Leave request couldn’t be submitted. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const reviewRequest = async (leave, nextStatus) => {
    const result = await Swal.fire({
      title: `${nextStatus} this request?`,
      text: `${leave.EmployeeName} · ${leave.LeaveType} · ${leave.TotalDays} ${leave.TotalDays === 1 ? "day" : "days"}`,
      icon: nextStatus === "Approved" ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: nextStatus === "Approved" ? "#00893D" : "#C2414B",
      cancelButtonColor: "#87938B",
      confirmButtonText: `Yes, ${nextStatus.toLowerCase()}`,
      cancelButtonText: "Keep pending",
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;
    try {
      await axiosInstance.put(`/employee/leave/status/${leave.LeaveId}`, { Status: nextStatus });
      await fetchData(true);
      await fetchNotifications();
      Swal.fire({ title: "Request updated", text: `The leave request was ${nextStatus.toLowerCase()}.`, icon: "success", confirmButtonColor: "#00893D" });
    } catch (requestError) {
      Swal.fire({ title: "Couldn’t update request", text: requestError.response?.data?.message || "Please refresh and try again.", icon: "error", confirmButtonColor: "#00893D" });
    }
  };

  const exportCsv = () => {
    const rows = filtered.map((item) => [item.EmployeeName, item.EmpId, item.LeaveType, item.StartDate, item.EndDate, item.TotalDays, item.Reason, item.Status]);
    const csv = [["Employee", "Employee ID", "Leave type", "Start date", "End date", "Days", "Reason", "Status"], ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${role}-leave-requests.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const toggleSort = (field) => setSort((current) => current.field === field ? { field, direction: current.direction === "asc" ? "desc" : "asc" } : { field, direction: "asc" });
  const sortButton = (field, label) => <button type="button" onClick={() => toggleSort(field)} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">{label}{sort.field === field ? sort.direction === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} /> : <ArrowUpDown size={13} className="opacity-40" />}</button>;

  const title = isAdmin ? "Leave administration" : isManager ? "Leave & approvals" : "Leave & time off";
  const subtitle = isAdmin ? "Review requests and track leave usage across the organisation." : isManager ? "Track your time off and review requests from your team." : "Plan time away, check your allowance and track each request.";

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[11px] font-bold tracking-[0.16em] text-[#00893D]">PEOPLE &amp; TIME OFF</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">{title}</h1><p className="mt-1 max-w-2xl text-sm text-[#64716A]">{subtitle}</p></div><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => fetchData(true)} disabled={refreshing} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:text-[#007A36] disabled:opacity-50"><LoaderCircle size={15} className={refreshing ? "animate-spin" : "hidden"} /><CalendarDays size={15} className={refreshing ? "hidden" : ""} /> Refresh</button><button type="button" onClick={openForm} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white transition hover:bg-[#006B30]"><CirclePlus size={16} /> {isAdmin ? "Apply for employee" : "Apply for leave"}</button></div></header>

        {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"><p className="flex-1">{error}</p><button type="button" onClick={() => fetchData(true)} className="inline-flex items-center gap-1.5 self-start font-semibold hover:underline"><LoaderCircle size={14} className={refreshing ? "animate-spin" : ""} /> Retry</button></div>}

        {notifications.length > 0 && <section aria-label="Notifications" className="rounded-2xl border border-[#DDE9E1] bg-white p-4"><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#26312B]"><Bell size={16} className="text-[#00893D]" /> Notifications <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs text-[#007A36]">{notifications.filter((item) => !item.IsRead).length} new</span></div><div className="divide-y divide-[#EEF1EF]">{notifications.slice(0, 5).map((notification) => <button key={notification.NotificationId} type="button" onClick={async () => { if (!notification.IsRead) { await axiosInstance.patch(`/employee/leave/notifications/${notification.NotificationId}/read`); await fetchNotifications(); } }} className={`block w-full rounded-lg px-2 py-2 text-left ${notification.IsRead ? "text-[#758179]" : "bg-[#F7FAF8] text-[#344139]"}`}><span className="block text-sm font-semibold">{notification.Title}</span><span className="mt-0.5 block text-xs">{notification.Message}</span></button>)}</div></section>}

        {isAdmin ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="All requests" value={requests.length} note="Across all employees" icon={FileClock} tone="blue" loading={loading} /><StatCard label="Pending review" value={requests.filter((item) => (item.Status || "Pending") === "Pending").length} note="Needs a decision" icon={Clock3} tone="amber" loading={loading} /><StatCard label="Approved" value={requests.filter((item) => item.Status === "Approved").length} note="Current records" icon={CheckCircle2} tone="green" loading={loading} /><StatCard label="Rejected" value={requests.filter((item) => item.Status === "Rejected").length} note="Current records" icon={XCircle} tone="rose" loading={loading} /></div>
          : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Annual allowance" value={stats.totalLeaves ?? 24} note="Calendar days available" icon={CalendarDays} tone="blue" loading={loading} /><StatCard label="Approved days used" value={stats.used ?? 0} note="Approved requests" icon={CheckCircle2} tone="rose" loading={loading} /><StatCard label="Days remaining" value={stats.remaining ?? 24} note="Current allowance" icon={Umbrella} tone="green" loading={loading} /><StatCard label="Comp-off days" value={stats.compOff ?? 0} note="Approved comp-off" icon={HeartPulse} tone="amber" loading={loading} /></div>}

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.045)]">
          <div className="flex flex-col gap-4 border-b border-[#EDF0EE] p-4 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div><h2 className="text-lg font-bold text-[#1A211E]">{isManager && activeView === "mine" ? "My leave requests" : isManager ? "Team requests" : isAdmin ? "Leave requests" : "My leave requests"}</h2><p className="mt-0.5 text-sm text-[#78837D]">{isManager && activeView === "team" ? "Review requests from employees in your department." : "Search, filter and follow the status of each request."}</p></div>
              {isManager && <div role="tablist" aria-label="Leave request view" className="inline-flex w-fit rounded-xl bg-[#EEF2F0] p-1"><ViewTab active={activeView === "team"} onClick={() => { setActiveView("team"); setPage(1); }}>Team requests <span>{requests.length}</span></ViewTab><ViewTab active={activeView === "mine"} onClick={() => { setActiveView("mine"); setPage(1); }}>My requests <span>{myRequests.length}</span></ViewTab></div>}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-col gap-2 sm:flex-row"><label className="relative w-full sm:w-72"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search employee, type or reason" aria-label="Search leave requests" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-9 text-sm outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" />{query && <button type="button" onClick={() => { setQuery(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#89958E] hover:bg-[#F0F4F1]"><X size={14} /></button>}</label><button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}><SlidersHorizontal size={15} /> Filters{activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}</button></div><div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-xs font-medium text-[#78837D]">{filtered.length} {filtered.length === 1 ? "request" : "requests"}</span><button type="button" onClick={exportCsv} disabled={!filtered.length || loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] hover:bg-[#F8FAF9] disabled:cursor-not-allowed disabled:opacity-45"><Download size={15} /> Export</button></div></div>
          </div>

          {filtersOpen && <div className="grid gap-3 border-b border-[#EDF0EE] bg-[#FAFCFB] p-4 sm:grid-cols-3 sm:px-5"><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Status<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-[#64716A]">Leave type<select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} className={selectClass}><option value="">All leave types</option>{LEAVE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label><div className="flex items-end"><button type="button" onClick={clearFilters} disabled={!activeFilters && !query} className="text-xs font-semibold text-[#00893D] hover:underline disabled:opacity-40">Clear filters</button><span className="ml-auto text-xs text-[#87938B]">{filtered.length} matching</span></div></div>}

          {loading ? <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-16 animate-pulse rounded-xl bg-[#F3F6F4]" />)}</div>
            : filtered.length === 0 ? <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><CalendarDays size={20} /></span><p className="mt-3 font-semibold text-[#26312B]">{normalizedRequests.length ? "No requests match these filters" : "No leave requests yet"}</p><p className="mt-1 text-sm text-[#78837D]">{normalizedRequests.length ? "Try a different search or clear the filters." : isManager && activeView === "team" ? "Team requests will appear here when employees apply." : "When a leave request is submitted, its status and dates will appear here."}</p>{normalizedRequests.length ? <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button> : activeView !== "team" && <button type="button" onClick={openForm} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00893D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006B30]"><CirclePlus size={15} /> {isAdmin ? "Apply for employee" : "Apply for leave"}</button>}</div>
              : <><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr>{(isAdmin || (isManager && activeView === "team")) && <th className="px-4 py-3.5">{sortButton("EmployeeName", "Employee")}</th>}<th className="px-4 py-3.5">{sortButton("LeaveType", "Leave type")}</th><th className="px-4 py-3.5">{sortButton("StartDate", "Dates")}</th><th className="px-4 py-3.5">Days</th><th className="px-4 py-3.5">Reason</th><th className="px-4 py-3.5">{sortButton("Status", "Status")}</th>{canReview && activeView !== "mine" && <th className="px-4 py-3.5 text-right">Review</th>}</tr></thead><tbody className="divide-y divide-[#EEF1EF]">{pageRows.map((item) => <LeaveRow key={item.LeaveId} item={item} showEmployee={isAdmin || (isManager && activeView === "team")} showActions={canReview && activeView !== "mine" && item.Status === "Pending" && (isManager ? !item.ManagerStatus || item.ManagerStatus === "Pending" : item.ManagerStatus === "Approved" && item.AdminStatus === "Pending")} onReview={reviewRequest} />)}</tbody></table></div><footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button></div></footer></>}
        </section>

        {isAdmin && <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_3px_14px_rgba(26,33,30,0.035)]"><header className="border-b border-[#EDF0EE] px-4 py-4 sm:px-5"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#00893D]" /><div><h2 className="text-base font-bold text-[#1A211E]">Employee leave allowance</h2><p className="mt-0.5 text-sm text-[#78837D]">Approved leave usage and remaining balance.</p></div></div></header>{loading ? <div className="space-y-3 p-4">{Array.from({ length: 3 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-[#F3F6F4]" />)}</div> : employeeSummaries.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">ID</th><th className="px-4 py-3">Allowance</th><th className="px-4 py-3">Used</th><th className="px-4 py-3">Remaining</th><th className="px-4 py-3">Comp-off</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">{employeeSummaries.map((item) => <tr key={item.EmpId} className="hover:bg-[#FAFCFB]"><td className="px-4 py-3 text-sm font-semibold text-[#334139]">{item.EmployeeName}</td><td className="px-4 py-3 text-sm text-[#64716A]">{item.EmpId}</td><td className="px-4 py-3 text-sm text-[#64716A]">{item.totalLeaves} days</td><td className="px-4 py-3 text-sm font-semibold text-[#A3444B]">{item.used} days</td><td className="px-4 py-3 text-sm font-semibold text-[#007A36]">{item.remaining} days</td><td className="px-4 py-3 text-sm text-[#64716A]">{item.compOff} days</td></tr>)}</tbody></table></div> : <p className="px-5 py-10 text-center text-sm text-[#78837D]">No allowance data available.</p>}</section>}
      </div>

      {formOpen && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#17201C]/50 p-3 backdrop-blur-[3px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="leave-form-title" className="flex max-h-[min(94vh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]"><header className="flex items-start justify-between border-b border-[#E8ECE9] bg-[#FAFCFB] px-5 py-4 sm:px-6"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">LEAVE REQUEST</p><h2 id="leave-form-title" className="mt-1 text-lg font-bold text-[#1A211E]">{isAdmin ? "Apply on behalf of an employee" : "Apply for leave"}</h2><p className="mt-0.5 text-xs text-[#78837D]">Choose dates and tell the reviewer what they need to know.</p></div><button type="button" onClick={() => setFormOpen(false)} disabled={saving} aria-label="Close leave form" className="rounded-xl p-2 text-[#65726B] transition hover:bg-[#EEF2F0] hover:text-[#1A211E] disabled:opacity-40"><X size={19} /></button></header>
        <form onSubmit={submitLeave} noValidate className="overflow-y-auto p-4 sm:p-6"><div className="grid gap-4 sm:grid-cols-2">{isAdmin && <Field label="Employee" htmlFor="leave-employee"><select id="leave-employee" name="EmpId" value={form.EmpId} onChange={setFormField} className={inputClass}><option value="">Select employee</option>{employees.map((employee) => <option key={employee.EmpId} value={employee.EmpId}>{[employee.FirstName, employee.LastName].filter(Boolean).join(" ")} · ID {employee.EmpId}</option>)}</select></Field>}<Field label="Leave type" htmlFor="leave-type"><select id="leave-type" name="LeaveType" value={form.LeaveType} onChange={setFormField} className={inputClass}><option value="">Choose a leave type</option>{LEAVE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="Start date" htmlFor="leave-start"><input id="leave-start" type="date" name="StartDate" min={dateInputValue()} value={form.StartDate} onChange={setFormField} className={inputClass} /></Field><Field label="End date" htmlFor="leave-end"><input id="leave-end" type="date" name="EndDate" min={form.StartDate || dateInputValue()} value={form.EndDate} onChange={setFormField} className={inputClass} /></Field><div className="flex items-end"><div className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[#E5EAE7] bg-[#F7F9F8] px-3 text-sm"><CalendarDays size={16} className="text-[#00893D]" /><span className="text-[#64716A]">Duration</span><strong className="ml-auto text-[#26312B]">{formDays || 0} {formDays === 1 ? "calendar day" : "calendar days"}</strong></div></div><div className="sm:col-span-2"><Field label="Reason" htmlFor="leave-reason"><textarea id="leave-reason" name="Reason" rows={4} maxLength={500} value={form.Reason} onChange={setFormField} placeholder="Share a short reason for this request…" className={`${inputClass} h-auto min-h-28 resize-y py-3`} /></Field><p className="mt-1 text-right text-[11px] text-[#98A29C]">{form.Reason.length}/500 · at least 10 characters</p></div></div>{formError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{formError}</p>}<footer className="mt-6 flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setFormOpen(false)} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <CirclePlus size={16} />}{saving ? "Submitting…" : "Submit request"}</button></footer></form></section></div>}
    </main>
  );
};

const inputClass = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";
const selectClass = inputClass;
const Field = ({ label, htmlFor, children }) => <div className="min-w-0"><label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label>{children}</div>;
const ViewTab = ({ active, onClick, children }) => <button type="button" role="tab" aria-selected={active} onClick={onClick} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${active ? "bg-white text-[#007A36] shadow-sm" : "text-[#68756E] hover:text-[#26312B]"}`}>{children}</button>;
const StatCard = ({ label, value, note, icon: Icon, tone, loading }) => {
  const tones = { blue: "bg-blue-50 text-blue-700", green: "bg-[#E8F5ED] text-[#00893D]", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700" };
  return <article className="flex items-center justify-between rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div><p className="text-sm font-medium text-[#78837D]">{label}</p><p className="mt-1 text-3xl font-bold tracking-tight text-[#1A211E]">{loading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-[#EEF2F0]" /> : value}</p><p className="mt-1 text-xs text-[#87938B]">{note}</p></div><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{createElement(Icon, { size: 19 })}</span></article>;
};
const LeaveRow = ({ item, showEmployee, showActions, onReview }) => <tr className="align-top transition-colors hover:bg-[#FAFCFB]">{showEmployee && <td className="px-4 py-4"><p className="text-sm font-semibold text-[#26312B]">{item.EmployeeName}</p><p className="mt-0.5 text-xs text-[#87938B]">Employee ID {item.EmpId}</p></td>}<td className="px-4 py-4"><span className="inline-flex items-center gap-2 text-sm font-semibold text-[#344139]"><span className="h-2 w-2 rounded-full bg-[#00893D]" />{item.LeaveType || "Leave"}</span></td><td className="whitespace-nowrap px-4 py-4 text-sm text-[#526057]">{formatDate(item.StartDate)}<span className="px-1 text-[#9AA49E]">–</span>{formatDate(item.EndDate)}</td><td className="whitespace-nowrap px-4 py-4 text-sm font-semibold tabular-nums text-[#344139]">{item.TotalDays} {item.TotalDays === 1 ? "day" : "days"}</td><td className="max-w-[260px] px-4 py-4"><p className="line-clamp-2 text-sm text-[#526057]" title={item.Reason}>{item.Reason || "No reason provided"}</p></td><td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass[item.Status] || statusClass.Pending}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{item.Status}</span></td>{showActions && <td className="px-4 py-3.5"><div className="flex justify-end gap-1.5"><button type="button" onClick={() => onReview(item, "Approved")} aria-label={`Approve leave request from ${item.EmployeeName}`} title="Approve request" className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#BFE2CB] bg-[#F3F9F5] px-2.5 text-xs font-semibold text-[#007A36] transition hover:bg-[#E5F3E9]"><Check size={13} /> Approve</button><button type="button" onClick={() => onReview(item, "Rejected")} aria-label={`Reject leave request from ${item.EmployeeName}`} title="Reject request" className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"><X size={13} /> Reject</button></div></td>}</tr>;

export default Leave;
