

// // import {
// //   FiUsers,
// //   FiBarChart2,
// //   FiBriefcase,
// //   FiUser,
// //   FiLayers,
// //   FiMonitor,
// //   FiSettings,
// // } from "react-icons/fi";
// // import SidebarWrapper from "../../common/SidebarWrapper";

// // const AdminSidebar = ({ open, setOpen, darkMode }) => {
// //   const menuItems = [
// //     { name: "Dashboard", icon: <FiBarChart2 size={18} />, path: "/admin/dashboard" },
// //     { name: "Report", icon: <FiMonitor size={18} />, path: "/admin/report" },
// //     { name: "Employees", icon: <FiUsers size={18} />, path: "/admin/employees" },
// //     { name: "Customers", icon: <FiUser size={18} />, path: "/admin/customers" },
// //     { name: "Projects", icon: <FiBriefcase size={18} />, path: "/admin/projects" },
// //     { name: "Leave", icon: <FiLayers size={18} />, path: "/admin/leave" },

// //   ];

// //   const teamItems = [
// //     { name: "Sales", icon: <FiUser size={16} />, path: "sales" },
// //     { name: "Project", icon: <FiBriefcase size={16} />, path: "project" },
// //     { name: "Design", icon: <FiSettings size={16} />, path: "design" },
// //     { name: "IT", icon: <FiMonitor size={16} />, path: "IT" },
// //     { name: "Other", icon: <FiLayers size={16} />, path: "other" },
// //   ];

// //   return (
// //    <SidebarWrapper
// //   open={open}
// //   setOpen={setOpen} 
// //   darkMode={darkMode}
// //   menuItems={menuItems}
// //   teamItems={teamItems}
// //   baseTeamPath="/admin/teams"
// //   title="Admin Panel"
// // />

// //   );
// // };

// // export default AdminSidebar;

// import {
//   FiUsers,
//   FiBarChart2,
//   FiBriefcase,
//   FiUser,
//   FiLayers,
//   FiMonitor,
//   FiSettings,
// } from "react-icons/fi";
// import { useNavigate } from "react-router-dom";
// import SidebarWrapper from "../../common/SidebarWrapper";

// const AdminSidebar = ({ open, setOpen, mobileOpen, setMobileOpen }) => {
//   const navigate = useNavigate();

//   const menuItems = [
//     { name: "Dashboard", icon: <FiBarChart2 size={18} />, path: "/admin/dashboard" },
//     { name: "Report", icon: <FiMonitor size={18} />, path: "/admin/report" },
//     { name: "Employees", icon: <FiUsers size={18} />, path: "/admin/employees" },
//     { name: "Customers", icon: <FiUser size={18} />, path: "/admin/customers" },
//     { name: "Projects", icon: <FiBriefcase size={18} />, path: "/admin/projects" },
//     // example of the optional badge — swap `3` for a real pending-leave count
//     { name: "Leave", icon: <FiLayers size={18} />, path: "/admin/leave", badge: 3 },
//   ];

//   const teamItems = [
//     { name: "Sales", icon: <FiUser size={16} />, path: "sales" },
//     { name: "Project", icon: <FiBriefcase size={16} />, path: "project" },
//     { name: "Design", icon: <FiSettings size={16} />, path: "design" },
//     { name: "IT", icon: <FiMonitor size={16} />, path: "IT" },
//     { name: "Other", icon: <FiLayers size={16} />, path: "other" },
//   ];

//   // wire this to your real auth/session
//   const currentUser = {
//     name: "Anita Rao",
//     role: "Admin",
//     initials: "AR",
//   };

//   const handleLogout = () => {
//     // clear session/token here
//     navigate("/login");
//   };

//   return (
//     <SidebarWrapper
//       open={open}
//       setOpen={setOpen}
//       mobileOpen={mobileOpen}
//       setMobileOpen={setMobileOpen}
//       menuItems={menuItems}
//       teamItems={teamItems}
//       baseTeamPath="/admin/teams"
//       title="Admin Panel"
//       user={currentUser}
//       onLogout={handleLogout}
//     />
//   );
// };

// export default AdminSidebar;


import {
  FiUsers,
  FiBarChart2,
  FiBriefcase,
  FiUser,
  FiLayers,
  FiMonitor,
  FiSettings,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import SidebarWrapper from "../../common/SidebarWrapper";
import useAuth from "../../../hooks/useAuth"; // adjust the path if your folders differ

const AdminSidebar = ({ open, setOpen, mobileOpen, setMobileOpen }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", icon: <FiBarChart2 size={18} />, path: "/admin/dashboard" },
    { name: "Report", icon: <FiMonitor size={18} />, path: "/admin/report" },
    { name: "Employees", icon: <FiUsers size={18} />, path: "/admin/employees" },
    { name: "Customers", icon: <FiUser size={18} />, path: "/admin/customers" },
    { name: "Projects", icon: <FiBriefcase size={18} />, path: "/admin/projects" },
    // Add `badge: pendingLeaveCount` to show a count here, e.g.
    // { name: "Leave", ..., badge: pendingLeaveCount }
    { name: "Leave", icon: <FiLayers size={18} />, path: "/admin/leave" },
  ];

  const teamItems = [
    { name: "Sales", icon: <FiUser size={16} />, path: "sales" },
    { name: "Project", icon: <FiBriefcase size={16} />, path: "project" },
    { name: "Design", icon: <FiSettings size={16} />, path: "design" },
    { name: "IT", icon: <FiMonitor size={16} />, path: "IT" },
    { name: "Other", icon: <FiLayers size={16} />, path: "other" },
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
      teamItems={teamItems}
      baseTeamPath="/admin/teams"
      title="Admin Panel"
      subtitle="Admin"
      // user={{ name: "Full Name", role: "Admin", photo: optionalImageUrl }}
      onLogout={handleLogout}
    />
  );
};

export default AdminSidebar;
