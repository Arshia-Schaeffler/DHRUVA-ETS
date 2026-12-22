// import { useState } from "react";
// import { NavLink } from "react-router-dom";
// import { motion, AnimatePresence } from "framer-motion";
// import { FiChevronLeft, FiChevronRight, FiLogOut, FiX } from "react-icons/fi";

// /**
//  * Color system — pulled straight from the login page so the whole app reads
//  * as one product instead of "login screen" + "generic admin template".
//  *
//  *   --sidebar-from : #0B2A1C   (deep forest green, top of gradient)
//  *   --sidebar-to   : #10331F   (slightly lighter, bottom of gradient)
//  *   --accent       : #1FA35A   (emerald — same family as the "Log in" button)
//  *   --accent-soft  : rgba(31, 163, 90, 0.14)
//  *   --text-muted   : #9DB3A4   (desaturated green-gray, not pure gray)
//  */

// const Tooltip = ({ label, show }) => (
//   <AnimatePresence>
//     {show && (
//       <motion.div
//         initial={{ opacity: 0, x: -6 }}
//         animate={{ opacity: 1, x: 0 }}
//         exit={{ opacity: 0, x: -6 }}
//         transition={{ duration: 0.12 }}
//         className="absolute left-full ml-3 whitespace-nowrap rounded-md bg-[#0B2A1C]
//                    px-2.5 py-1.5 text-xs font-medium text-white shadow-lg z-50 pointer-events-none"
//       >
//         {label}
//       </motion.div>
//     )}
//   </AnimatePresence>
// );

// const NavRow = ({ item, open, isSub }) => {
//   const [hovered, setHovered] = useState(false);

//   return (
//     <div
//       className="relative"
//       onMouseEnter={() => setHovered(true)}
//       onMouseLeave={() => setHovered(false)}
//     >
//       <NavLink
//         to={item.path}
//         end={item.end}
//         className={({ isActive }) =>
//           `group relative flex items-center rounded-lg transition-colors duration-150
//            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1FA35A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B2A1C]
//            ${open ? "gap-3 px-3" : "justify-center px-0"} 
//            ${isSub ? "py-2.5 text-[13px]" : "py-2.5 text-[14px]"}
//            ${
//              isActive
//                ? "bg-[#1FA35A] text-white font-medium shadow-sm"
//                : "text-[#C7D6CC] hover:bg-white/[0.06] hover:text-white"
//            }`
//         }
//       >
//         {({ isActive }) => (
//           <>
//             {/* active left accent bar (only meaningful when expanded) */}
//             {isActive && open && (
//               <motion.span
//                 layoutId={isSub ? "sub-active-bar" : "active-bar"}
//                 className="absolute -left-2 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-white"
//               />
//             )}
//             <span className="shrink-0 text-[17px]">{item.icon}</span>
//             <AnimatePresence>
//               {open && (
//                 <motion.span
//                   initial={{ opacity: 0, x: -8 }}
//                   animate={{ opacity: 1, x: 0 }}
//                   exit={{ opacity: 0, x: -8 }}
//                   transition={{ duration: 0.15 }}
//                   className="whitespace-nowrap"
//                 >
//                   {item.name}
//                 </motion.span>
//               )}
//             </AnimatePresence>

//             {/* badge */}
//             {item.badge ? (
//               open ? (
//                 <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white">
//                   {item.badge}
//                 </span>
//               ) : (
//                 <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F97316] ring-2 ring-[#0B2A1C]" />
//               )
//             ) : null}
//           </>
//         )}
//       </NavLink>
//       <Tooltip label={item.name} show={!open && hovered} />
//     </div>
//   );
// };

