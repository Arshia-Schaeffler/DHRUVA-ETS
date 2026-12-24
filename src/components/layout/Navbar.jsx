import {
  FiPower, FiBell, FiUser, FiSearch, FiMoon, FiSun, FiPlus, FiLock,
  FiEdit3, FiClock, FiUserPlus, FiBriefcase,
  FiCalendar, FiChevronDown, FiChevronRight, FiHome, FiUsers, FiFileText, FiX, FiMenu,
} from "react-icons/fi";
import Swal from "sweetalert2";
// framer-motion exposes animated elements through a lowercase JSX namespace.
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";
import { createElement, useState, useRef, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useAttendance from "../../hooks/useAttendance";
import { meetingIsVisibleTo, useMeetings } from "../common/meetingStore";

const MENUS = {
  admin: {
    pages: [
      { label: "Dashboard", to: "/admin/dashboard", icon: FiHome },
      { label: "Report", to: "/admin/report", icon: FiFileText },
      { label: "Calendar", to: "/admin/calendar", icon: FiCalendar },
      { label: "Employees", to: "/admin/employees", icon: FiUsers },
      { label: "Customers", to: "/admin/customers", icon: FiUser },
      { label: "Projects", to: "/admin/projects", icon: FiBriefcase },
      { label: "Leave", to: "/admin/leave", icon: FiCalendar },
    ],
    quick: [
      { label: "Manage employees", to: "/admin/employees", icon: FiUserPlus },
      { label: "Manage projects", to: "/admin/projects", icon: FiBriefcase },
      { label: "Leave & attendance", to: "/admin/leave", icon: FiCalendar },
    ],
  },
  manager: {
    pages: [
      { label: "Dashboard", to: "/manager/dashboard", icon: FiHome },
      { label: "Report", to: "/manager/report", icon: FiFileText },
      { label: "Calendar", to: "/manager/calendar", icon: FiCalendar },
      { label: "Team", to: "/manager/team", icon: FiUsers },
      { label: "Time Tracking", to: "/manager/time-tracker", icon: FiClock },
      { label: "Projects", to: "/manager/projects", icon: FiBriefcase },
      { label: "Leave / Attendance", to: "/manager/leave", icon: FiCalendar },
    ],
    quick: [
      { label: "Manage projects", to: "/manager/projects", icon: FiBriefcase },
      { label: "Leave & attendance", to: "/manager/leave", icon: FiCalendar },
    ],
  },
};
// Employee / baaki roles ke liye default (apne routes se replace kar lena)
MENUS.employee = {
  pages: [
    { label: "Dashboard", to: "/user/dashboard", icon: FiHome },
    { label: "Calendar", to: "/user/calendar", icon: FiCalendar },
    { label: "Time Tracking", to: "/user/time-tracker", icon: FiClock },
    { label: "Projects", to: "/user/projects", icon: FiBriefcase },
    { label: "Leave", to: "/user/leave", icon: FiCalendar },
  ],
  quick: [{ label: "Leave & attendance", to: "/user/leave", icon: FiCalendar }],
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const pad = (n) => String(n).padStart(2, "0");
const formatElapsed = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};
const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "U";

const dropdownMotion = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.98 },
  transition: { duration: 0.15 },
};

const iconBtn =
  "relative grid h-10 w-10 place-items-center rounded-xl text-[#68756E] hover:bg-[#EEF2F0] hover:text-[#00893D] " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00893D]/40 transition-colors";

