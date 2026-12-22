


// import {
//   FiBarChart2,
//   FiMonitor,
//   FiUsers,
//   FiClock,
//   FiBriefcase,
//   FiFileText,
// } from "react-icons/fi";
// import SidebarWrapper from "../../common/SidebarWrapper";

// const ManagerSidebar = ({ open, setOpen, darkMode }) => {
//   const menuItems = [
//     {
//       name: "Dashboard",
//       icon: <FiBarChart2 size={18} />,
//       path: "/manager/dashboard",
//     },
//     {
//       name: "Report",
//       icon: <FiMonitor size={18} />,
//       path: "/manager/report",
//     },
//     {
//       name: "Team",
//       icon: <FiUsers size={18} />,
//       path: "/manager/team",
//     },
//     {
//       name: "Time Tracking",
//       icon: <FiClock size={18} />,
//       path: "/manager/time-tracker",
//     },
//     {
//       name: "Projects",
//       icon: <FiBriefcase size={18} />,
//       path: "/manager/projects",
//     },
//     {
//         name: "Leave / Attendance",
//         icon: <FiFileText size={18} />, 
//          path: "/manager/leave",
//         }
//   ];

//   return (
//     <SidebarWrapper
//   open={open}
//   setOpen={setOpen} 
//   darkMode={darkMode}
//   menuItems={menuItems}
//   teamItems={[]}
//   title="Manager Panel"
// />

//   );
// };

// export default ManagerSidebar;
import {
  FiBarChart2,
  FiMonitor,
  FiUsers,
  FiClock,
  FiBriefcase,
  FiFileText,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import SidebarWrapper from "../../common/SidebarWrapper";
import useAuth from "../../../hooks/useAuth"; // adjust the path if your folders differ

const ManagerSidebar = ({ open, setOpen, mobileOpen, setMobileOpen }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", icon: <FiBarChart2 size={18} />, path: "/manager/dashboard" },
    { name: "Report", icon: <FiMonitor size={18} />, path: "/manager/report" },
    { name: "Team", icon: <FiUsers size={18} />, path: "/manager/team" },
    { name: "Time Tracking", icon: <FiClock size={18} />, path: "/manager/time-tracker" },
    { name: "Projects", icon: <FiBriefcase size={18} />, path: "/manager/projects" },
    { name: "Leave / Attendance", icon: <FiFileText size={18} />, path: "/manager/leave" },
  ];

  const handleLogout = () => {
    logout?.(); // must clear the token/session in your useAuth
    navigate("/login", { replace: true });
  };

  return (
    <SidebarWrapper
      open={open}
      setOpen={setOpen}
      mobileOpen={mobileOpen}
      setMobileOpen={setMobileOpen}
      menuItems={menuItems}
      teamItems={[]}
      title="Manager Panel"
      subtitle="Manager"
      // user={{ name: "Full Name", role: "Manager", photo: optionalImageUrl }}
      onLogout={handleLogout}
    />
  );
};

export default ManagerSidebar;
