import {
  FiPower, FiBell, FiUser, FiSearch, FiMoon, FiSun, FiPlus, FiLock,
  FiEdit3, FiSettings, FiClock, FiCheckCircle, FiUserPlus, FiBriefcase,
  FiCalendar, FiChevronDown, FiChevronRight, FiHome, FiUsers, FiFileText, FiX, FiMenu,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

const MENUS = {
  admin: {
    pages: [
      { label: "Dashboard", to: "/admin/dashboard", icon: FiHome },
      { label: "Report", to: "/admin/report", icon: FiFileText },
      { label: "Employees", to: "/admin/employees", icon: FiUsers },
      { label: "Customers", to: "/admin/customers", icon: FiUser },
      { label: "Projects", to: "/admin/projects", icon: FiBriefcase },
      { label: "Leave", to: "/admin/leave", icon: FiCalendar },
    ],
    quick: [
      { label: "Add employee", to: "/admin/employees/new", icon: FiUserPlus },
      { label: "Add project", to: "/admin/projects/new", icon: FiBriefcase },
      { label: "Apply leave", to: "/admin/leave/new", icon: FiCalendar },
    ],
  },
  manager: {
    pages: [
      { label: "Dashboard", to: "/manager/dashboard", icon: FiHome },
      { label: "Report", to: "/manager/report", icon: FiFileText },
      { label: "Team", to: "/manager/team", icon: FiUsers },
      { label: "Time Tracking", to: "/manager/time-tracking", icon: FiClock },
      { label: "Projects", to: "/manager/projects", icon: FiBriefcase },
      { label: "Leave / Attendance", to: "/manager/leave", icon: FiCalendar },
    ],
    quick: [
      { label: "Add project", to: "/manager/projects/new", icon: FiBriefcase },
      { label: "Apply leave", to: "/manager/leave/new", icon: FiCalendar },
    ],
  },
};
// Employee / baaki roles ke liye default (apne routes se replace kar lena)
MENUS.employee = {
  pages: [
    { label: "Dashboard", to: "/employee/dashboard", icon: FiHome },
    { label: "Time Tracking", to: "/employee/time-tracking", icon: FiClock },
    { label: "Projects", to: "/employee/projects", icon: FiBriefcase },
    { label: "Leave", to: "/employee/leave", icon: FiCalendar },
  ],
  quick: [{ label: "Apply leave", to: "/employee/leave/new", icon: FiCalendar }],
};

const INITIAL_NOTIFICATIONS = [
  { id: 1, title: "Leave request", text: "Rahul Sharma applied for 2 days leave", time: "5 min ago", read: false },
  { id: 2, title: "Timesheet pending", text: "3 employees haven't submitted this week", time: "1 hr ago", read: false },
  { id: 3, title: "Project updated", text: "Design team moved 'Portal v2' to review", time: "Yesterday", read: true },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const safeDel = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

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
  "relative p-2.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-gray-800 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 transition-colors";

/* ------------------------------------------------------------------ */
/* Navbar                                                              */
/* ------------------------------------------------------------------ */
// openWidth / closedWidth = sidebar ki actual width (px). w-64 = 256, w-16 = 64.
const Navbar = ({ open, onMenuClick, openWidth = 256, closedWidth = 64 }) => {
  const { user, logout } = useAuth();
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
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [dark, setDark] = useState(() => safeGet("theme") === "dark");
  const [now, setNow] = useState(new Date());
  const [punchIn, setPunchIn] = useState(() => {
    const v = safeGet("punchIn");
    return v ? Number(v) : null;
  });

  const rightRef = useRef(null);
  const searchInputRef = useRef(null);

  const unread = notifications.filter((n) => !n.read).length;
  const name = user?.name || user?.username || roleLabel;
  const role = user?.role || base;
  const email = user?.email || "";

  /* Breadcrumb from current route */
  const crumbs = location.pathname.split("/").filter(Boolean);

  /* Clock tick (1s only while punched in, otherwise every 30s) */
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), punchIn ? 1000 : 30000);
    return () => clearInterval(id);
  }, [punchIn]);

  /* Dark mode */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    safeSet("theme", dark ? "dark" : "light");
  }, [dark]);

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
  }, [query, menus]);

  /* Actions */
  const toggleMenu = (key) => setMenu((m) => (m === key ? null : key));

  const handlePunch = () => {
    if (punchIn) {
      Swal.fire({
        title: "Check out?",
        text: `Worked today: ${formatElapsed(Date.now() - punchIn)}`,
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#16a34a",
        cancelButtonColor: "#6b7280",
        confirmButtonText: "Yes, check out",
      }).then((r) => {
        if (r.isConfirmed) { setPunchIn(null); safeDel("punchIn"); }
      });
    } else {
      const t = Date.now();
      setPunchIn(t);
      safeSet("punchIn", String(t));
      Swal.fire({
        toast: true, position: "top-end", icon: "success",
        title: "Checked in", showConfirmButton: false, timer: 1800,
      });
    }
  };

  const handleLogout = () => {
    setMenu(null);
    Swal.fire({
      title: "Log out?",
      text: "You will be signed out of your account.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, log out",
    }).then((r) => { if (r.isConfirmed) logout(); });
  };

  const markAllRead = () => setNotifications((n) => n.map((x) => ({ ...x, read: true })));
  const markRead = (id) => setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)));

  const go = (to) => { navigate(to); setSearchOpen(false); setQuery(""); };

  const panel =
    "absolute right-0 mt-3 bg-white dark:bg-gray-800 shadow-xl rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50";
  const menuItem =
    "flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors";

  return (
    <>
      <header
        style={{ "--sb": `${open ? openWidth : closedWidth}px` }}
        className="fixed top-0 left-0 w-full md:ml-[var(--sb)] md:w-[calc(100%-var(--sb))] h-16 flex items-center justify-between gap-3 pl-4 pr-4 md:pl-14 md:pr-6 backdrop-blur-xl bg-white/85 dark:bg-gray-900/80 border-b border-gray-100 dark:border-gray-800 z-20 transition-[margin,width] duration-300"
      >
        {/* ---------------- Left: title + breadcrumb ---------------- */}
        <div className="flex items-center gap-3 min-w-0">
          {onMenuClick && (
            <button onClick={onMenuClick} className={`${iconBtn} md:hidden`} aria-label="Open menu">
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
                  <span className={last ? "font-semibold text-gray-800 dark:text-gray-100" : "text-gray-400"}>
                    {c.replace(/-/g, " ")}
                  </span>
                </span>
              );
            })}
          </nav>
        </div>

        {/* ---------------- Center: search ---------------- */}
        <button
          onClick={() => setSearchOpen(true)}
          className="hidden lg:flex items-center gap-2 w-72 xl:w-96 px-3.5 py-2 rounded-xl bg-gray-100/80 dark:bg-gray-800 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
        >
          <FiSearch size={16} />
          <span className="flex-1 text-left">Search pages or actions</span>
          <kbd className="text-[11px] px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900">
            Ctrl K
          </kbd>
        </button>

        {/* ---------------- Right section ---------------- */}
        <div className="flex items-center gap-1 sm:gap-2" ref={rightRef}>
          {/* Search icon (small screens) */}
          <button onClick={() => setSearchOpen(true)} className={`${iconBtn} lg:hidden`} title="Search" aria-label="Search">
            <FiSearch size={20} />
          </button>

          {/* Check-in / out */}
          <div className="hidden md:flex items-center gap-3 pr-2 mr-1 border-r border-gray-200 dark:border-gray-700">
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 tabular-nums">
                {punchIn ? formatElapsed(now.getTime() - punchIn) : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
              <p className="text-[11px] text-gray-400">
                {punchIn ? "Working time" : now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
              </p>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handlePunch}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                punchIn ? "bg-amber-500 hover:bg-amber-600 focus-visible:ring-amber-500" : "bg-green-600 hover:bg-green-700 focus-visible:ring-green-500"
              }`}
            >
              <FiClock size={14} />
              {punchIn ? "Check out" : "Check in"}
            </motion.button>
          </div>

          {/* Quick add */}
          <div className="relative">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => toggleMenu("quick")} className={iconBtn} title="Quick add" aria-label="Quick add">
              <FiPlus size={20} />
            </motion.button>
            <AnimatePresence>
              {menu === "quick" && (
                <motion.div {...dropdownMotion} className={`${panel} w-52`}>
                  <p className="px-4 pt-3 pb-1 text-xs text-gray-400">Quick add</p>
                  <div className="pb-2">
                    {QUICK_ACTIONS.map(({ label, to, icon: Icon }) => (
                      <Link key={to} to={to} className={menuItem}>
                        <Icon size={16} className="text-green-600" /> {label}
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme toggle */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setDark((d) => !d)}
            className={iconBtn}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {dark ? <FiSun size={20} /> : <FiMoon size={20} />}
          </motion.button>

          {/* Notifications */}
          <div className="relative">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => toggleMenu("notif")} className={iconBtn} title="Notifications" aria-label="Notifications">
              <FiBell size={20} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-semibold text-white bg-green-600 rounded-full">
                  {unread}
                </span>
              )}
            </motion.button>
            <AnimatePresence>
              {menu === "notif" && (
                <motion.div {...dropdownMotion} className={`${panel} w-80 max-w-[calc(100vw-2rem)]`}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Notifications</p>
                    {unread > 0 && (
                      <button onClick={markAllRead} className="text-xs text-green-600 hover:underline">
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-gray-400">You're all caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => markRead(n.id)}
                          className="w-full text-left flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <span className={`mt-1.5 w-2 h-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-green-500"}`} />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-gray-800 dark:text-gray-100">{n.title}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400">{n.text}</span>
                            <span className="block text-[11px] text-gray-400 mt-0.5">{n.time}</span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                  <Link to="/admin/notifications" className="block text-center text-sm text-green-600 py-2.5 border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                    View all
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile */}
          <div className="relative">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => toggleMenu("profile")}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-green-50 dark:hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 transition-colors"
              aria-label="Profile menu"
            >
              <span className="relative w-8 h-8 rounded-full bg-green-600 text-white text-sm font-semibold flex items-center justify-center">
                {initials(name)}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-white dark:border-gray-900" />
              </span>
              <span className="hidden xl:block text-left leading-tight">
                <span className="block text-sm font-medium text-gray-800 dark:text-gray-100 max-w-[110px] truncate">{name}</span>
                <span className="block text-[11px] text-gray-400 capitalize">{role}</span>
              </span>
              <FiChevronDown size={14} className={`hidden sm:block text-gray-400 transition-transform ${menu === "profile" ? "rotate-180" : ""}`} />
            </motion.button>

            <AnimatePresence>
              {menu === "profile" && (
                <motion.div {...dropdownMotion} className={`${panel} w-64`}>
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">{name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{email || <span className="capitalize">{role}</span>}</p>
                  </div>
                  <div className="py-2">
                    <Link to="/profile" className={menuItem}><FiUser size={16} /> My profile</Link>
                    <Link to="/profile/edit" className={menuItem}><FiEdit3 size={16} /> Edit profile</Link>
                    <Link to="/profile/change-password" className={menuItem}><FiLock size={16} /> Change password</Link>
                    <Link to="/settings" className={menuItem}><FiSettings size={16} /> Settings</Link>
                  </div>
                  <div className="border-t border-gray-100 dark:border-gray-700 py-2">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-gray-700 transition-colors"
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
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}
          >
            <motion.div
              initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden"
              role="dialog" aria-label="Search"
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <FiSearch className="text-gray-400" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0].to); }}
                  placeholder="Go to a page or start an action"
                  className="flex-1 bg-transparent outline-none text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400"
                />
                <button onClick={() => setSearchOpen(false)} className="text-gray-400 hover:text-gray-600" aria-label="Close search">
                  <FiX />
                </button>
              </div>
              <ul className="max-h-72 overflow-y-auto py-2">
                {results.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-gray-400">No match for "{query}".</li>
                )}
                {results.map(({ label, to, icon: Icon }) => (
                  <li key={to}>
                    <button
                      onClick={() => go(to)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-gray-700 text-left"
                    >
                      <Icon size={16} className="text-green-600" /> {label}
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
