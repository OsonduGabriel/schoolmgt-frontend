// Shared constants and small style helpers for the attendance pages.
// Palette was judged by eye from the design PDF; confirm with Sanni.

export const STATUSES = ["Present", "Absent", "Late"];

export const COLORS = {
  navy: "#12233f",
  amber: "#f5a623",
  grey: "#f3f4f6",
  border: "#e2e5ea",
  text: "#1f2937",
  muted: "#6b7280",
  error: "#b42318",
  success: "#067647",
  Present: "#067647",
  Absent: "#b42318",
  Late: "#b54708",
};

// Today as YYYY-MM-DD in the browser's local time zone
// (toISOString() would use UTC and can give yesterday's or tomorrow's date)
export function todayLocal() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

export const ui = {
  card: {
    background: "#fff",
    border: `1px solid ${COLORS.border}`,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  input: {
    padding: "8px 10px",
    border: `1px solid ${COLORS.border}`,
    borderRadius: 8,
    fontSize: 14,
    background: "#fff",
    color: COLORS.text,
  },
  primaryBtn: (disabled) => ({
    padding: "9px 16px",
    border: "none",
    borderRadius: 8,
    background: COLORS.amber,
    color: COLORS.navy,
    fontWeight: 700,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.55 : 1,
  }),
  outlineBtn: {
    padding: "7px 12px",
    border: `1px solid ${COLORS.navy}`,
    borderRadius: 8,
    background: "#fff",
    color: COLORS.navy,
    cursor: "pointer",
    fontSize: 13,
  },
  dangerBtn: {
    padding: "7px 12px",
    border: `1px solid ${COLORS.error}`,
    borderRadius: 8,
    background: "#fff",
    color: COLORS.error,
    cursor: "pointer",
    fontSize: 13,
  },
  th: {
    textAlign: "left",
    padding: "10px 12px",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: COLORS.muted,
    borderBottom: `1px solid ${COLORS.border}`,
  },
  td: {
    padding: "10px 12px",
    borderBottom: `1px solid ${COLORS.border}`,
    fontSize: 14,
    color: COLORS.text,
    verticalAlign: "middle",
  },
  alert: (kind) => ({
    padding: "10px 12px",
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 14,
    background: kind === "error" ? "#fef3f2" : "#ecfdf3",
    color: kind === "error" ? COLORS.error : COLORS.success,
    border: `1px solid ${kind === "error" ? "#fecdca" : "#abefc6"}`,
  }),
};
