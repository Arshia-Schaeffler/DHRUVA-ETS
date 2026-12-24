import { useEffect, useState } from "react";

export const MEETING_STORAGE_KEY = "dhruva:calendar:meetings:v1";
export const MEETING_UPDATED_EVENT = "dhruva:calendar:meetings-updated";

export function readMeetings() {
  try {
    const value = JSON.parse(localStorage.getItem(MEETING_STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveMeetings(meetings) {
  localStorage.setItem(MEETING_STORAGE_KEY, JSON.stringify(meetings));
  window.dispatchEvent(new Event(MEETING_UPDATED_EVENT));
}

export function useMeetings() {
  const [meetings, setMeetings] = useState(readMeetings);
  useEffect(() => {
    const sync = () => setMeetings(readMeetings());
    window.addEventListener(MEETING_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    const timer = window.setInterval(sync, 30000);
    return () => { window.removeEventListener(MEETING_UPDATED_EVENT, sync); window.removeEventListener("storage", sync); window.clearInterval(timer); };
  }, []);
  return meetings;
}

export function meetingIsVisibleTo(meeting, role, empId) {
  const normalizedRole = String(role || "").toLowerCase();
  if (normalizedRole === "admin") return true;
  const audience = String(meeting.audience || "everyone").toLowerCase();
  if (audience === "everyone") return true;
  if (audience === "employees" && ["user", "employee"].includes(normalizedRole)) return true;
  if (audience === "managers" && normalizedRole === "manager") return true;
  return (meeting.attendeeEmpIds || []).some((id) => String(id) === String(empId));
}
