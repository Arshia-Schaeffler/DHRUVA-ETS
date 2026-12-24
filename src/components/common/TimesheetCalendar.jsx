import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import { CalendarDays, CheckCircle2, Clock3, X } from "lucide-react";
import { meetingIsVisibleTo, useMeetings } from "./meetingStore";
import useAuth from "../../hooks/useAuth";

const COLORS = {
  Approved: { backgroundColor: "#E8F5ED", borderColor: "#22A05A", textColor: "#14532D" },
  Pending: { backgroundColor: "#FFF7E5", borderColor: "#E7A321", textColor: "#713F12" },
  Rejected: { backgroundColor: "#FFF0F0", borderColor: "#E35D68", textColor: "#881337" },
};
const dateTime = (date, time) => {
  if (!date) return undefined;
  const cleanTime = String(time || "").trim();
  if (cleanTime.includes("T")) return cleanTime;
  return `${String(date).slice(0, 10)}T${cleanTime || "09:00:00"}`;
};
const prettyDate = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Date not set";
const prettyTime = (value) => value ? String(value).slice(0, 5) : "Not recorded";
const secondsFor = (entry) => {
  if (Number.isFinite(entry.seconds)) return entry.seconds;
  const value = entry.TotalTimeSpent ?? entry.Duration;
  if (typeof value === "number") return Math.max(0, Math.round(value * 3600));
  if (typeof value !== "string") return 0;
  const parts = value.split(":").map(Number);
  return parts.some(Number.isNaN) ? 0 : Math.max(0, (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0));
};
const durationLabel = (seconds = 0) => `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}m`;

