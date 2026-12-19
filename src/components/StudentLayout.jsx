import RoleLayout from "./RoleLayout";

const links = [
  { to: "/student", label: "Dashboard", end: true },
  { to: "/student/attendance", label: "My attendance" },
  { to: "/student/results", label: "My results" },
  { to: "/student/transcript", label: "My transcript" },
];

// Replaces the step 4 top-bar layout so all roles share one look.
export default function StudentLayout() {
  return <RoleLayout title="Student Dashboard" links={links} base="/student" />;
}
