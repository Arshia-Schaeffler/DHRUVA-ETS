
// import { useReducer } from "react";
// import { useFormik } from "formik";
// import * as Yup from "yup";
// import { useNavigate } from "react-router-dom";
// import useAuth from "../../hooks/useAuth";
// import axiosInstance from "../../components/common/AxiosInstance";
// import { FiUser, FiLock } from "react-icons/fi";
// import { motion } from "framer-motion";

// const loginReducer = (state, action) => {
//   switch (action.type) {
//     case "SET_ERROR":
//       return { ...state, error: action.payload };
//     default:
//       return state;
//   }
// };

// const LogIn = () => {
//   const [state, dispatch] = useReducer(loginReducer, { error: "" });
//   const { login } = useAuth();
//   const navigate = useNavigate();

//   const formik = useFormik({
//     initialValues: { username: "", password: "" },
//     validationSchema: Yup.object({
//       username: Yup.string().required("Username is required"),
//       password: Yup.string().required("Password is required"),
//     }),
//     onSubmit: async (values) => {
//       try {
//         const response = await axiosInstance.post("/auth/login", values);
//         const { token, role, EmpId } = response.data;
//         login(token, role, EmpId);

//         if (role === "Admin") navigate("/admin/dashboard");
//         else if (role === "Manager") navigate("/manager/dashboard");
//         else if (role === "User") navigate("/user/dashboard");
//         else navigate("/login");
//       } catch (error) {
//         dispatch({ type: "SET_ERROR", payload: "Invalid username or password." });
//       }
//     },
//   });

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-gray-100 to-white px-6">
//       <motion.div
//         initial={{ opacity: 0, y: 30 }}
//         animate={{ opacity: 1, y: 0 }}
//         transition={{ duration: 0.6 }}
//         className="w-full max-w-md bg-white border border-gray-300 p-10 rounded-2xl shadow-lg"
//       >
//         <div className="text-center mb-8">
//           <h1 className="text-3xl font-semibold text-gray-800 tracking-tight">Welcome Back </h1>
//           <p className="text-sm text-gray-500 mt-2">Sign in to your dashboard</p>
//         </div>

//         <form onSubmit={formik.handleSubmit} className="space-y-6">
//           {/* Username */}
//           <div>
//             <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
//             <div className="flex items-center border border-gray-300 rounded-md px-4 py-3 focus-within:ring-2 focus-within:ring-green-500 transition-shadow shadow-sm hover:shadow-md">
//               <FiUser className="text-gray-400 mr-3 text-lg" />
//               <input
//                 type="text"
//                 name="username"
//                 autoComplete="username"
//                 value={formik.values.username}
//                 onChange={formik.handleChange}
//                 onBlur={formik.handleBlur}
//                 placeholder="Enter your username"
//                 className="w-full bg-transparent outline-none text-gray-800 placeholder-gray-400 text-base"
//               />
//             </div>
//             {formik.touched.username && formik.errors.username && (
//               <p className="text-red-500 text-xs mt-1 ml-1">{formik.errors.username}</p>
//             )}
//           </div>

//           {/* Password */}
//           <div>
//             <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
//             <div className="flex items-center border border-gray-300 rounded-md px-4 py-3 focus-within:ring-2 focus-within:ring-green-500 transition-shadow shadow-sm hover:shadow-md">
//               <FiLock className="text-gray-400 mr-3 text-lg" />
//               <input
//                 type="password"
//                 name="password"
//                 autoComplete="current-password"
//                 value={formik.values.password}
//                 onChange={formik.handleChange}
//                 onBlur={formik.handleBlur}
//                 placeholder="Enter your password"
//                 className="w-full bg-transparent outline-none text-gray-800 placeholder-gray-400 text-base"
//               />
//             </div>
//             {formik.touched.password && formik.errors.password && (
//               <p className="text-red-500 text-xs mt-1 ml-1">{formik.errors.password}</p>
//             )}
//           </div>

//           {/* Error Message */}
//           {state.error && (
//             <div className="text-red-600 text-sm text-center font-medium">{state.error}</div>
//           )}

//           {/* Submit */}
//           <button
//             type="submit"
//             className="w-full py-3 bg-green-600 hover:bg-green-700 transition-all text-white rounded-lg font-semibold shadow-lg shadow-green-400/30 hover:shadow-green-600/50"
//             aria-label="Log In"
//           >
//             Log In
//           </button>
//         </form>
//       </motion.div>
//     </div>
//   );
// };

