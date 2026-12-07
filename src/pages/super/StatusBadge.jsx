export default function StatusBadge({ status }) {
  return <span className={"badge badge--" + status}>{status === "suspended" ? "Suspended" : "Active"}</span>;
}
