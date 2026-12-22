import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  CirclePlus, Eye, Filter, Mail, Pencil, RefreshCw, Search, SlidersHorizontal,
  Users, X,
} from "lucide-react";
import axiosInstance from "../../../components/common/AxiosInstance";
import EmployeeForm from "./EmployeeForm";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
const API_ORIGIN = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "");

const getEmployeePhoto = (employee) => {
  if (employee.avatar) return employee.avatar;
  if (employee.Photo) return `${API_ORIGIN}/uploads/${employee.Photo}`;
  return "";
};

const normalizeEmployee = (employee) => ({
  ...employee,
  EmpID: employee.EmpID ?? employee.EmpId ?? employee.id,
  Name: employee.Name ?? employee.FirstName ?? "",
  LastName: employee.LastName ?? "",
  Department: employee.Department ?? employee.department ?? "Unassigned",
  Status: employee.Status ?? employee.status ?? "Unknown",
  UserName: employee.UserName ?? employee.username ?? "",
  Designation: employee.Designation ?? employee.designation ?? "Employee",
});

const Avatar = ({ employee, size = "h-11 w-11" }) => {
  const [failed, setFailed] = useState(false);
  const name = `${employee.Name} ${employee.LastName}`.trim();
  const photo = getEmployeePhoto(employee);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "E";

  return (
    <span className={`${size} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8F5ED] text-sm font-bold text-[#00893D] ring-1 ring-[#D5E9DB]`}>
      {photo && !failed ? <img src={photo} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} /> : initials}
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const normalized = String(status || "Unknown").toLowerCase();
  const style = normalized === "active"
    ? "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]"
    : normalized === "idle"
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : normalized === "inactive"
        ? "bg-rose-50 text-rose-700 ring-rose-200"
        : "bg-slate-50 text-slate-600 ring-slate-200";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${style}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status || "Unknown"}</span>;
};

