import { createElement, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft,
  CheckCircle2, ChevronsRight, CirclePlus, Filter, FolderKanban, RefreshCw, Search, X,
} from "lucide-react";
import useAuth from "../../hooks/useAuth";
import {
  GET_ALL_PROJECTS_DETAILS,
  GET_PROJECTS_BY_MANAGER_ID,
  GET_PROJECTS_BY_USER_ID,
} from "../../utils/Strings";
import ProjectCard from "./ProjectCard";
import ProjectForm from "./ProjectForm";
import useAxios from "../../hooks/useAxios";

const PAGE_SIZE_OPTIONS = [8, 12, 24];

const Projects = () => {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const role = auth?.role || localStorage.getItem("role") || "User";
  const canManage = role === "Admin" || role === "Manager";
  const api = role === "Manager" ? GET_PROJECTS_BY_MANAGER_ID : role === "User" ? GET_PROJECTS_BY_USER_ID : GET_ALL_PROJECTS_DETAILS;

  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [showModal, setShowModal] = useState(false);
  const [objectToEdit, setObjectToEdit] = useState(null);
  const [formMode, setFormMode] = useState("create");

  const { data: projectData, loading, error, refetch } = useAxios(
    api,
    { params: role === "Admin" ? {} : { department: auth?.department } },
    true,
    [reload]
  );

  const projects = useMemo(() => {
    const rows = Array.isArray(projectData) ? projectData : Array.isArray(projectData?.data) ? projectData.data : [];
    return rows.map((project) => ({ ...project, CompletionStatus: project.CompletionStatus || "Pending" }));
  }, [projectData]);

  useEffect(() => {
    if (!showModal) return undefined;
    const handleKeyDown = (event) => { if (event.key === "Escape") setShowModal(false); };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showModal]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const rows = projects.filter((project) => {
      const matchesSearch = !needle || [project.ProjectName, project.ProjectCode, project.Department, project.Manager]
        .some((value) => String(value ?? "").toLowerCase().includes(needle));
      return matchesSearch && (statusFilter === "All" || project.CompletionStatus === statusFilter);
    });
    return rows.sort((a, b) => {
      if (sortBy === "start") return String(b.ProjectStartDate || "").localeCompare(String(a.ProjectStartDate || ""));
      if (sortBy === "end") return String(a.ProjectEndDate || "9999-12-31").localeCompare(String(b.ProjectEndDate || "9999-12-31"));
      if (sortBy === "status") return String(a.CompletionStatus || "").localeCompare(String(b.CompletionStatus || ""));
      return String(a.ProjectName || "").localeCompare(String(b.ProjectName || ""), undefined, { sensitivity: "base" });
    });
  }, [projects, search, statusFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const summary = useMemo(() => ({
    total: projects.length,
    active: projects.filter((project) => project.CompletionStatus === "In Progress").length,
    pending: projects.filter((project) => project.CompletionStatus === "Pending").length,
    completed: projects.filter((project) => project.CompletionStatus === "Completed").length,
  }), [projects]);

  const openCreate = () => {
    setFormMode("create");
    setObjectToEdit(null);
    setShowModal(true);
  };

  const openEdit = (project) => {
    setFormMode("edit");
    setObjectToEdit(project);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setObjectToEdit(null);
  };

  const handleSaved = () => {
    closeModal();
    setReload((value) => value + 1);
  };

  const handleView = (projectId) => navigate(`/${String(role).toLowerCase()}/project-details/${projectId}`);
  const clearFilters = () => { setSearch(""); setStatusFilter("All"); setPage(1); };
  const selectClass = "h-10 rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#26312B] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="mb-1 text-xs font-bold tracking-[0.16em] text-[#00893D]">DELIVERY WORKSPACE</p><h1 className="text-3xl font-bold tracking-tight text-[#1A211E]">Projects</h1><p className="mt-1 text-sm text-[#64716A]">See project ownership, dates, teams and current stage in one place.</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => refetch()} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:bg-[#F9FCFA] disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh</button>
            {canManage && <button type="button" onClick={openCreate} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]"><CirclePlus size={16} /> New project</button>}
          </div>
        </header>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Projects you can access", value: summary.total, icon: FolderKanban, tone: "bg-[#E8F5ED] text-[#00893D]" },
            { label: "In progress", value: summary.active, icon: BriefcaseBusiness, tone: "bg-blue-50 text-blue-700" },
            { label: "Pending", value: summary.pending, icon: CalendarDays, tone: "bg-amber-50 text-amber-700" },
            { label: "Completed", value: summary.completed, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          ].map(({ label, value, icon, tone }) => (
            <article key={label} className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-[#68756E]">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">{loading ? <span className="inline-block h-7 w-10 animate-pulse rounded bg-[#EEF2F0]" /> : value}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>{createElement(icon, { size: 19 })}</span></div></article>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_2px_10px_rgba(26,33,30,0.025)]">
          <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
            <div><h2 className="text-lg font-bold text-[#1A211E]">Project directory</h2><p className="mt-0.5 text-sm text-[#78837D]">Search by project name, code, manager or department.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative sm:w-72"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search projects…" aria-label="Search projects" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-9 text-sm text-[#1A211E] outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" />{search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#89958E] hover:bg-[#EEF5F0]"><X size={14} /></button>}</label>
              <label className="relative"><Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><select aria-label="Filter projects by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className={`${selectClass} pl-9`}><option value="All">All statuses</option><option value="Pending">Pending</option><option value="In Progress">In progress</option><option value="Completed">Completed</option></select></label>
              <label className="relative"><select aria-label="Sort projects" value={sortBy} onChange={(event) => setSortBy(event.target.value)} className={`${selectClass} min-w-[145px]`}><option value="name">Sort: Name</option><option value="start">Newest start date</option><option value="end">Upcoming end date</option><option value="status">Status</option></select></label>
            </div>
          </div>
          {error && <div role="alert" className="mx-4 mb-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-5 sm:flex-row sm:items-center sm:justify-between"><span>Projects couldn't be loaded. Please try again.</span><button type="button" onClick={() => refetch()} className="self-start font-semibold hover:underline">Retry</button></div>}
          {loading && projects.length === 0 ? <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-64 animate-pulse rounded-2xl bg-[#F3F6F4]" />)}</div>
            : filtered.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><span className="rounded-2xl bg-[#E8F5ED] p-3 text-[#00893D]"><FolderKanban size={22} /></span><p className="mt-3 font-semibold text-[#26312B]">{projects.length ? "No projects match your filters" : "No projects available yet"}</p><p className="mt-1 max-w-md text-sm text-[#78837D]">{projects.length ? "Try a different search or clear the status filter." : canManage ? "Create a project to give your team a clear place to track work." : "Projects assigned to you will appear here."}</p>{projects.length ? <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear filters</button> : canManage && <button type="button" onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00893D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006B30]"><CirclePlus size={15} /> New project</button>}</div>
              : <ProjectCard projects={pageRows} onEdit={openEdit} onView={handleView} canManage={canManage} />}

          {filtered.length > 0 && <footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Cards per page</span><select aria-label="Cards per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-lg border border-[#D6DDD9] bg-white px-2 text-xs text-[#3E4B43]">{PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer>}
        </section>
        <p className="px-1 text-xs text-[#87938B]">Project stages are based on the status saved on each project.</p>
      </div>

      {showModal && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#101915]/50 p-3 backdrop-blur-[3px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><section role="dialog" aria-modal="true" aria-labelledby="project-form-title" className="flex max-h-[min(94vh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]"><header className="flex items-center justify-between border-b border-[#E8ECE9] bg-[#FBFCFB] px-5 py-4 sm:px-6"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">PROJECT WORKSPACE</p><h2 id="project-form-title" className="mt-1 text-lg font-bold text-[#1A211E]">{formMode === "create" ? "Create project" : "Edit project"}</h2><p className="mt-0.5 text-xs text-[#78837D]">Define ownership, dates, project stage and team members.</p></div><button type="button" onClick={closeModal} aria-label="Close project form" className="rounded-xl p-2 text-[#65726B] transition hover:bg-[#EEF2F0] hover:text-[#1A211E]"><X size={19} /></button></header><div className="overflow-y-auto p-4 sm:p-6"><ProjectForm setIsCreateUpdate={handleSaved} objectToEdit={objectToEdit} /></div></section></div>}
    </section>
  );
};

export default Projects;
