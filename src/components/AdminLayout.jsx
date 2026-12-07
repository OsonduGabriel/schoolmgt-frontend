import RoleLayout from "./RoleLayout";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/students", label: "Students" },
  { to: "/admin/attendance", label: "Attendance" },
  { to: "/admin/users", label: "Users" },
];

export default function AdminLayout() {
  return <RoleLayout title="Admin Dashboard" links={links} base="/admin" />;
}