/* ------------------------------------------------------------------ */
/* Navbar                                                              */
/* ------------------------------------------------------------------ */
// openWidth / closedWidth = sidebar ki actual width (px). w-64 = 256, w-16 = 64.
const Navbar = ({ open, onMenuClick, mobileOpen = false, openWidth = 256, closedWidth = 72 }) => {
  const { auth, user, logout } = useAuth();
  const { attendance, loading: attendanceLoading, saving: attendanceSaving, perform: attendanceAction } = useAttendance(Boolean(auth?.empId));
  const meetings = useMeetings();
  const location = useLocation();
  const navigate = useNavigate();

  // URL ke pehle segment se role pata chalta hai: /manager/... -> manager
  const base = location.pathname.split("/")[1] || "admin";
  const menus = MENUS[base] || MENUS.employee;
  const PAGES = menus.pages;
  const QUICK_ACTIONS = menus.quick;
  const roleLabel = base.charAt(0).toUpperCase() + base.slice(1);

  const [menu, setMenu] = useState(null); // 'quick' | 'notif' | 'profile' | null
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const notificationKey = `navbar:notifications:${auth?.empId || "session"}`;
  const [notifications, setNotifications] = useState(() => {
    try { const saved = JSON.parse(safeGet(notificationKey) || "[]"); return Array.isArray(saved) ? saved : []; } catch { return []; }
  });
  const [dark, setDark] = useState(() => safeGet("theme") === "dark");
  const [now, setNow] = useState(new Date());
  const isPunchedIn = Boolean(attendance?.CheckInAt && !attendance?.CheckOutAt);
  const isShiftComplete = Boolean(attendance?.CheckOutAt);
  const isOnBreak = Boolean(attendance?.BreakStartedAt);
  const elapsedBreakSeconds = (Number(attendance?.TotalBreakSeconds) || 0) + (isOnBreak ? Math.floor((now.getTime() - new Date(attendance.BreakStartedAt).getTime()) / 1000) : 0);
  const elapsedWorkSeconds = isPunchedIn && attendance?.CheckInAt
    ? Math.max(0, Math.floor((now.getTime() - new Date(attendance.CheckInAt).getTime()) / 1000) - elapsedBreakSeconds)
    : Number(attendance?.WorkedSeconds) || 0;

  const rightRef = useRef(null);
  const searchInputRef = useRef(null);

  const unread = notifications.filter((n) => !n.read).length;
  const name = [user?.FirstName, user?.LastName].filter(Boolean).join(" ") || user?.name || user?.username || roleLabel;
  const role = user?.Role || user?.role || base;
  const email = user?.Email || user?.email || "";
  const photo = user?.Photo && /^https?:\/\//i.test(user.Photo)
    ? user.Photo
    : user?.Photo ? `${(import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "")}/uploads/${user.Photo}` : "";

  /* Breadcrumb from current route */
  const crumbs = location.pathname.split("/").filter(Boolean);

  /* Clock tick (1s only while punched in, otherwise every 30s) */
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), isPunchedIn ? 1000 : 30000);
    return () => clearInterval(id);
  }, [isPunchedIn]);

  /* Dark mode */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    safeSet("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => safeSet(notificationKey, JSON.stringify(notifications)), [notificationKey, notifications]);

  /* Close dropdowns on outside click / Escape */
  useEffect(() => {
    const onDown = (e) => {
      if (rightRef.current && !rightRef.current.contains(e.target)) setMenu(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") { setMenu(null); setSearchOpen(false); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  /* Close dropdowns when route changes */
  useEffect(() => { setMenu(null); setSearchOpen(false); setQuery(""); }, [location.pathname]);

  /* Focus search input when opened */
  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...PAGES, ...QUICK_ACTIONS];
    return q ? all.filter((p) => p.label.toLowerCase().includes(q)) : all;
  }, [query, PAGES, QUICK_ACTIONS]);

  /* Actions */
  const toggleMenu = (key) => setMenu((m) => (m === key ? null : key));
  const addLocalNotification = (title, text) => setNotifications((current) => [
    { id: Date.now(), title, text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), read: false },
    ...current,
  ].slice(0, 20));

  // Keep the in-app activity menu in sync with timesheet reviews while a user is signed in.
  useEffect(() => {
    if (!auth?.empId) return undefined;
    let active = true;
    const snapshotKey = `navbar:timesheet-snapshot:${auth.empId}:${base}`;
    const isEmployee = base === "user" || base === "employee";
    const endpoint = isEmployee ? "/empTimesheet/get-timesheets" : "/empTimesheet/get-allEmpTimesheetData";
    const getRows = (payload) => Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.data?.data) ? payload.data.data : [];
    const reasonFor = (entry) => entry.RejectionReason || entry.ManagerComment || entry.ManagerRemarks || entry.ApprovalComment || entry.ReviewComment || entry.ReviewNotes || "";
    const checkTimesheets = async () => {
      try {
        const response = await axiosInstance.get(endpoint);
        if (!active) return;
        const rows = getRows(response.data);
        const current = Object.fromEntries(rows.filter((row) => row.TimeSheetId != null).map((row) => [String(row.TimeSheetId), {
          status: row.ManagerApproval || "Pending",
          employee: row.EmployeeName || row.Employee?.FirstName || "Employee",
          reason: reasonFor(row),
        }]));
        let previous = null;
        try { previous = JSON.parse(safeGet(snapshotKey) || "null"); } catch { previous = null; }
        if (previous && typeof previous === "object") {
          const notices = [];
          Object.entries(current).forEach(([id, entry]) => {
            const old = previous[id];
            if (!old) {
              if (!isEmployee && entry.status === "Pending") notices.push({ id: `timesheet:new:${id}`, title: "Timesheet ready for review", text: `${entry.employee} submitted a work entry for manager review.`, to: base === "manager" ? "/manager/time-tracker" : "/admin/report" });
            } else if (old.status === "Pending" && entry.status !== "Pending") {
              if (isEmployee) notices.push({ id: `timesheet:${id}:${entry.status}`, title: entry.status === "Rejected" ? "Timesheet needs an update" : "Timesheet approved", text: entry.status === "Rejected" ? (entry.reason || "Your manager returned a work entry. Open your report to see the review.") : "Your manager approved a work entry.", to: "/user/report" });
              else notices.push({ id: `timesheet:${id}:${entry.status}`, title: `Timesheet ${entry.status.toLowerCase()}`, text: `${entry.employee}'s work entry is now ${entry.status.toLowerCase()}.`, to: base === "manager" ? "/manager/time-tracker" : "/admin/report" });
            }
          });
          if (notices.length) setNotifications((currentNotices) => {
            const known = new Set(currentNotices.map((notice) => String(notice.id)));
            const fresh = notices.filter((notice) => !known.has(String(notice.id))).map((notice) => ({ ...notice, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), read: false }));
            return [...fresh, ...currentNotices].slice(0, 20);
          });
        }
        safeSet(snapshotKey, JSON.stringify(current));
      } catch {
        // Keep the rest of the navigation usable when timesheet alerts are unavailable.
      }
    };
    checkTimesheets();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") checkTimesheets(); }, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [auth?.empId, base, notificationKey]);

  useEffect(() => {
    if (!auth?.empId && base !== "admin") return;
    const nowTime = Date.now();
    const calendarPath = base === "admin" ? "/admin/calendar" : base === "manager" ? "/manager/calendar" : "/user/calendar";
    const upcoming = meetings.filter((meeting) => {
      const start = new Date(`${meeting.date}T${meeting.start || "10:00"}:00`).getTime();
      return Number.isFinite(start) && start >= nowTime && start - nowTime <= 24 * 60 * 60 * 1000 && meetingIsVisibleTo(meeting, base, auth.empId);
    });
    if (!upcoming.length) return;
    setNotifications((current) => {
      const known = new Set(current.map((item) => String(item.id)));
      const fresh = upcoming.filter((meeting) => !known.has(`meeting:${meeting.id}`)).map((meeting) => ({
        id: `meeting:${meeting.id}`,
        title: "Upcoming meeting",
        text: `${meeting.title} · ${meeting.project} · ${new Date(`${meeting.date}T${meeting.start}:00`).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}${meeting.host ? ` · Host: ${meeting.host}` : ""}`,
        to: calendarPath,
        time: "Scheduled",
        read: false,
      }));
      return fresh.length ? [...fresh, ...current].slice(0, 30) : current;
    });
  }, [auth?.empId, base, meetings]);

  const handlePunch = async () => {
    if (attendanceLoading || attendanceSaving || isShiftComplete) return;
    if (isPunchedIn) {
      const result = await Swal.fire({
        title: "Check out?",
        text: `Worked today: ${formatElapsed(elapsedWorkSeconds * 1000)}${isOnBreak ? " Your active break will be closed too." : ""}`,
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#00893D",
        cancelButtonColor: "#87938B",
        confirmButtonText: "Yes, check out",
      });
      if (!result.isConfirmed) return;
      try {
        const response = await attendanceAction("checkOut");
        addLocalNotification("Checked out", `Work session ended · ${formatElapsed((response.attendance?.WorkedSeconds || 0) * 1000)}`);
      } catch (error) {
        await Swal.fire({ title: "Could not check out", text: error.message, icon: "error", confirmButtonColor: "#00893D" });
      }
    } else {
      try {
        const response = await attendanceAction("checkIn");
        addLocalNotification("Checked in", `Work session started at ${new Date(response.attendance.CheckInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
        Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Checked in", showConfirmButton: false, timer: 1800, confirmButtonColor: "#00893D" });
      } catch (error) {
        await Swal.fire({ title: "Could not check in", text: error.message, icon: "error", confirmButtonColor: "#00893D" });
      }
    }
  };

  const handleLogout = () => {
    setMenu(null);
    Swal.fire({
      title: "Log out?",
      text: "You will be signed out of your account.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#00893D",
      cancelButtonColor: "#87938B",
      confirmButtonText: "Yes, log out",
    }).then((r) => { if (r.isConfirmed) { logout(); navigate("/login", { replace: true }); } });
  };

  const markAllRead = () => setNotifications((n) => n.map((x) => ({ ...x, read: true })));
  const markRead = (id) => setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)));
  const clearNotifications = () => setNotifications([]);

  const go = (to) => { navigate(to); setSearchOpen(false); setQuery(""); };

  const panel =
    "absolute right-0 mt-3 overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_16px_48px_rgba(23,32,28,0.16)] z-50";
  const menuItem =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#3D4942] transition-colors hover:bg-[#F3F7F4] hover:text-[#007A36]";

  return (
    <>
      <header
        style={{ "--sb": `${open ? openWidth : closedWidth}px` }}
        className="fixed top-0 left-0 z-20 flex h-16 w-full items-center justify-between gap-3 border-b border-[#E8ECE9] bg-white/90 pl-4 pr-4 shadow-[0_2px_12px_rgba(23,32,28,0.035)] backdrop-blur-xl transition-[margin,width] duration-300 md:ml-[var(--sb)] md:w-[calc(100%-var(--sb))] md:pl-14 md:pr-6"
      >
        {/* ---------------- Left: title + breadcrumb ---------------- */}
        <div className="flex items-center gap-3 min-w-0">
          {onMenuClick && (
            <button type="button" onClick={onMenuClick} className={`${iconBtn} md:hidden`} aria-label="Open menu" aria-expanded={mobileOpen}>
              <FiMenu size={20} />
            </button>
          )}
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-sm select-none min-w-0">
            <FiHome size={14} className="text-gray-400 shrink-0" />
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <span key={i} className="flex items-center gap-1.5 capitalize truncate">
                  <FiChevronRight size={12} className="text-gray-300 shrink-0" />
                  <span className={last ? "font-semibold text-[#1A211E]" : "text-[#9AA49E]"}>
                    {c.replace(/-/g, " ")}
                  </span>
                </span>
              );
            })}
          </nav>
        </div>

        {/* ---------------- Center: search ---------------- */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden h-10 w-72 items-center gap-2 rounded-xl border border-[#E9EDEA] bg-[#F6F8F7] px-3.5 text-sm text-[#8A968E] transition-colors hover:border-[#D5DFD8] hover:bg-[#F2F5F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00893D]/30 xl:w-96 lg:flex"
        >
          <FiSearch size={16} />
          <span className="flex-1 text-left">Search pages or actions</span>
          <kbd className="rounded-md border border-[#D8DFDA] bg-white px-1.5 py-0.5 text-[11px] text-[#7D8981]">
            Ctrl K
          </kbd>
        </button>

        {/* ---------------- Right section ---------------- */}
        <div className="flex items-center gap-1 sm:gap-2" ref={rightRef}>
          {/* Search icon (small screens) */}
          <button type="button" onClick={() => setSearchOpen(true)} className={`${iconBtn} lg:hidden`} title="Search" aria-label="Search">
            <FiSearch size={20} />
          </button>

          {/* Check-in / out */}
          <div className="mr-1 hidden items-center gap-3 border-r border-[#E5EAE7] pr-2 md:flex">
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold tabular-nums text-[#27322C]">
                {isPunchedIn ? formatElapsed(elapsedWorkSeconds * 1000) : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
              <p className="text-[11px] text-[#8B978F]">
                {isShiftComplete ? `Shift complete · ${formatElapsed(elapsedWorkSeconds * 1000)}` : isOnBreak ? "On break" : isPunchedIn ? "Working time" : now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handlePunch}
              disabled={attendanceLoading || attendanceSaving || isShiftComplete}
              title={attendanceLoading ? "Loading attendance" : isShiftComplete ? "Today’s shift is complete" : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                isPunchedIn ? "bg-amber-500 hover:bg-amber-600 focus-visible:ring-amber-500" : "bg-[#00893D] hover:bg-[#006B30] focus-visible:ring-[#00893D]"
              }`}
            >
              <FiClock size={14} />
              {attendanceSaving ? "Saving…" : isShiftComplete ? "Shift complete" : isPunchedIn ? "Check out" : "Check in"}
            </motion.button>
          </div>

          {/* Quick add */}
          <div className="relative">
            <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => toggleMenu("quick")} className={iconBtn} title="Quick add" aria-label="Quick add" aria-expanded={menu === "quick"}>
              <FiPlus size={20} />
            </motion.button>
            <AnimatePresence>
              {menu === "quick" && (
                <motion.div {...dropdownMotion} className={`${panel} w-52`}>
                  <div className="border-b border-[#EDF0EE] bg-[#FAFCFB] px-4 py-3"><p className="text-[11px] font-bold tracking-[0.12em] text-[#00893D]">QUICK ACTIONS</p><p className="mt-0.5 text-xs text-[#87938B]">Jump straight into a task</p></div>
                  <div className="space-y-0.5 p-2">
                    <button type="button" onClick={handlePunch} disabled={attendanceLoading || attendanceSaving || isShiftComplete} className={`${menuItem} w-full md:hidden disabled:opacity-50`}><FiClock size={16} className="text-[#00893D]" /> {attendanceSaving ? "Saving…" : isShiftComplete ? "Shift complete" : isPunchedIn ? "Check out" : "Check in"}</button>
                    {QUICK_ACTIONS.map(({ label, to, icon: Icon }) => (
                      <Link key={to} to={to} className={menuItem}>
                        {createElement(Icon, { size: 16, className: "text-[#00893D]" })} {label}
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setDark((d) => !d)}
            className={iconBtn}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
            aria-pressed={dark}
          >
            {dark ? <FiSun size={20} /> : <FiMoon size={20} />}
          </motion.button>

          {/* Notifications */}
          <div className="relative">
            <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => toggleMenu("notif")} className={iconBtn} title="Notifications" aria-label="Notifications" aria-expanded={menu === "notif"}>
              <FiBell size={20} />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00893D] px-1 text-[10px] font-semibold text-white">
                  {unread}
                </span>
              )}
            </motion.button>
            <AnimatePresence>
              {menu === "notif" && (
                <motion.div {...dropdownMotion} className={`${panel} w-80 max-w-[calc(100vw-2rem)]`}>
                  <div className="flex items-center justify-between border-b border-[#EDF0EE] bg-[#FAFCFB] px-4 py-3">
                    <div><p className="text-sm font-semibold text-[#1A211E]">Notifications</p><p className="mt-0.5 text-xs text-[#87938B]">Shift activity and timesheet review updates</p></div>
                    {unread > 0 && (
                      <button type="button" onClick={markAllRead} className="text-xs font-semibold text-[#00893D] hover:underline">
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-5 py-10 text-center"><span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EC] text-[#00893D]"><FiBell size={17} /></span><p className="mt-3 text-sm font-semibold text-[#334139]">You're all caught up</p><p className="mt-1 text-xs text-[#87938B]">Check-in activity will appear here.</p></div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          type="button"
                          key={n.id}
                          onClick={() => { markRead(n.id); if (n.to) navigate(n.to); }}
                          className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F7F9F8] ${n.read ? "" : "bg-[#F3F8F4]"}`}
                        >
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-[#00893D]"}`} />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-[#26312B]">{n.title}</span>
                            <span className="mt-0.5 block text-xs text-[#65726B]">{n.text}</span>
                            <span className="mt-1 block text-[11px] text-[#98A29C]">{n.time}</span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && <button type="button" onClick={clearNotifications} className="w-full border-t border-[#EDF0EE] py-2.5 text-center text-xs font-semibold text-[#7A8780] transition hover:bg-[#F7F9F8] hover:text-rose-600">Clear activity</button>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile */}
          <div className="relative">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => toggleMenu("profile")}
              className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-[#F2F5F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00893D]/35"
              aria-label="Profile menu"
              aria-expanded={menu === "profile"}
            >
              <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl bg-[#00893D] text-sm font-semibold text-white">
                {initials(name)}
                {photo && <img src={photo} alt="" onError={(event) => event.currentTarget.remove()} className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#5BCC7F]" />
              </span>
              <span className="hidden xl:block text-left leading-tight">
                <span className="block max-w-[110px] truncate text-sm font-semibold text-[#27322C]">{name}</span>
                <span className="block text-[11px] capitalize text-[#8B978F]">{role}</span>
              </span>
              <FiChevronDown size={14} className={`hidden text-[#7B8981] transition-transform sm:block ${menu === "profile" ? "rotate-180" : ""}`} />
            </motion.button>

            <AnimatePresence>
              {menu === "profile" && (
                <motion.div {...dropdownMotion} className={`${panel} w-64`}>
                  <div className="border-b border-[#EDF0EE] bg-[#FAFCFB] px-4 py-3">
                    <p className="truncate text-sm font-semibold text-[#1A211E]">{name}</p>
                    <p className="truncate text-xs text-[#7D8982]">{email || <span className="capitalize">{role}</span>}</p>
                  </div>
                  <div className="py-2">
                    <Link to="/profile" className={menuItem}><FiUser size={16} /> My profile</Link>
                    <Link to="/profile/edit" className={menuItem}><FiEdit3 size={16} /> Edit profile</Link>
                    <Link to="/profile/change-password" className={menuItem}><FiLock size={16} /> Change password</Link>
                  </div>
                  <div className="border-t border-[#EDF0EE] py-2">
                    <button
                      onClick={handleLogout}
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <FiPower size={16} /> Log out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ---------------- Search modal (Ctrl + K) ---------------- */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-[#17201C]/45 px-4 pt-20 backdrop-blur-[3px] sm:pt-24"
            onMouseDown={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}
          >
            <motion.div
              initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(16,28,21,0.28)]"
              role="dialog" aria-label="Search"
              aria-modal="true"
            >
              <div className="flex items-center gap-3 border-b border-[#EDF0EE] bg-[#FAFCFB] px-4 py-3.5">
                <FiSearch className="text-[#00893D]" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0].to); }}
                  placeholder="Go to a page or start an action"
                  className="flex-1 bg-transparent text-sm text-[#1A211E] outline-none placeholder:text-[#9AA49E]"
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="rounded-lg p-1.5 text-[#87938B] transition hover:bg-[#EEF2F0] hover:text-[#26312B]" aria-label="Close search">
                  <FiX />
                </button>
              </div>
              <ul className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
                {results.length === 0 && (
                  <li className="px-4 py-8 text-center text-sm text-[#87938B]">No match for “{query}”.</li>
                )}
                {results.map(({ label, to, icon: Icon }) => (
                  <li key={to}>
                    <button
                      type="button"
                      onClick={() => go(to)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#3D4942] transition hover:bg-[#F3F7F4] hover:text-[#007A36]"
                    >
                      {createElement(Icon, { size: 16, className: "text-[#00893D]" })} {label}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
