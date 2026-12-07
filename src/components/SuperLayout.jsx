import RoleLayout from "./RoleLayout";

const links = [{ to: "/super", label: "Schools", end: true }];

export default function SuperLayout() {
  return <RoleLayout title="Platform administration" links={links} base="/super" />;
}
