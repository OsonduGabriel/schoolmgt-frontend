import RoleLayout from "./RoleLayout";

const links = [
  { to: "/teacher", label: "Dashboard", end: true },
  { to: "/teacher/attendance", label: "Attendance" },
];

export default function TeacherLayout() {
  return <RoleLayout title="Teacher Dashboard" links={links} base="/teacher" />;
}
