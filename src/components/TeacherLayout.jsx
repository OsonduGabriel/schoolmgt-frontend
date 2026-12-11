import RoleLayout from "./RoleLayout";

const links = [
  { to: "/teacher", label: "Dashboard", end: true },
  { to: "/teacher/attendance", label: "Attendance" },
  { to: "/teacher/results", label: "Results" },
];

export default function TeacherLayout() {
  return <RoleLayout title="Teacher Dashboard" links={links} base="/teacher" />;
}
