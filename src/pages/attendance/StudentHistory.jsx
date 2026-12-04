import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../api/api";
import {
  getStudentAttendance,
  updateAttendance,
  deleteAttendance,
} from "../../api/attendanceApi";
import { COLORS, STATUSES, ui } from "./attendanceUi";

// Full attendance history of one student, with status correction
// (admin and teacher) and delete (admin only).
export default function StudentHistory({ studentId, canDelete, onChanged }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRecords(await getStudentAttendance(studentId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusChange(record, status) {
    if (status === record.status) return;
    setBusyId(record.id);
    setError("");
    try {
      await updateAttendance(record.id, { status });
      await load();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(record) {
    if (!window.confirm(`Delete the record for ${record.date}?`)) return;
    setBusyId(record.id);
    setError("");
    try {
      await deleteAttendance(record.id);
      await load();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p style={{ margin: 0 }}>Loading history...</p>;

  const counts = STATUSES.map(
    (s) => `${s}: ${records.filter((r) => r.status === s).length}`
  ).join("  ·  ");

  return (
    <div>
      {error && <div style={ui.alert("error")}>{error}</div>}

      {records.length === 0 ? (
        <p style={{ margin: 0, color: COLORS.muted }}>
          No attendance has been recorded for this student yet.
        </p>
      ) : (
        <>
          <p style={{ margin: "0 0 8px", color: COLORS.muted, fontSize: 13 }}>
            {records.length} record{records.length === 1 ? "" : "s"} · {counts}
          </p>
          <div style={{ maxHeight: 260, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={ui.th}>Date</th>
                  <th style={ui.th}>Status</th>
                  {canDelete && <th style={ui.th}></th>}
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td style={ui.td}>{r.date}</td>
                    <td style={ui.td}>
                      <select
                        value={r.status}
                        disabled={busyId === r.id}
                        onChange={(e) => handleStatusChange(r, e.target.value)}
                        style={{ ...ui.input, color: COLORS[r.status] }}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    {canDelete && (
                      <td style={ui.td}>
                        <button
                          type="button"
                          style={ui.dangerBtn}
                          disabled={busyId === r.id}
                          onClick={() => handleDelete(r)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