const EmployeeTable = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ field: "Name", direction: "asc" });
  const [dialog, setDialog] = useState(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await axiosInstance.get("/employee/all");
      const rows = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setEmployees(rows.map(normalizeEmployee));
    } catch (error) {
      if (error.response?.status === 404) {
        setEmployees([]);
      } else {
        setLoadError(error.response?.data?.message || "Employees couldn't be loaded. Check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  useEffect(() => {
    if (!dialog) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !dialogLoading) setDialog(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [dialog, dialogLoading]);

  const departments = useMemo(() => [...new Set(employees.map((employee) => employee.Department).filter((value) => value && value !== "Unassigned"))].sort((a, b) => a.localeCompare(b)), [employees]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesSearch = !query || [employee.EmpID, employee.Name, employee.LastName, employee.Email, employee.Mobile, employee.UserName, employee.Department, employee.Designation]
        .some((value) => String(value ?? "").toLowerCase().includes(query));
      const matchesDepartment = !department || employee.Department === department;
      const matchesStatus = !status || String(employee.Status).toLowerCase() === status.toLowerCase();
      return matchesSearch && matchesDepartment && matchesStatus;
    }).sort((a, b) => {
      const first = String(a[sort.field] ?? "").toLowerCase();
      const second = String(b[sort.field] ?? "").toLowerCase();
      return first.localeCompare(second, undefined, { numeric: true }) * (sort.direction === "asc" ? 1 : -1);
    });
  }, [employees, search, department, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredEmployees.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeFilters = Number(Boolean(search.trim())) + Number(Boolean(department)) + Number(Boolean(status));
  const stats = useMemo(() => ({
    total: employees.length,
    active: employees.filter((employee) => String(employee.Status).toLowerCase() === "active").length,
    idle: employees.filter((employee) => String(employee.Status).toLowerCase() === "idle").length,
  }), [employees]);

  const clearFilters = () => {
    setSearch("");
    setDepartment("");
    setStatus("");
    setPage(1);
  };

  const toggleSort = (field) => {
    setSort((current) => current.field === field
      ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
      : { field, direction: "asc" });
  };

  const openAdd = () => {
    setDialogError("");
    setDialog({ mode: "add", employee: null });
  };

  const openEmployee = async (employee, mode) => {
    setDialogError("");
    setDialogLoading(true);
    setDialog({ mode, employee });
    try {
      const response = await axiosInstance.get(`/employee/employee/${employee.EmpID}`);
      const details = normalizeEmployee(response.data?.data || response.data);
      setDialog((current) => current ? { ...current, employee: details } : current);
    } catch (error) {
      setDialogError(error.response?.data?.message || "Full employee details could not be loaded.");
    } finally {
      setDialogLoading(false);
    }
  };

  const closeDialog = () => {
    if (!dialogLoading) {
      setDialog(null);
      setDialogError("");
    }
  };

  const handleSuccess = async (message) => {
    setDialog(null);
    setDialogError("");
    await fetchEmployees();
    await Swal.fire({
      icon: "success",
      title: message,
      timer: 1800,
      showConfirmButton: false,
      background: "#fff",
      color: "#1A211E",
      iconColor: "#00893D",
    });
  };

  const selectClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-bold tracking-[0.16em] text-[#00893D]">PEOPLE</p>
            <h1 className="text-3xl font-bold tracking-tight text-[#1A211E]">Employees</h1>
            <p className="mt-1 text-sm text-[#64716A]">Manage employee profiles, departments and account status.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={fetchEmployees} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-4 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:bg-[#F9FCFA] disabled:opacity-50">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button type="button" onClick={openAdd} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]">
              <CirclePlus size={17} /> Add employee
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "All employees", value: stats.total, detail: "In your directory", icon: Users, tone: "bg-[#E8F5ED] text-[#00893D]" },
            { label: "Active", value: stats.active, detail: "Available accounts", icon: CirclePlus, tone: "bg-emerald-50 text-emerald-700" },
            { label: "Idle", value: stats.idle, detail: "Need a check-in", icon: SlidersHorizontal, tone: "bg-amber-50 text-amber-700" },
          // JSX component references are not counted by this project's base rule.
          // eslint-disable-next-line no-unused-vars
          ].map(({ label, value, detail, icon: Icon, tone }) => (
            <article key={label} className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-[#68756E]">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">{loading ? <span className="inline-block h-7 w-10 animate-pulse rounded bg-[#EEF2F0]" /> : value}</p><p className="mt-0.5 text-xs text-[#8A9690]">{detail}</p></div>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></span>
              </div>
            </article>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.04)]">
          <div className="flex flex-col gap-4 border-b border-[#EDF0EE] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="text-lg font-bold text-[#1A211E]">Employee directory</h2><p className="mt-0.5 text-sm text-[#78837D]">Search, filter or open a profile to make changes.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
                <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" />
                <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search people, email, ID…" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-9 text-sm text-[#1A211E] outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" aria-label="Search employees" />
                {search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#89958E] hover:bg-[#EEF5F0] hover:text-[#00893D]"><X size={15} /></button>}
              </label>
              <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition ${filtersOpen || activeFilters ? "border-[#B9DCC6] bg-[#F1F8F3] text-[#006B30]" : "border-[#D6DDD9] bg-white text-[#56625C] hover:bg-[#F8FAF9]"}`}>
                <Filter size={16} /> Filters {activeFilters > 0 && <span className="rounded-full bg-[#00893D] px-1.5 text-[11px] leading-5 text-white">{activeFilters}</span>}<ChevronDown size={15} className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`} />
              </button>
            </div>
          </div>

          {filtersOpen && (
            <div className="flex flex-col gap-3 border-b border-[#EDF0EE] bg-[#FAFCFB] px-4 py-4 sm:flex-row sm:items-end sm:px-5">
              <label className="grid gap-1.5 text-xs font-semibold text-[#68756E]">Department
                <select value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }} className={selectClass}><option value="">All departments</option>{departments.map((item) => <option key={item} value={item}>{item}</option>)}</select>
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#68756E]">Status
                <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className={selectClass}><option value="">All statuses</option><option value="Active">Active</option><option value="Idle">Idle</option><option value="Inactive">Inactive</option></select>
              </label>
              {activeFilters > 0 && <button type="button" onClick={clearFilters} className="h-10 self-end px-2 text-sm font-semibold text-[#00893D] hover:underline">Clear all</button>}
              <p className="self-center text-xs text-[#8A9690] sm:ml-auto">{filteredEmployees.length} {filteredEmployees.length === 1 ? "result" : "results"}</p>
            </div>
          )}

          {loadError && <div role="alert" className="m-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{loadError}</span><button type="button" onClick={fetchEmployees} className="self-start font-semibold hover:underline">Try again</button></div>}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[790px] border-collapse text-left">
              <thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]">
                <tr>
                  <th className="w-16 px-5 py-3.5">#</th>
                  <th className="px-4 py-3.5"><button type="button" onClick={() => toggleSort("EmpID")} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">Emp ID <span className="text-[#00893D]">{sort.field === "EmpID" ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button></th>
                  <th className="px-4 py-3.5"><button type="button" onClick={() => toggleSort("Name")} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">Employee <span className="text-[#00893D]">{sort.field === "Name" ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button></th>
                  <th className="px-4 py-3.5"><button type="button" onClick={() => toggleSort("Department")} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">Department <span className="text-[#00893D]">{sort.field === "Department" ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span></button></th>
                  <th className="px-4 py-3.5">Email / username</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EF]">
                {loading && employees.length === 0 && Array.from({ length: 5 }, (_, index) => <tr key={`loading-${index}`}><td colSpan={7} className="px-5 py-4"><div className="h-10 animate-pulse rounded-lg bg-[#F3F6F4]" /></td></tr>)}
                {!loading && !loadError && pageRows.length === 0 && <tr><td colSpan={7} className="px-5 py-16 text-center"><div className="mx-auto flex max-w-sm flex-col items-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5ED] text-[#00893D]"><Users size={22} /></span><p className="mt-3 font-semibold text-[#26312B]">{employees.length ? "No employees match your search" : "Your directory is empty"}</p><p className="mt-1 text-sm text-[#78837D]">{employees.length ? "Try a different search or clear the filters." : "Add your first employee to get started."}</p>{employees.length ? <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button> : <button type="button" onClick={openAdd} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00893D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006B30]"><CirclePlus size={16} /> Add employee</button>}</div></td></tr>}
                {pageRows.map((employee, index) => (
                  <tr key={employee.EmpID} className="group transition-colors hover:bg-[#FAFCFB]">
                    <td className="px-5 py-4 text-sm text-[#9AA49E]">{(currentPage - 1) * pageSize + index + 1}</td>
                    <td className="px-4 py-4 text-sm font-semibold tabular-nums text-[#4D5A53]">{employee.EmpID ?? "—"}</td>
                    <td className="px-4 py-4"><div className="flex min-w-[210px] items-center gap-3"><Avatar employee={employee} /><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1A211E]">{employee.Name} {employee.LastName}</p><p className="mt-0.5 truncate text-xs text-[#839088]">{employee.Designation || "Employee"}</p></div></div></td>
                    <td className="px-4 py-4 text-sm text-[#526057]">{employee.Department || "Unassigned"}</td>
                    <td className="px-4 py-4 text-sm text-[#526057]">{employee.UserName || employee.Email || <span className="text-[#A0AAA4]">—</span>}</td>
                    <td className="px-4 py-4"><StatusBadge status={employee.Status} /></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1.5"><button type="button" onClick={() => openEmployee(employee, "view")} aria-label={`View ${employee.Name} ${employee.LastName}`} title="View profile" className="rounded-lg p-2 text-[#69776F] transition hover:bg-[#E8F5ED] hover:text-[#00893D] focus-visible:outline-2 focus-visible:outline-[#00893D]"><Eye size={17} /></button><button type="button" onClick={() => openEmployee(employee, "edit")} aria-label={`Edit ${employee.Name} ${employee.LastName}`} title="Edit employee" className="rounded-lg p-2 text-[#69776F] transition hover:bg-[#E8F5ED] hover:text-[#00893D] focus-visible:outline-2 focus-visible:outline-[#00893D]"><Pencil size={16} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows per page</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43] outline-none focus:border-[#00893D]">{PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}</select><span className="ml-1">{filteredEmployees.length === 0 ? "0 employees" : `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filteredEmployees.length)} of ${filteredEmployees.length}`}</span></div>
            <div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:cursor-not-allowed disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:cursor-not-allowed disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:cursor-not-allowed disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:cursor-not-allowed disabled:opacity-35"><ChevronsRight size={17} /></button></div>
          </footer>
        </section>
      </div>

      {dialog && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#101915]/50 p-3 backdrop-blur-[3px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="employee-dialog-title" className="flex max-h-[min(92vh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]">
            <header className="flex items-center justify-between border-b border-[#E8ECE9] bg-[#FBFCFB] px-5 py-4 sm:px-6">
              <div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">EMPLOYEE DIRECTORY</p><h2 id="employee-dialog-title" className="mt-1 text-lg font-bold text-[#1A211E]">{dialog.mode === "add" ? "Add employee" : dialog.mode === "edit" ? "Edit employee" : "Employee profile"}</h2></div>
              <button type="button" onClick={closeDialog} disabled={dialogLoading} aria-label="Close dialog" className="rounded-xl p-2 text-[#65726B] transition hover:bg-[#EEF2F0] hover:text-[#1A211E] disabled:opacity-40"><X size={19} /></button>
            </header>
            {dialogError && <div role="alert" className="mx-5 mt-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-6 sm:flex-row sm:items-center sm:justify-between"><span>{dialogError}</span>{dialog.mode !== "add" && <button type="button" onClick={() => openEmployee(dialog.employee, dialog.mode)} className="self-start font-semibold text-rose-800 hover:underline">Try again</button>}</div>}
            {dialogLoading ? <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[#78837D]"><RefreshCw size={17} className="animate-spin text-[#00893D]" /> Loading profile…</div> : !dialogError && <div className="overflow-y-auto p-4 sm:p-6"><EmployeeForm initialValues={dialog.employee} mode={dialog.mode} onSuccess={() => handleSuccess(dialog.mode === "add" ? "Employee added" : "Employee updated")} onCancel={closeDialog} /></div>}
          </section>
        </div>
      )}
    </section>
  );
};

export default EmployeeTable;
