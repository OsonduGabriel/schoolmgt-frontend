import RoleLayout from "./RoleLayout";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/classes", label: "Classes" },
  { to: "/admin/subjects", label: "Subjects" },
  { to: "/admin/teachers", label: "Teachers" },
  { to: "/admin/students", label: "Students" },
  { to: "/admin/promotion", label: "Promotion" },
  { to: "/admin/school", label: "School profile" },
  { to: "/admin/attendance", label: "Attendance" },
  { to: "/admin/results", label: "Results" },
  { to: "/admin/grading", label: "Grading" },
  { to: "/admin/users", label: "Users" },
];

export default function AdminLayout() {
  return <RoleLayout title="Admin Dashboard" links={links} base="/admin" />;
}
