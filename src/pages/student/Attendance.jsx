import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../../api/api";
import { getMyAttendance } from "../../api/meApi";
import { COLORS, STATUSES, ui } from "../attendance/attendanceUi";
import { summarize } from "./attendanceSummary";
import StatCard from "./StatCard";

const PAGE_SIZE = 15;

export default function StudentAttendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getMyAttendance();
        if (!cancelled) setRecords(data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => summarize(records), [records]);
  const filtered = useMemo(
    () => (filter === "All" ? records : records.filter((r) => r.status === filter)),
    [records, filter]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading) return <div style={ui.card}>Loading your attendance...</div>;
  if (error) return <div style={ui.alert("error")}>{error}</div>;

  return (
    <div>
      <h2 style={{ margin: "0 0 16px", color: COLORS.navy }}>My attendance</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 16 }}>
        <StatCard label="Attendance rate" value={stats.rate === null ? "-" : `${stats.rate}%`} />
        <StatCard label="Present" value={stats.Present} color={COLORS.Present} />
        <StatCard label="Absent" value={stats.Absent} color={COLORS.Absent} />
        <StatCard label="Late" value={stats.Late} color={COLORS.Late} />
      </div>

      <div style={ui.card}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: COLORS.muted, marginBottom: 12 }}>
          Show
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
            style={ui.input}
          >
            <option value="All">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        {records.length === 0 ? (
          <p style={{ margin: 0, color: COLORS.muted }}>No attendance has been recorded for you yet.</p>
        ) : filtered.length === 0 ? (
          <p style={{ margin: 0, color: COLORS.muted }}>No {filter.toLowerCase()} records.</p>
        ) : (
          <>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={ui.th}>Date</th>
                  <th style={ui.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td style={ui.td}>{r.date}</td>
                    <td style={{ ...ui.td, color: COLORS[r.status], fontWeight: 600 }}>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <button type="button" style={ui.outlineBtn} disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span style={{ fontSize: 13, color: COLORS.muted }}>
                Page {page} of {pageCount}
              </span>
              <button type="button" style={ui.outlineBtn} disabled={page === pageCount} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