// export default LogIn;
import { useEffect, useReducer, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useNavigate, useSearchParams } from "react-router-dom";
// JSX references are not counted by this project's base no-unused-vars rule.
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FiUser,
  FiUsers,
  FiBriefcase,
  FiLock,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiAlertTriangle,
  FiClock,
  FiCalendar,
  FiFileText,
  FiUserPlus,
  FiInbox,
  FiCheckCircle,
  FiTarget,
} from "react-icons/fi";
import useAuth from "../../hooks/useAuth";
import axiosInstance from "../../components/common/AxiosInstance";

/* -------------------------------------------------------------------------- */
/*  Brand colours – ONE system for all three portals                           */
/*  Swap GREEN for the exact hex from your Schaeffler brand guide if it differs */
/* -------------------------------------------------------------------------- */

const GREEN = "#00893D"; // Schaeffler green – buttons, focus, icon chips
const GREEN_DARK = "#006B30"; // hover / pressed
const GREEN_LIGHT = "#5BD08A"; // green on dark backgrounds (rings, glow)
const GRAPHITE = "#17201C"; // side panel
const INK = "#1A211E"; // headings & input text
const MUTED = "#56625C"; // secondary text
const LINE = "#D6DDD9"; // borders
const PAPER = "#F4F6F5"; // form-side background

/* -------------------------------------------------------------------------- */
/*  Portals – edit roles / routes here to match your backend                   */
/* -------------------------------------------------------------------------- */

const ROLE_ROUTES = {
  Employee: "/employee/dashboard",
  User: "/user/dashboard",
  HR: "/hr/dashboard",
  Admin: "/admin/dashboard",
  Manager: "/manager/dashboard",
};

const PORTALS = [
  {
    key: "employee",
    label: "Employee",
    icon: FiUser,
    roles: ["Employee", "User"], // backend roles that belong to this portal
    headline: "Your work life, all in one place.",
    copy: "Check in, apply for leave and download payslips without chasing anyone.",
    cards: [
      { icon: FiClock, title: "Today", value: "Checked in 9:02 AM", sub: "On time" },
      { icon: FiCalendar, title: "Leave balance", value: "12 days", sub: "Enough for a long weekend" },
      { icon: FiFileText, title: "Payslip", value: "September ready", sub: "Download as PDF" },
    ],
  },
  {
    key: "hr",
    label: "HR",
    icon: FiUsers,
    roles: ["HR", "Admin"],
    headline: "Hire, onboard and support your people.",
    copy: "Manage records, leave requests and onboarding from one clean workspace.",
    cards: [
      { icon: FiUserPlus, title: "New joiners", value: "5 this month", sub: "2 still onboarding" },
      { icon: FiInbox, title: "Leave requests", value: "14 pending", sub: "Oldest from 2 days ago" },
      { icon: FiBriefcase, title: "Open positions", value: "8 roles", sub: "3 interviews today" },
    ],
  },
  {
    key: "manager",
    label: "Manager",
    icon: FiBriefcase,
    roles: ["Manager"],
    headline: "Keep your team moving.",
    copy: "See who's in, approve requests and track goals before your next check-in.",
    cards: [
      { icon: FiUsers, title: "Team today", value: "18 of 22 in", sub: "4 on approved leave" },
      { icon: FiCheckCircle, title: "Approvals", value: "6 waiting", sub: "Needs your review" },
      { icon: FiTarget, title: "Goals", value: "87% on track", sub: "Q4 reviews start soon" },
    ],
  },
];

const SAVED_KEY = "login:username";

const readSavedUsername = () => {
  try {
    return localStorage.getItem(SAVED_KEY) || "";
  } catch {
    return "";
  }
};

const writeSavedUsername = (username) => {
  try {
    if (username) localStorage.setItem(SAVED_KEY, username);
    else localStorage.removeItem(SAVED_KEY);
  } catch {
    /* storage unavailable – ignore */
  }
};