// const SidebarWrapper = ({
//   open,
//   setOpen,
//   menuItems,
//   teamItems = [],
//   baseTeamPath = "",
//   title = "",
//   // NEW — pass a real logo instead of a generic "Admin Panel" label.
//   // logoSrc: an image URL / imported asset (same source you used on the
//   //          login page). When not provided, falls back to a modest text
//   //          wordmark instead of a colored letter badge.
//   logoSrc = null,
//   // Optional small caption under/beside the logo when expanded, e.g. "Admin".
//   // Keep it short — this is meant to be quiet, not a second title.
//   subtitle = "",
//   user = null,
//   onLogout,
//   mobileOpen = false,
//   setMobileOpen,
// }) => {
//   return (
//     <>
//       {/* mobile backdrop */}
//       <AnimatePresence>
//         {mobileOpen && (
//           <motion.div
//             initial={{ opacity: 0 }}
//             animate={{ opacity: 1 }}
//             exit={{ opacity: 0 }}
//             onClick={() => setMobileOpen?.(false)}
//             className="fixed inset-0 z-30 bg-black/40 md:hidden"
//           />
//         )}
//       </AnimatePresence>

//       <aside
//         className={`fixed top-0 left-0 z-40 flex h-screen flex-col
//           bg-gradient-to-b from-[#0B2A1C] to-[#10331F]
//           transition-all duration-300 ease-out
//           ${open ? "w-64" : "w-[72px]"}
//           ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
//         `}
//       >
//         {/* Brand / top row — a logo, not a badge + label */}
//         <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
//           <div className="flex items-center gap-2.5 overflow-hidden">
//             {logoSrc ? (
//               <img
//                 src={logoSrc}
//                 alt={title || "Logo"}
//                 className="h-6 w-auto shrink-0 object-contain object-left"
//               />
//             ) : (
//               // Modest fallback: quiet text wordmark, no colored badge.
//               // Swap the word below for your real brand name if it isn't
//               // "SCHAEFFLER", or better — pass logoSrc once the asset is wired up.
//               <span className="shrink-0 text-[15px] font-semibold tracking-tight text-white">
//                 {title || "SCHAEFFLER"}
//               </span>
//             )}
//             <AnimatePresence>
//               {open && subtitle && (
//                 <motion.span
//                   initial={{ opacity: 0, x: -8 }}
//                   animate={{ opacity: 1, x: 0 }}
//                   exit={{ opacity: 0, x: -8 }}
//                   className="whitespace-nowrap text-[11px] font-medium text-[#7C9184]"
//                 >
//                   {subtitle}
//                 </motion.span>
//               )}
//             </AnimatePresence>
//           </div>

//           {/* desktop collapse toggle */}
//           <button
//             onClick={() => setOpen(!open)}
//             className="hidden md:grid h-7 w-7 place-items-center rounded-md text-[#9DB3A4] hover:bg-white/10 hover:text-white transition-colors"
//             aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
//           >
//             {open ? <FiChevronLeft size={16} /> : <FiChevronRight size={16} />}
//           </button>

//           {/* mobile close */}
//           <button
//             onClick={() => setMobileOpen?.(false)}
//             className="grid h-7 w-7 place-items-center rounded-md text-[#9DB3A4] hover:bg-white/10 hover:text-white md:hidden"
//             aria-label="Close sidebar"
//           >
//             <FiX size={16} />
//           </button>
//         </div>

//         {/* Nav */}
//         <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-width:thin] [scrollbar-color:#1FA35A_transparent]">
//           <nav className="space-y-1">
//             {menuItems.map((item, idx) => (
//               <NavRow key={idx} item={item} open={open} />
//             ))}
//           </nav>

//           {teamItems.length > 0 && (
//             <div className="mt-6">
//               <div className="mb-2 flex items-center gap-2 px-1">
//                 {open && (
//                   <span className="text-[11px] font-medium text-[#7C9184]">Teams</span>
//                 )}
//                 <span className="h-px flex-1 bg-white/10" />
//               </div>
//               <nav className="space-y-1">
//                 {teamItems.map((item, idx) => (
//                   <NavRow
//                     key={idx}
//                     item={{ ...item, path: `${baseTeamPath}/${item.path}` }}
//                     open={open}
//                     isSub
//                   />
//                 ))}
//               </nav>
//             </div>
//           )}
//         </div>

