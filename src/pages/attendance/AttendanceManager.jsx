import { Fragment, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../../api/api";
import { getClasses, classLabel } from "../../api/classApi";
import { getMyAssignments, uniqueClasses } from "../../api/assignmentApi";
import {
  getStudentsByClass,
  getAttendance,
  markBulk,
  deleteAttendance,
} from "../../api/attendanceApi";
import StudentHistory from "./StudentHistory";
import { COLORS, STATUSES, todayLocal, ui } from "./attendanceUi";

// Shared attendance screen for admins and teachers.
// canDelete is true for admins only (the backend rejects teacher deletes with 403).
// assignedOnly (teachers): the class list is built from the teacher's own teaching assignments,
// and the backend refuses any other class with 403.
export default function AttendanceManager({ canDelete = false, assignedOnly = false }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(todayLocal());

  const [students, setStudents] = useState([]);
  const [saved, setSaved] = useState({}); // studentId -> existing record
  const [draft, setDraft] = useState({}); // studentId -> status chosen on screen

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyFor, setHistoryFor] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // 1. Load the class dropdown once (a teacher only gets the classes they teach)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let list;
        if (assignedOnly) {
          list = uniqueClasses(await getMyAssignments());
        } else {
          const result = await getClasses();
          list = Array.isArray(result) ? result : result?.data ?? [];
        }
        if (cancelled) return;
        setClasses(list);
        // Only one class to choose from: select it straight away
        if (assignedOnly && list.length === 1) setClassId(list[0].id);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoadingClasses(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [assignedOnly]);

  // 2. Load students and that day's records whenever class, date or reloadKey changes
  useEffect(() => {
    if (!classId || !date) {
      setStudents([]);
      setSaved({});
      setDraft({});
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [studentList, records] = await Promise.all([
          getStudentsByClass(classId),
          getAttendance({ classId, date }),
        ]);
        if (cancelled) return;

        const byStudent = {};
        const initial = {};
        records.forEach((r) => {
          byStudent[r.studentId] = r;
          initial[r.studentId] = r.status;
        });

        setStudents(studentList);
        setSaved(byStudent);
        setDraft(initial);
      } catch (err) {
        if (!cancelled) {
          setStudents([]);
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [classId, date, reloadKey]);

  // Students whose on-screen status differs from what is stored
  const changed = useMemo(
    () => students.filter((s) => draft[s.id] && draft[s.id] !== saved[s.id]?.status),
    [students, draft, saved]
  );

  const counts = useMemo(() => {
    const c = { Present: 0, Absent: 0, Late: 0, Unmarked: 0 };
    students.forEach((s) => {
      const status = draft[s.id];
      if (status) c[status] += 1;
      else c.Unmarked += 1;
    });
    return c;
  }, [students, draft]);

  function setStatus(studentId, status) {
    setNotice("");
    setDraft((prev) => ({ ...prev, [studentId]: status }));
  }

  function markAll(status) {
    setNotice("");
    const next = {};
    students.forEach((s) => {
      next[s.id] = status;
    });
    setDraft(next);
  }

  async function handleSave() {
    if (changed.length === 0) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await markBulk(
        date,
        changed.map((s) => ({ studentId: s.id, status: draft[s.id] }))
      );
      setNotice(
        `Saved. ${result.created} new, ${result.updated} updated, ${result.unchanged} unchanged.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleClear(student) {
    const record = saved[student.id];
    if (!record) return;
    if (!window.confirm(`Remove ${student.firstName}'s record for ${date}?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteAttendance(record.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const selectedClass = classes.find((c) => c.id === classId);

  return (
    <div>
      <h2 style={{ margin: "0 0 16px", color: COLORS.navy }}>Attendance</h2>

      {/* Filters */}
      <div style={{ ...ui.card, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: COLORS.muted }}>
          Class
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setHistoryFor(null);
            }}
            disabled={loadingClasses}
            style={{ ...ui.input, minWidth: 200 }}
          >
            <option value="">
              {loadingClasses
                ? "Loading classes..."
                : assignedOnly
                  ? "Select one of your classes"
                  : "Select a class"}
            </option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {classLabel(c)}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: COLORS.muted }}>
          Date
          <input
            type="date"
            value={date}
            max={todayLocal()}
            onChange={(e) => setDate(e.target.value)}
            style={ui.input}
          />
        </label>
      </div>

      {error && <div style={ui.alert("error")}>{error}</div>}
      {notice && <div style={ui.alert("success")}>{notice}</div>}

      {assignedOnly && !loadingClasses && classes.length === 0 && !error && (
        <div style={{ ...ui.card, color: COLORS.muted }}>
          You have not been assigned to any class yet, so there is no attendance to mark.
          Ask the school administrator to assign you a subject and class.
        </div>
      )}

      {!classId && !loadingClasses && classes.length > 0 && (
        <div style={{ ...ui.card, color: COLORS.muted }}>
          Pick a class and a date to mark or review attendance.
        </div>
      )}

      {classId && loading && <div style={ui.card}>Loading students...</div>}

      {classId && !loading && students.length === 0 && !error && (
        <div style={{ ...ui.card, color: COLORS.muted }}>
          {selectedClass ? `${classLabel(selectedClass)} has` : "This class has"} no students yet.
        </div>
      )}

      {classId && !loading && students.length > 0 && (
        <div style={ui.card}>
          {/* Summary and bulk actions */}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
            <div style={{ fontSize: 14, color: COLORS.muted }}>
              {students.length} students · Present {counts.Present} · Absent {counts.Absent} · Late {counts.Late} · Not marked {counts.Unmarked}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" style={ui.outlineBtn} onClick={() => markAll("Present")}>
                Mark all present
              </button>
              <button type="button" style={ui.primaryBtn(saving || changed.length === 0)} disabled={saving || changed.length === 0} onClick={handleSave}>
                {saving ? "Saving..." : changed.length ? `Save (${changed.length})` : "Save"}
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="att" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={ui.th}>Admission no.</th>
                  <th style={ui.th}>Name</th>
                  <th style={ui.th}>Status</th>
                  <th style={ui.th}></th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const current = draft[s.id];
                  const isDirty = current && current !== saved[s.id]?.status;
                  return (
                    <Fragment key={s.id}>
                      <tr style={isDirty ? { background: "#fffbeb" } : undefined}>
                        <td style={ui.td}>{s.admissionNumber}</td>
                        <td style={ui.td}>
                          {s.lastName} {s.firstName}
                        </td>
                        <td style={ui.td}>
                          <div style={{ display: "flex", gap: 6 }}>
                            {STATUSES.map((status) => {
                              const active = current === status;
                              return (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => setStatus(s.id, status)}
                                  aria-pressed={active}
                                  style={{
                                    padding: "6px 10px",
                                    borderRadius: 8,
                                    fontSize: 13,
                                    cursor: "pointer",
                                    border: `1px solid ${active ? COLORS[status] : COLORS.border}`,
                                    background: active ? COLORS[status] : "#fff",
                                    color: active ? "#fff" : COLORS.text,
                                    fontWeight: active ? 700 : 400,
                                  }}
                                >
                                  {status}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td style={{ ...ui.td, whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            style={ui.outlineBtn}
                            onClick={() => setHistoryFor(historyFor === s.id ? null : s.id)}
                          >
                            {historyFor === s.id ? "Hide history" : "History"}
                          </button>{" "}
                          {canDelete && saved[s.id] && (
                            <button type="button" style={ui.dangerBtn} onClick={() => handleClear(s)}>
                              Clear
                            </button>
                          )}
                        </td>
                      </tr>
                      {historyFor === s.id && (
                        <tr>
                          <td colSpan={4} style={{ ...ui.td, background: COLORS.grey }}>
                            <StudentHistory
                              studentId={s.id}
                              canDelete={canDelete}
                              onChanged={() => setReloadKey((k) => k + 1)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
