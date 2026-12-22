
// import {
//   FiBarChart2,
//   FiMonitor,
//   FiClock,
//   FiBriefcase,
//   FiFileText,
// } from "react-icons/fi";
// import SidebarWrapper from "../../common/SidebarWrapper";

// const EmployeeSidebar = ({ open,setOpen, darkMode }) => {
//   const menuItems = [
//     {
//       name: "Dashboard",
//       icon: <FiBarChart2 size={18} />,
//       path: "/user/dashboard",
//     },
//     {
//       name: "Report",
//       icon: <FiMonitor size={18} />,
//       path: "/user/report",
//     },
//     {
//       name: "Time Tracking",
//       icon: <FiClock size={18} />,
//       path: "/user/time-tracker",
//     },
//     {
//       name: "Projects",
//       icon: <FiBriefcase size={18} />,
//       path: "/user/projects",
//     },
//     {
//     name: "Leave / Attendance",
//     icon: <FiFileText size={18} />, 
//     path: "/user/Leave",
//     }
//   ];

//   return (
//    <SidebarWrapper
//   open={open}
//   setOpen={setOpen} 
//   darkMode={darkMode}
//   menuItems={menuItems}
//   teamItems={[]}
//   title="Employee Panel"
// />

//   );
// };

// export default EmployeeSidebar;
import {
  FiBarChart2,
  FiMonitor,
  FiClock,
  FiBriefcase,
  FiFileText,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import SidebarWrapper from "../../common/SidebarWrapper";
import useAuth from "../../../hooks/useAuth"; // adjust the path if your folders differ

const EmployeeSidebar = ({ open, setOpen, mobileOpen, setMobileOpen }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", icon: <FiBarChart2 size={18} />, path: "/user/dashboard" },
    { name: "Report", icon: <FiMonitor size={18} />, path: "/user/report" },
    { name: "Time Tracking", icon: <FiClock size={18} />, path: "/user/time-tracker" },
    { name: "Projects", icon: <FiBriefcase size={18} />, path: "/user/projects" },
    { name: "Leave / Attendance", icon: <FiFileText size={18} />, path: "/user/Leave" },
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
      title="Employee Panel"
      subtitle="Employee"
      // user={{ name: "Full Name", role: "Employee", photo: optionalImageUrl }}
      onLogout={handleLogout}
    />
  );
};

export default EmployeeSidebar;
