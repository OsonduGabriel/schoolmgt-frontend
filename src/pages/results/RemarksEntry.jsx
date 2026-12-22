import { useCallback, useEffect, useMemo, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getMyAssignments, uniqueClasses } from "../../api/assignmentApi";
import { getRemarks, saveRemarks, TERMS, MAX_REMARK, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";

// Write the remarks that are printed on the report cards of a whole class, one save for everybody.
//   mode="admin":   any class; the teacher's remark and the principal's remark
//   mode="teacher": only the classes the teacher is assigned to; only the teacher's remark
export default function RemarksEntry({ mode }) {
  const isTeacher = mode === "teacher";

  const [classes, setClasses] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [classId, setClassId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());

  const [rows, setRows] = useState(null); // [{ student, teacher, principal, savedTeacher, savedPrincipal }]
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const list = isTeacher ? uniqueClasses(await getMyAssignments()) : await getClasses();
        if (!live) return;
        setClasses(list);
        if (isTeacher && list.length === 1) setClassId(list[0].id);
      } catch (e) {
        if (live) setOptionsError(getErrorMessage(e));
      }
    })();
    return () => { live = false; };
  }, [isTeacher]);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => classLabel(a).localeCompare(classLabel(b), undefined, { numeric: true })),
    [classes]
  );

  const ready = classId && isValidSession(session);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const sheet = await getRemarks({ classId, term, session });
      setRows(sheet.rows.map((r) => ({
        student: r.student,
        teacher: r.teacherRemark, principal: r.principalRemark,
        savedTeacher: r.teacherRemark, savedPrincipal: r.principalRemark,
      })));
    } catch (e) {
      setRows(null);
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [classId, term, session]);

  useEffect(() => {
    setNotice("");
    if (ready) load();
    else setRows(null);
  }, [ready, load]);

  const isDirty = (r) => r.teacher !== r.savedTeacher || (!isTeacher && r.principal !== r.savedPrincipal);
  const dirtyCount = rows ? rows.filter(isDirty).length : 0;

  function edit(studentId, field, value) {
    setNotice("");
    setRows((list) => list.map((r) => (r.student.id === studentId ? { ...r, [field]: value } : r)));
  }

  async function save() {
    setNotice("");
    setError("");
    const dirty = rows.filter(isDirty);
    if (dirty.length === 0) return setNotice("Nothing to save: you have not changed any remarks.");

    setSaving(true);
    try {
      await saveRemarks({
        classId, term, session,
        records: dirty.map((r) => {
          const record = { studentId: r.student.id, teacherRemark: r.teacher };
          if (!isTeacher) record.principalRemark = r.principal;
          return record;
        }),
      });
      setRows((list) => list.map((r) => ({ ...r, teacher: r.teacher.trim(), principal: r.principal.trim(), savedTeacher: r.teacher.trim(), savedPrincipal: r.principal.trim() })));
      setNotice(`Saved the remarks of ${dirty.length} student${dirty.length === 1 ? "" : "s"}.`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (optionsError) return <p className="form-error" role="alert">{optionsError}</p>;
  if (isTeacher && classes.length === 0 && !optionsError) {
    return <p className="state">You are not assigned to any class yet, so there are no remarks to write.</p>;
  }

  return (
    <div>
      <div className="filters no-print">
        <label>Class
          <select value={classId} onChange={(e) => { setClassId(e.target.value); setRows(null); }}>
            <option value="">Select class</option>
            {sortedClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? <p className="state">Loading...</p>
        : rows === null ? (!error && <p className="state">Choose a class, term and session to write remarks.</p>)
        : rows.length === 0 ? <p className="state">This class has no students.</p>
        : (
          <>
            <p className="hint">
              {isTeacher
                ? "These remarks are printed under \"Class teacher's remark\" on the report card."
                : "The class teacher's remark and your remark are printed on each student's report card."}
              {" "}Up to {MAX_REMARK} characters each. {dirtyCount > 0 && <strong>{dirtyCount} unsaved</strong>}
            </p>
            <div className="table-wrap">
              <table className="table remarks-table cards">
                <thead>
                  <tr><th>Student</th><th>Class teacher's remark</th>{!isTeacher && <th>Principal's remark</th>}</tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.student.id}>
                      <td>{r.student.lastName} {r.student.firstName}<div className="muted-line">{r.student.admissionNumber}</div></td>
                      <td>
                        <textarea rows={2} maxLength={MAX_REMARK} value={r.teacher}
                          aria-label={`Class teacher's remark for ${r.student.firstName} ${r.student.lastName}`}
                          onChange={(e) => edit(r.student.id, "teacher", e.target.value)} />
                      </td>
                      {!isTeacher && (
                        <td>
                          <textarea rows={2} maxLength={MAX_REMARK} value={r.principal}
                            aria-label={`Principal's remark for ${r.student.firstName} ${r.student.lastName}`}
                            onChange={(e) => edit(r.student.id, "principal", e.target.value)} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="toolbar">
              <button className="btn btn--primary" onClick={save} disabled={saving || dirtyCount === 0}>
                {saving ? "Saving..." : "Save remarks"}
              </button>
            </div>
          </>
        )}
    </div>
  );
}
