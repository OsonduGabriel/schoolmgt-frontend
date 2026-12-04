import { COLORS, ui } from "../attendance/attendanceUi";

export default function StatCard({ label, value, color }) {
  return (
    <div style={{ ...ui.card, marginBottom: 0, padding: 16 }}>
      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.4, color: COLORS.muted }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: color || COLORS.navy, marginTop: 4 }}>
        {value}
      </div>
    </div>
  );
}