const getErrorMessage = (error) => {
  if (!error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }
  const { status } = error.response;
  if (status === 400 || status === 401 || status === 403) {
    return "Username or password is incorrect.";
  }
  if (status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (status >= 500) return "The server ran into a problem. Try again shortly.";
  return "Couldn't sign you in. Try again.";
};

const loginReducer = (state, action) => {
  switch (action.type) {
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "CLEAR_ERROR":
      return state.error ? { ...state, error: "" } : state;
    default:
      return state;
  }
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

// Placeholder mark – replace with your official logo asset.
const Logo = ({ className = "", color = GREEN }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="15" cy="20" r="11" fill={color} opacity="0.95" />
    <circle cx="26" cy="20" r="11" fill={color} opacity="0.45" />
  </svg>
);

// Bearing-style concentric rings: a nod to the product world, kept very quiet.
const BearingRings = ({ spin }) => (
  <div
    className="pointer-events-none absolute -bottom-52 -right-52 h-[640px] w-[640px]"
    aria-hidden="true"
  >
    <svg viewBox="0 0 640 640" className="h-full w-full">
      {[300, 240, 180, 120, 60].map((r) => (
        <circle
          key={r}
          cx="320"
          cy="320"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
    <motion.svg
      viewBox="0 0 640 640"
      className="absolute inset-0 h-full w-full"
      animate={spin ? { rotate: 360 } : undefined}
      transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
    >
      <circle
        cx="320"
        cy="320"
        r="210"
        fill="none"
        stroke={GREEN_LIGHT}
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeDasharray="3 14"
        strokeLinecap="round"
      />
    </motion.svg>
  </div>
);

const InfoCard = ({ card, index, still }) => {
  const Icon = card.icon;
  const offsets = ["ml-0", "ml-10", "ml-4"];
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: 0.08 * index, duration: 0.45, ease: "easeOut" }}
      className={`${offsets[index % 3]} w-full max-w-[300px]`}
    >
      <motion.div
        animate={still ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5 + index, repeat: Infinity, ease: "easeInOut" }}
        className="flex items-center gap-4 rounded-2xl p-4"
        style={{
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl text-white"
          style={{ backgroundColor: GREEN }}
        >
          <Icon aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-white/60">{card.title}</p>
          <p className="truncate text-base font-bold text-white">{card.value}</p>
          <p className="truncate text-xs text-white/60">{card.sub}</p>
        </div>
      </motion.div>
    </motion.div>
  );
};

// `Icon` is rendered as a JSX component below.
// eslint-disable-next-line no-unused-vars
const Field = ({ id, label, icon: Icon, error, trailing, children }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold" style={{ color: INK }}>
      {label}
    </label>
    <div
      className={`flex h-12 items-center rounded-xl border bg-white px-3.5 transition-colors focus-within:ring-2 ${
        error
          ? "border-red-500 focus-within:ring-red-200"
          : "border-[#D6DDD9] hover:border-[#9FB0A7] focus-within:border-[#00893D] focus-within:ring-[#00893D]/25"
      }`}
    >
      <Icon className="mr-3 shrink-0 text-lg" style={{ color: MUTED }} aria-hidden="true" />
      {children}
      {trailing}
    </div>
    {error && (
      <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
        {error}
      </p>
    )}
  </div>
);

const inputClass =
  "h-full w-full bg-transparent text-[15px] text-[#1A211E] placeholder-[#56625C] outline-none disabled:cursor-not-allowed disabled:opacity-60";

/* -------------------------------------------------------------------------- */
/*  Popup: shown when a valid account signs in on the wrong portal tab         */
/* -------------------------------------------------------------------------- */

const WrongPortalDialog = ({ owner, current, onSwitch, onClose, reduceMotion }) => {
  const tryAgainRef = useRef(null);
  const switchRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const OwnerIcon = owner.icon;

  // Focus the main action, close on Escape, keep Tab inside the dialog.
  useEffect(() => {
    switchRef.current?.focus();
    const handleKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const first = tryAgainRef.current;
      const last = switchRef.current;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="wrong-portal-title"
        aria-describedby="wrong-portal-desc"
        initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}
      >
        <span
          className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl text-white"
          style={{ backgroundColor: GREEN }}
        >
          <OwnerIcon aria-hidden="true" />
        </span>

        <h2
          id="wrong-portal-title"
          className="mt-4 text-xl font-extrabold tracking-tight"
          style={{ color: INK }}
        >
          Wrong portal selected
        </h2>
        <p
          id="wrong-portal-desc"
          className="mt-2 text-[15px] leading-relaxed"
          style={{ color: MUTED }}
        >
          Your username and password are correct, but this account belongs to the{" "}
          <strong style={{ color: INK }}>{owner.label}</strong> portal, not the {current.label}{" "}
          portal.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            ref={tryAgainRef}
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-[#D6DDD9] bg-white px-5 text-sm font-semibold text-[#1A211E] transition-colors hover:bg-[#F4F6F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]"
          >
            Try again
          </button>
          <button
            ref={switchRef}
            type="button"
            onClick={onSwitch}
            className="h-11 rounded-xl bg-[#00893D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]"
          >
            Go to {owner.label} portal
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Screen                                                                    */
/* -------------------------------------------------------------------------- */

const LoginScreen = ({ portal }) => {
  const savedUsername = useRef(readSavedUsername()).current;
  const [state, dispatch] = useReducer(loginReducer, { error: "" });
  const [remember, setRemember] = useState(Boolean(savedUsername));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const passwordRef = useRef(null);
  const submitRef = useRef(null);
  const [wrongPortal, setWrongPortal] = useState(null); // the portal the account really belongs to

  const { login } = useAuth();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();

  const formik = useFormik({
    initialValues: { username: savedUsername, password: "" },
    validationSchema: Yup.object({
      username: Yup.string().trim().required("Enter your username"),
      password: Yup.string().required("Enter your password"),
    }),
    onSubmit: async (values, { setFieldValue }) => {
      dispatch({ type: "CLEAR_ERROR" });
      const username = values.username.trim();

      try {
        const response = await axiosInstance.post("/auth/login", { ...values, username });
        const { token, role, EmpId } = response.data;

        // Validate BEFORE saving a session, so a wrong portal or unknown
        // role never leaves the user half signed-in.
        const destination = ROLE_ROUTES[role];
        const owner = PORTALS.find((p) => p.roles.includes(role));

        if (!destination || !owner) {
          dispatch({
            type: "SET_ERROR",
            payload: "Your account has no dashboard assigned. Contact your administrator.",
          });
          return;
        }
        if (owner.key !== portal.key) {
          // Wrong tab: nothing is saved. Show the popup instead.
          setWrongPortal(owner);
          return;
        }

        writeSavedUsername(remember ? username : "");
        login(token, role, EmpId);
        navigate(destination, { replace: true });
      } catch (error) {
        dispatch({ type: "SET_ERROR", payload: getErrorMessage(error) });
        if (error.response) {
          setFieldValue("password", "", false);
          passwordRef.current?.focus();
        }
      }
    },
  });

  const submitting = formik.isSubmitting;
  const usernameError = formik.touched.username && formik.errors.username;
  const passwordError = formik.touched.password && formik.errors.password;

  const handleChange = (e) => {
    dispatch({ type: "CLEAR_ERROR" });
    formik.handleChange(e);
  };

  // Each portal has its own link (/login?portal=hr), so a bookmark opens the right tab.
  const selectPortal = (key) => {
    if (key === portal.key) return;
    dispatch({ type: "CLEAR_ERROR" });
    setSearchParams({ portal: key }, { replace: true });
  };

  // Popup: "Go to X portal" switches the tab; typed username/password are kept.
  const switchToOwnerPortal = () => {
    const key = wrongPortal?.key;
    setWrongPortal(null);
    if (key) setSearchParams({ portal: key }, { replace: true });
    requestAnimationFrame(() => submitRef.current?.focus());
  };

  // Popup: "Try again" closes it and puts the cursor back in the password field.
  const closeWrongPortal = () => {
    setWrongPortal(null);
    requestAnimationFrame(() => passwordRef.current?.focus());
  };

  const handlePortalKey = (e, index) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const next = (index + move + PORTALS.length) % PORTALS.length;
    selectPortal(PORTALS[next].key);
    e.currentTarget.parentElement.querySelectorAll('[role="radio"]')[next]?.focus();
  };

  const detectCapsLock = (e) => {
    if (typeof e.getModifierState === "function") setCapsLock(e.getModifierState("CapsLock"));
  };

  return (
    <div
      className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]"
      style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}
    >
      {/* ------------------------------ Brand panel ------------------------------ */}
      <aside
        className="relative hidden flex-col justify-between overflow-hidden p-12 lg:flex"
        style={{ backgroundColor: GRAPHITE }}
      >
        <div
          className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full"
          style={{ background: `radial-gradient(circle, ${GREEN}40, transparent 65%)` }}
          aria-hidden="true"
        />
        <BearingRings spin={!reduceMotion} />

        <div className="relative flex items-center gap-3 text-white">
          <Logo className="h-9 w-9" color={GREEN_LIGHT} />
          <span className="text-lg font-semibold tracking-tight">Employee Management System</span>
        </div>

        <div className="relative space-y-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={portal.key}
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="max-w-md"
            >
              <h2 className="text-[42px] font-extrabold leading-[1.1] tracking-tight text-white">
                {portal.headline}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/70">{portal.copy}</p>
            </motion.div>
          </AnimatePresence>

          <div className="min-h-[270px]" aria-hidden="true">
            <AnimatePresence mode="wait">
              <motion.div
                key={portal.key}
                className="flex flex-col gap-4"
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {portal.cards.map((card, i) => (
                  <InfoCard key={card.title} card={card} index={i} still={reduceMotion} />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <p className="relative text-xs text-white/50">
          Sample preview shown. © {new Date().getFullYear()} Employee Management System
        </p>
      </aside>

      {/* ------------------------------- Form panel ------------------------------ */}
      <main className="flex items-center justify-center px-6 py-12" style={{ backgroundColor: PAPER }}>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-[420px]"
        >
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo className="h-8 w-8" />
            <span className="font-semibold tracking-tight" style={{ color: INK }}>
              Employee Management System
            </span>
          </div>

          <h1 className="text-[32px] font-extrabold tracking-tight" style={{ color: INK }}>
            Welcome back
          </h1>
          <p className="mt-2 text-[15px]" style={{ color: MUTED }}>
            Choose your portal, then sign in with your account.
          </p>

          {/* Portal switcher */}
          <div
            role="radiogroup"
            aria-label="Sign in as"
            className="mt-7 grid grid-cols-3 gap-1 rounded-2xl bg-[#E4EAE7] p-1"
          >
            {PORTALS.map((p, i) => {
              const active = p.key === portal.key;
              const Icon = p.icon;
              return (
                <button
                  key={p.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  disabled={submitting}
                  onClick={() => selectPortal(p.key)}
                  onKeyDown={(e) => handlePortalKey(e, i)}
                  className="relative z-10 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#00893D] disabled:cursor-not-allowed"
                  style={{ color: active ? GREEN : MUTED }}
                >
                  {active && (
                    <motion.span
                      layoutId="portal-pill"
                      className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                    />
                  )}
                  <Icon aria-hidden="true" />
                  {p.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={formik.handleSubmit} noValidate className="mt-6 space-y-5">
            <Field id="username" label="Username" icon={FiUser} error={usernameError}>
              <input
                id="username"
                type="text"
                name="username"
                autoComplete="username"
                autoFocus={!savedUsername}
                autoCapitalize="none"
                spellCheck={false}
                value={formik.values.username}
                onChange={handleChange}
                onBlur={formik.handleBlur}
                disabled={submitting}
                placeholder="Enter your username"
                aria-invalid={Boolean(usernameError)}
                aria-describedby={usernameError ? "username-error" : undefined}
                className={inputClass}
              />
            </Field>

            <div>
              <Field
                id="password"
                label="Password"
                icon={FiLock}
                error={passwordError}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="-mr-1.5 ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#56625C] transition-colors hover:bg-[#EEF2F0] hover:text-[#1A211E] focus-visible:outline-2 focus-visible:outline-[#00893D]"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                }
              >
                <input
                  id="password"
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={formik.values.password}
                  onChange={handleChange}
                  onBlur={(e) => {
                    formik.handleBlur(e);
                    setCapsLock(false);
                  }}
                  onKeyDown={detectCapsLock}
                  onKeyUp={detectCapsLock}
                  disabled={submitting}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  className={inputClass}
                />
              </Field>
              {capsLock && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <FiAlertTriangle aria-hidden="true" /> Caps Lock is on
                </p>
              )}
            </div>

            <label
              className="flex w-fit cursor-pointer items-center gap-2.5 text-sm select-none"
              style={{ color: INK }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                disabled={submitting}
                className="h-4 w-4 cursor-pointer"
                style={{ accentColor: GREEN }}
              />
              Remember my username
            </label>

            <div aria-live="assertive">
              {state.error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
                >
                  <FiAlertCircle className="mt-0.5 shrink-0 text-base" aria-hidden="true" />
                  <span>{state.error}</span>
                </div>
              )}
            </div>

            <button
              ref={submitRef}
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#00893D] text-[15px] font-bold text-white transition-colors hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D] disabled:cursor-not-allowed disabled:opacity-80"
              style={{ boxShadow: `0 12px 26px -12px ${GREEN}` }}
            >
              {submitting ? (
                <>
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                  Signing in…
                </>
              ) : (
                `Sign in as ${portal.label}`
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm" style={{ color: MUTED }}>
            Forgot your password? Contact your system administrator.
          </p>
        </motion.div>
      </main>

      <AnimatePresence>
        {wrongPortal && (
          <WrongPortalDialog
            key="wrong-portal"
            owner={wrongPortal}
            current={portal}
            onSwitch={switchToOwnerPortal}
            onClose={closeWrongPortal}
            reduceMotion={reduceMotion}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Wrapper:  /login   /login?portal=hr   /login?portal=manager               */
/*  Works on your existing /login route. Missing or unknown value = Employee.  */
/* -------------------------------------------------------------------------- */

const LogIn = () => {
  const [searchParams] = useSearchParams();
  const portal = PORTALS.find((p) => p.key === searchParams.get("portal")) || PORTALS[0];
  return <LoginScreen portal={portal} />;
};

export default LogIn;
