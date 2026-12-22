import PropTypes from "prop-types";
import { ArrowUpRight, BriefcaseBusiness, Pencil, Users } from "lucide-react";
import MDAvatarGroup from "./MDAvatarGroup";

const API_ORIGIN = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "");

const statusStyles = {
  Completed: "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]",
  "In Progress": "bg-blue-50 text-blue-700 ring-blue-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
};

const formatDate = (value, emptyLabel = "Not set") => {
  if (!value) return emptyLabel;
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? "Date unavailable" : parsed.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const ProjectCard = ({ projects = [], onEdit, onView, canManage = false }) => (
  <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 sm:p-5">
    {projects.map((project) => {
      const members = Array.isArray(project.Members) ? project.Members : [];
      const avatars = members.map((member) => ({
        name: `${member.FirstName || ""} ${member.LastName || ""}`.trim() || "Project member",
        src: member.Photo ? `${API_ORIGIN}/uploads/${member.Photo}` : null,
      }));
      const status = project.CompletionStatus || "Pending";
      return (
        <article key={project.ProjectId || project.Id} className="group flex min-h-[272px] flex-col overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#B9DCC6] hover:shadow-[0_12px_30px_rgba(27,65,41,0.10)]">
          <div className="flex items-start justify-between gap-3 border-b border-[#EDF0EE] bg-gradient-to-br from-[#F9FCFA] to-white px-4 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><BriefcaseBusiness size={19} /></span>
              <div className="min-w-0"><h3 className="truncate text-base font-bold text-[#1A211E] group-hover:text-[#006B30]" title={project.ProjectName}>{project.ProjectName || "Untitled project"}</h3><p className="mt-1 truncate text-xs font-medium text-[#7D8982]">{project.ProjectCode || "No project code"}</p></div>
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyles[status] || "bg-slate-50 text-slate-600 ring-slate-200"}`}>{status}</span>
          </div>

          <div className="flex flex-1 flex-col gap-4 p-4">
            <div className="flex flex-wrap gap-2"><span className="rounded-lg bg-[#F3F6F4] px-2.5 py-1 text-xs font-medium text-[#56625C]">{project.Department || "No department"}</span>{project.Manager && <span className="max-w-full truncate rounded-lg bg-[#F3F6F4] px-2.5 py-1 text-xs font-medium text-[#56625C]">Lead: {project.Manager}</span>}</div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAF9] p-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-[#8A9690]">Started</p><p className="mt-1 text-xs font-semibold text-[#3E4B43]">{formatDate(project.ProjectStartDate, "Not set")}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-[#8A9690]">Target end</p><p className="mt-1 text-xs font-semibold text-[#3E4B43]">{formatDate(project.ProjectEndDate, "No end date")}</p></div></div>
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EDF0EE] pt-3"><div className="flex min-w-0 items-center gap-2"><div className="flex -space-x-2">{members.length ? <MDAvatarGroup avatars={avatars} max={4} size="medium" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F3F1] text-[#87938B]"><Users size={15} /></span>}</div><span className="text-xs text-[#78837D]">{members.length} {members.length === 1 ? "member" : "members"}</span></div><div className="flex gap-1"><button type="button" onClick={() => onView(project.ProjectId || project.Id)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#006B30] transition hover:bg-[#E8F5ED] focus-visible:outline-2 focus-visible:outline-[#00893D]" aria-label={`View ${project.ProjectName}`}><ArrowUpRight size={15} /> Details</button>{canManage && <button type="button" onClick={() => onEdit(project)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#56625C] transition hover:bg-[#F0F3F1] hover:text-[#006B30] focus-visible:outline-2 focus-visible:outline-[#00893D]" aria-label={`Edit ${project.ProjectName}`}><Pencil size={14} /> Edit</button>}</div></div>
          </div>
        </article>
      );
    })}
  </div>
);

ProjectCard.propTypes = { projects: PropTypes.arrayOf(PropTypes.object), onEdit: PropTypes.func, onView: PropTypes.func.isRequired, canManage: PropTypes.bool };

export default ProjectCard;