export default function TimesheetCalendar({ entries = [], manager = false, onReview, onDateSelect }) {
  const { auth } = useAuth();
  const [selected, setSelected] = useState(null);
  const meetings = useMeetings().filter((meeting) => meetingIsVisibleTo(meeting, manager ? "manager" : "user", auth?.empId));
  const workEvents = entries.map((entry) => {
    const approval = entry.ManagerApproval || "Pending";
    const colors = COLORS[approval] || COLORS.Pending;
    const project = entry.ProjectName || entry.Project?.ProjectName || "Unassigned project";
    const title = `${manager ? `${entry.EmployeeName || "Employee"} · ` : ""}${project} · ${entry.WorkTitle || "Work entry"}`;
    return {
      id: String(entry.TimeSheetId ?? entry.DetailId ?? entry.id),
      title,
      start: dateTime(entry.WorkDate || entry.date, entry.WorkStartTime),
      end: dateTime(entry.WorkDate || entry.date, entry.WorkEndTime),
      allDay: !entry.WorkStartTime || !entry.WorkEndTime,
      ...colors,
      extendedProps: { entry },
    };
  }).filter((event) => event.start);
  const meetingEvents = meetings.map((meeting) => ({
    id: meeting.id,
    title: `📅 ${meeting.project || "Team"} · ${meeting.title}`,
    start: `${meeting.date}T${meeting.start || "10:00"}:00`,
    end: `${meeting.date}T${meeting.end || "11:00"}:00`,
    backgroundColor: "#EAF2FF",
    borderColor: "#5A82D6",
    textColor: "#244782",
    extendedProps: { meeting },
  }));
  const events = [...workEvents, ...meetingEvents];

  const today = new Date();
  today.setDate(today.getDate() + 1);
  const selectedEntry = selected?.extendedProps?.entry;
  const selectedMeeting = selected?.extendedProps?.meeting;
  const reviewNote = selectedEntry?.RejectionReason || selectedEntry?.ManagerComment || selectedEntry?.ManagerRemarks || selectedEntry?.ApprovalComment || selectedEntry?.ReviewComment || selectedEntry?.ReviewNotes;

  return (
      <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-[#DDE9E1] bg-[#F7FAF8] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-2.5"><CalendarDays size={17} className="mt-0.5 shrink-0 text-[#00893D]" /><div><p className="text-sm font-semibold text-[#26312B]">How to use the calendar</p><p className="mt-0.5 text-xs leading-5 text-[#68756E]">Switch between month, week and agenda. Select a work entry to see its details, or a blue meeting to see the project, host and time.{onDateSelect ? " Select an empty day to start a work log for that date." : " Use the Pending tab to focus on timesheets waiting for your review."}</p></div></div><div className="flex flex-wrap gap-2 text-[11px] font-semibold"><Legend color="bg-[#22A05A]" label="Approved" /><Legend color="bg-[#E7A321]" label="Pending" /><Legend color="bg-[#E35D68]" label="Returned" /><Legend color="bg-[#5A82D6]" label="Meeting" /></div></div>

        <div className="timesheet-calendar rounded-2xl border border-[#E5EAE7] bg-white p-3 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek" }}
          buttonText={{ today: "Today", month: "Month", week: "Week", day: "Day", list: "Agenda" }}
          events={events}
          eventClick={(info) => { info.jsEvent.preventDefault(); setSelected(info.event); }}
          dateClick={(info) => onDateSelect?.(info.dateStr)}
          validRange={{ end: today }}
          height="auto"
          dayMaxEvents={3}
          navLinks
          nowIndicator
          weekends
          eventDisplay="block"
          eventTimeFormat={{ hour: "numeric", minute: "2-digit", meridiem: "short" }}
          slotMinTime="06:00:00"
          slotMaxTime="22:00:00"
          noEventsContent="No timesheet entries in this view."
        />
      </div>

      {selectedMeeting && <div className="fixed inset-0 z-[85] flex items-center justify-center bg-[#17201C]/45 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section role="dialog" aria-modal="true" className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]"><header className="flex items-start justify-between border-b border-[#E8EDF5] bg-[#F8FAFE] px-5 py-4"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#4269B5]">PROJECT MEETING</p><h2 className="mt-1 text-lg font-bold text-[#1A211E]">{selectedMeeting.title}</h2><p className="mt-1 text-sm text-[#64716A]">{selectedMeeting.project}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close meeting details" className="rounded-xl p-2 text-[#65726B] hover:bg-[#E9EEF7]"><X size={18} /></button></header><div className="space-y-3 p-5"><Info label="Date" value={prettyDate(selectedMeeting.date)} icon={CalendarDays} /><Info label="Time" value={`${prettyTime(selectedMeeting.start)} \u2013 ${prettyTime(selectedMeeting.end)}`} icon={Clock3} /><p className="rounded-xl bg-[#F7F9F8] p-3 text-sm text-[#526057]">Hosted by {selectedMeeting.host}. {selectedMeeting.attendeeEmpIds?.length ? `Employee IDs: ${selectedMeeting.attendeeEmpIds.join(", ")}` : `Audience: ${selectedMeeting.audience || "everyone"}`}</p>{selectedMeeting.location && <p className="text-sm text-[#526057]">Room or link: {selectedMeeting.location}</p>}{selectedMeeting.notes && <p className="whitespace-pre-wrap text-sm leading-6 text-[#526057]">{selectedMeeting.notes}</p>}<div className="flex justify-end border-t border-[#EDF0EE] pt-4"><button type="button" onClick={() => setSelected(null)} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C]">Close</button></div></div></section></div>}
      {selectedEntry && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#17201C]/45 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section role="dialog" aria-modal="true" aria-labelledby="calendar-entry-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]"><header className="flex items-start justify-between border-b border-[#EDF0EE] bg-[#FAFCFB] px-5 py-4 sm:px-6"><div className="min-w-0"><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">TIMESHEET ENTRY</p><h2 id="calendar-entry-title" className="mt-1 text-lg font-bold text-[#1A211E]">{selectedEntry.WorkTitle || "Work entry"}</h2><p className="mt-1 text-xs text-[#78837D]">{selectedEntry.ProjectName || selectedEntry.Project?.ProjectName || "Unassigned project"}{manager && ` · ${selectedEntry.EmployeeName || "Employee"}`}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close entry details" className="rounded-xl p-2 text-[#65726B] hover:bg-[#EEF2F0]"><X size={18} /></button></header>
          <div className="space-y-4 p-5 sm:p-6"><div className="grid gap-3 sm:grid-cols-3"><Info label="Date" value={prettyDate(selectedEntry.WorkDate || selectedEntry.date)} icon={CalendarDays} /><Info label="Time" value={`${prettyTime(selectedEntry.WorkStartTime)} – ${prettyTime(selectedEntry.WorkEndTime)}`} icon={Clock3} /><Info label="Duration" value={durationLabel(secondsFor(selectedEntry))} icon={Clock3} /></div><div className="flex flex-wrap gap-2"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${selectedEntry.ManagerApproval === "Approved" ? "bg-[#E8F5ED] text-[#007A36] ring-[#BFE2CB]" : selectedEntry.ManagerApproval === "Rejected" ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}><CheckCircle2 size={13} />{selectedEntry.ManagerApproval || "Pending"}</span><span className="rounded-full bg-[#F3F6F4] px-2.5 py-1 text-xs font-semibold text-[#56625C]">Task: {selectedEntry.TaskStatus || "Not set"}</span></div>{selectedEntry.WorkDetails && <div><p className="text-xs font-bold uppercase tracking-wide text-[#87938B]">Work details</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#45534A]">{selectedEntry.WorkDetails}</p></div>}{selectedEntry.ManagerApproval === "Rejected" && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900"><p className="font-semibold">Manager's reason</p><p className="mt-1 leading-5">{reviewNote || "No reason was attached. Please contact your manager."}</p></div>}
            <footer className="flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end">{onReview && selectedEntry.ManagerApproval === "Pending" && <><button type="button" onClick={() => { const entry = selectedEntry; setSelected(null); onReview(entry, "Rejected"); }} className="h-10 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-100">Return with reason</button><button type="button" onClick={() => { const entry = selectedEntry; setSelected(null); onReview(entry, "Approved"); }} className="h-10 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white hover:bg-[#006B30]">Approve entry</button></>}{onDateSelect && <button type="button" onClick={() => { const date = String(selectedEntry.WorkDate || selectedEntry.date).slice(0, 10); setSelected(null); onDateSelect(date); }} className="h-10 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white hover:bg-[#006B30]">Add work on this date</button>}<button type="button" onClick={() => setSelected(null)} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] hover:bg-[#F4F6F5]">Close</button></footer>
          </div>
        </section></div>}
    </div>
  );
}

function Legend({ color, label }) { return <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-1 text-[#56625C]"><span className={`h-2 w-2 rounded-full ${color}`} />{label}</span>; }
function Info({ label, value, icon: Icon }) { return <div className="rounded-xl border border-[#E8ECE9] bg-[#FAFCFB] p-3"><p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#87938B]"><Icon size={13} />{label}</p><p className="mt-1 text-sm font-semibold text-[#344139]">{value}</p></div>; }