//         {/* User / logout footer */}
//         {user && (
//           <div className="border-t border-white/10 p-3">
//             <div className={`flex items-center rounded-lg ${open ? "gap-3 px-2" : "justify-center"} py-2`}>
//               <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1FA35A]/20 text-[13px] font-semibold text-[#4ADE80] ring-1 ring-[#1FA35A]/40">
//                 {user.initials}
//               </span>
//               {open && (
//                 <div className="min-w-0 flex-1">
//                   <p className="truncate text-[13px] font-medium text-white">{user.name}</p>
//                   <p className="truncate text-[11px] text-[#9DB3A4]">{user.role}</p>
//                 </div>
//               )}
//               {open && (
//                 <button
//                   onClick={onLogout}
//                   aria-label="Log out"
//                   className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-[#9DB3A4] hover:bg-white/10 hover:text-white transition-colors"
//                 >
//                   <FiLogOut size={15} />
//                 </button>
//               )}
//             </div>
//           </div>
//         )}
//       </aside>
//     </>
//   );
// };

// export default SidebarWrapper;
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiLogOut,
  FiX,
} from "react-icons/fi";

/**
 * Sidebar – light, quiet, one accent colour.
 *
 *  Green  #00893D  → active item, focus rings, badge. Nothing else is coloured.
 *  Ink    #1A211E  → text          Muted #56625C → secondary text
 *  Line   #E3E8E5  → borders       Hover #F1F4F2 / Active tint #E8F3EC
 *
 * LOGO: put the official files in your Vite `public/` folder
 *   public/schaeffler-logo.svg        (full logo, shown when expanded)
 *   public/schaeffler-icon.svg        (small mark, shown when collapsed)
 * If a file is missing the sidebar falls back to a plain text wordmark.
 *
 * Widths are unchanged (256px open, 72px collapsed), so your layout margins still fit.
 */

const GREEN = "#00893D";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Plain text fallback, only used when the logo files are not found.
const Wordmark = ({ compact }) => (
  <span
    className="select-none font-extrabold tracking-wide"
    style={{ color: GREEN, fontSize: compact ? 20 : 15 }}
  >
    {compact ? "S" : "SCHAEFFLER"}
  </span>
);

const useIsDesktop = () => {
  const query = "(min-width: 768px)";
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
};

// Tooltip rendered in <body> so the sidebar's scroll area can never clip it.
const Tip = ({ label, enabled, className = "", children }) => {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!enabled) setPos(null);
  }, [enabled]);

  const show = () => {
    if (!enabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ top: r.top + r.height / 2, left: r.right + 12 });
  };
  const hide = () => setPos(null);

  return (
    <div
      ref={ref}
      className={className}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {createPortal(
        <AnimatePresence>
          {enabled && pos && (
            <motion.div
              role="tooltip"
              initial={{ opacity: 0, x: -6, y: "-50%" }}
              animate={{ opacity: 1, x: 0, y: "-50%" }}
              exit={{ opacity: 0, x: -6, y: "-50%" }}
              transition={{ duration: 0.12 }}
              style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 60 }}
              className="pointer-events-none whitespace-nowrap rounded-md bg-[#1A211E] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg"
            >
              {label}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Nav item                                                                  */
/* -------------------------------------------------------------------------- */

const NavRow = ({ item, expanded, isSub, onNavigate }) => {
  const collapsedLabel = item.badge ? `${item.name}, ${item.badge} new` : item.name;

  return (
    <Tip label={item.name} enabled={!expanded}>
      <NavLink
        to={item.path}
        end={item.end}
        onClick={onNavigate}
        aria-label={!expanded ? collapsedLabel : undefined}
        className={({ isActive }) =>
          `relative flex h-10 items-center rounded-lg outline-none transition-colors duration-150
           focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00893D]
           ${expanded ? "gap-3 px-3" : "justify-center"}
           ${isSub ? "text-[13px]" : "text-[14px]"}
           ${
             isActive
               ? "bg-[#E8F3EC] font-semibold text-[#006B30]"
               : "text-[#3B4742] hover:bg-[#F1F4F2] hover:text-[#1A211E]"
           }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId={isSub ? "sidebar-bar-sub" : "sidebar-bar-main"}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#00893D]"
                aria-hidden="true"
              />
            )}
            <span
              className={`shrink-0 text-[17px] ${isActive ? "text-[#00893D]" : "text-[#6B7A73]"}`}
              aria-hidden="true"
            >
              {item.icon}
            </span>

            {expanded && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="truncate whitespace-nowrap"
              >
                {item.name}
              </motion.span>
            )}

            {item.badge ? (
              expanded ? (
                <span className="ml-auto rounded-full bg-[#00893D] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              ) : (
                <span
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#00893D] ring-2 ring-white"
                  aria-hidden="true"
                />
              )
            ) : null}
          </>
        )}
      </NavLink>
    </Tip>
  );
};

/* -------------------------------------------------------------------------- */
/*  Sidebar                                                                   */
/* -------------------------------------------------------------------------- */

const SidebarWrapper = ({
  open,
  setOpen,
  menuItems = [],
  teamItems = [],
  baseTeamPath = "",
  title = "",
  subtitle = "", // short role label next to the logo, e.g. "Admin"
  logoSrc = "/schaeffler-logo.svg",
  logoIconSrc = "/schaeffler-icon.svg",
  user = null, // { name, role, photo? }  – optional
  onLogout,
  mobileOpen = false,
  setMobileOpen,
}) => {
  const isDesktop = useIsDesktop();
  const expanded = isDesktop ? open : true; // the mobile drawer is always full width
  const drawerOpen = !isDesktop && mobileOpen;

  const [teamsOpen, setTeamsOpen] = useState(true);
  const [logoFailed, setLogoFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);

  const closeRef = useRef(null);
  const setMobileOpenRef = useRef(setMobileOpen);
  setMobileOpenRef.current = setMobileOpen;
  const closeDrawer = () => setMobileOpenRef.current?.(false);

  const roleLabel = subtitle || title.replace(/\s*panel$/i, "");

  // Mobile drawer: Escape closes, page behind doesn't scroll, focus moves in.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpenRef.current?.(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  return (
    <>
      {/* mobile backdrop */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <aside
        aria-label={title || "Sidebar"}
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#E3E8E5] bg-white
          transition-[width,transform,visibility] duration-300 ease-out motion-reduce:transition-none
          w-64 ${open ? "md:w-64" : "md:w-[72px]"}
          ${mobileOpen ? "visible translate-x-0 shadow-xl md:shadow-none" : "invisible -translate-x-full md:visible md:translate-x-0"}
        `}
      >
        {/* Desktop collapse toggle – sits on the sidebar edge */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={open}
          className="absolute -right-3 top-[22px] z-10 hidden h-6 w-6 place-items-center rounded-full border border-[#D6DDD9] bg-white text-[#56625C] shadow-sm outline-none transition-colors hover:text-[#00893D] focus-visible:ring-2 focus-visible:ring-[#00893D] md:grid"
        >
          {open ? <FiChevronLeft size={14} /> : <FiChevronRight size={14} />}
        </button>

        {/* Brand row */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-[#E3E8E5] ${
            expanded ? "justify-between px-5" : "justify-center"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            {expanded ? (
              logoFailed ? (
                <Wordmark />
              ) : (
                <img
                  src={logoSrc}
                  alt="Schaeffler"
                  onError={() => setLogoFailed(true)}
                  className="h-6 w-auto max-w-[140px] shrink-0 object-contain object-left"
                />
              )
            ) : iconFailed ? (
              <Wordmark compact />
            ) : (
              <img
                src={logoIconSrc}
                alt="Schaeffler"
                onError={() => setIconFailed(true)}
                className="h-7 w-7 object-contain"
              />
            )}

            {expanded && roleLabel && (
              <>
                <span className="h-5 w-px shrink-0 bg-[#D6DDD9]" aria-hidden="true" />
                <span className="truncate text-[13px] font-medium text-[#56625C]">
                  {roleLabel}
                </span>
              </>
            )}
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close menu"
            className="grid h-8 w-8 place-items-center rounded-md text-[#56625C] outline-none hover:bg-[#F1F4F2] focus-visible:ring-2 focus-visible:ring-[#00893D] md:hidden"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 [scrollbar-width:thin] [scrollbar-color:#D6DDD9_transparent]">
          <nav aria-label="Main" className="space-y-1">
            {menuItems.map((item) => (
              <NavRow key={item.path} item={item} expanded={expanded} onNavigate={closeDrawer} />
            ))}
          </nav>

          {teamItems.length > 0 && (
            <div className="mt-6">
              {expanded ? (
                <button
                  type="button"
                  onClick={() => setTeamsOpen((v) => !v)}
                  aria-expanded={teamsOpen}
                  aria-controls="sidebar-teams"
                  className="mb-1 flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs font-semibold text-[#56625C] outline-none transition-colors hover:text-[#1A211E] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00893D]"
                >
                  Teams
                  <FiChevronDown
                    size={14}
                    className={`transition-transform ${teamsOpen ? "" : "-rotate-90"}`}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <div className="mx-3 mb-2 h-px bg-[#E3E8E5]" aria-hidden="true" />
              )}

              <AnimatePresence initial={false}>
                {(teamsOpen || !expanded) && (
                  <motion.nav
                    id="sidebar-teams"
                    aria-label="Teams"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {teamItems.map((item) => (
                      <NavRow
                        key={item.path}
                        item={{ ...item, path: `${baseTeamPath}/${item.path}` }}
                        expanded={expanded}
                        isSub
                        onNavigate={closeDrawer}
                      />
                    ))}
                  </motion.nav>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Footer: user card + log out */}
        {(user || onLogout) && (
          <div className="shrink-0 border-t border-[#E3E8E5] p-3">
            {user ? (
              <div
                className={`flex items-center ${
                  expanded ? "gap-3 rounded-xl px-2 py-1.5" : "flex-col gap-2 py-1"
                }`}
              >
                <Tip label={user.name} enabled={!expanded} className="shrink-0">
                  <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-[#E8F3EC] text-[13px] font-semibold text-[#006B30]">
                    {user.photo ? (
                      <img src={user.photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      user.initials || getInitials(user.name)
                    )}
                  </span>
                </Tip>

                {expanded && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#1A211E]">
                      {user.name}
                    </p>
                    <p className="truncate text-[12px] text-[#56625C]">{user.role}</p>
                  </div>
                )}

                {onLogout && (
                  <Tip label="Log out" enabled={!expanded} className="shrink-0">
                    <button
                      type="button"
                      onClick={onLogout}
                      aria-label="Log out"
                      className="grid h-9 w-9 place-items-center rounded-lg text-[#56625C] outline-none transition-colors hover:bg-[#F1F4F2] hover:text-[#1A211E] focus-visible:ring-2 focus-visible:ring-[#00893D]"
                    >
                      <FiLogOut size={16} />
                    </button>
                  </Tip>
                )}
              </div>
            ) : (
              <Tip label="Log out" enabled={!expanded}>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Log out"
                  className={`flex h-10 w-full items-center rounded-lg text-[14px] text-[#3B4742] outline-none transition-colors hover:bg-[#F1F4F2] hover:text-[#1A211E] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00893D] ${
                    expanded ? "gap-3 px-3" : "justify-center"
                  }`}
                >
                  <FiLogOut size={17} className="shrink-0 text-[#6B7A73]" aria-hidden="true" />
                  {expanded && <span>Log out</span>}
                </button>
              </Tip>
            )}
          </div>
        )}
      </aside>
    </>
  );
};

export default SidebarWrapper;
