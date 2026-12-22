import { useCallback, useEffect, useMemo, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getSubjects } from "../../api/subjectApi";
import { getMyAssignments } from "../../api/assignmentApi";
import { getMarksSheet, saveMarks, deleteResult, TERMS, MAX_CA, MAX_EXAM, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";
import TermSession from "./TermSession";

// Enter the marks of ONE subject for a whole class, one save for everybody.
//   mode="admin":   any class and subject
//   mode="teacher": only the subjects and classes the teacher is assigned to
// Totals, grades and remarks shown here are the server's: they appear after a save.

const asText = (n) => (n === null || n === undefined ? "" : String(n));

// A mark is valid when it is a number between 0 and max
function markProblem(text, max, label) {
  const value = String(text).trim();
  if (value === "") return `Enter the ${label} mark.`;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > max) return `${label} must be between 0 and ${max}.`;
  return "";
}

export default function MarksEntry({ mode }) {
  const isTeacher = mode === "teacher";

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [pairs, setPairs] = useState([]); // teacher mode: [{ classId, subjectId }]
  const [optionsError, setOptionsError] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(true);

  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());

  const [rows, setRows] = useState(null); // [{ student, result, ca, exam }]
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [clearing, setClearing] = useState(null);

  // ---- which classes and subjects can be chosen
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (isTeacher) {
          const mine = await getMyAssignments();
          if (!live) return;
          const classMap = new Map();
          const subjectMap = new Map();
          mine.forEach((a) => { classMap.set(a.classId, a.class); subjectMap.set(a.subjectId, a.subject); });
          setClasses([...classMap.values()]);
          setSubjects([...subjectMap.values()]);
          setPairs(mine.map((a) => ({ classId: a.classId, subjectId: a.subjectId })));
        } else {
          const [c, s] = await Promise.all([getClasses(), getSubjects()]);
          if (!live) return;
          setClasses(c);
          setSubjects(s);
        }
      } catch (e) {
        if (live) setOptionsError(getErrorMessage(e));
      } finally {
        if (live) setOptionsLoading(false);
      }
    })();
    return () => { live = false; };
  }, [isTeacher]);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => classLabel(a).localeCompare(classLabel(b), undefined, { numeric: true })),
    [classes]
  );
  const subjectChoices = useMemo(() => {
    const list = isTeacher ? subjects.filter((s) => pairs.some((p) => p.classId === classId && p.subjectId === s.id)) : subjects;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [isTeacher, subjects, pairs, classId]);

  function chooseClass(id) {
    setClassId(id);
    setSubjectId("");
    setRows(null);
  }
  // A teacher with a single subject in the class does not need to pick it
  useEffect(() => {
    if (isTeacher && classId && !subjectId && subjectChoices.length === 1) setSubjectId(subjectChoices[0].id);
  }, [isTeacher, classId, subjectId, subjectChoices]);

  // ---- load the sheet
  const ready = classId && subjectId && isValidSession(session);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setRowErrors({});
    try {
      const sheet = await getMarksSheet({ classId, subjectId, term, session });
      setRows(sheet.rows.map((r) => ({ ...r, ca: asText(r.result?.caScore), exam: asText(r.result?.examScore) })));
    } catch (e) {
      setRows(null);
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [classId, subjectId, term, session]);

  useEffect(() => {
    setNotice("");
    if (ready) load();
    else setRows(null);
  }, [ready, load]);

  // ---- editing
  const isDirty = (r) => r.ca !== asText(r.result?.caScore) || r.exam !== asText(r.result?.examScore);
  const dirtyCount = rows ? rows.filter(isDirty).length : 0;
  const markedCount = rows ? rows.filter((r) => r.result).length : 0;

  function edit(studentId, field, value) {
    setNotice("");
    setRows((list) => list.map((r) => (r.student.id === studentId ? { ...r, [field]: value } : r)));
    setRowErrors((e) => ({ ...e, [studentId]: undefined }));
  }

  async function save() {
    setNotice("");
    const dirty = rows.filter(isDirty);
    if (dirty.length === 0) return setNotice("Nothing to save: you have not changed any marks.");

    const problems = {};
    dirty.forEach((r) => {
      const p = markProblem(r.ca, MAX_CA, "CA") || markProblem(r.exam, MAX_EXAM, "Exam");
      if (p) problems[r.student.id] = p;
    });
    setRowErrors(problems);
    if (Object.keys(problems).length > 0) return setError("Fix the marked rows, then save again.");

    setSaving(true);
    setError("");
    try {
      const out = await saveMarks({
        classId, subjectId, term, session,
        records: dirty.map((r) => ({ studentId: r.student.id, caScore: Number(r.ca), examScore: Number(r.exam) })),
      });
      await load();
      const parts = [];
      if (out.created) parts.push(`${out.created} added`);
      if (out.updated) parts.push(`${out.updated} updated`);
      setNotice(`Marks saved${parts.length ? ` (${parts.join(", ")})` : ""}.`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function confirmClear() {
    await deleteResult(clearing.result.id);
    setClearing(null);
    await load();
    setNotice("Mark cleared.");
  }

  return (
    <div>
      <div className="filters">
        <label>Class
          <select value={classId} onChange={(e) => chooseClass(e.target.value)}>
            <option value="">Select class</option>
            {sortedClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <label>Subject
          <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setRows(null); }} disabled={!classId}>
            <option value="">Select subject</option>
            {subjectChoices.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
      </div>

      {optionsLoading ? (
        <p className="state">Loading...</p>
      ) : optionsError ? (
        <p className="form-error" role="alert">{optionsError}</p>
      ) : classes.length === 0 ? (
        <p className="state">
          {isTeacher
            ? "You have no subjects assigned yet. Ask your school administrator to assign your subjects and classes."
            : "No classes yet. Create classes, subjects and students first."}
        </p>
      ) : !ready ? (
        <p className="state">Choose a class, a subject, the term and the session to enter marks.</p>
      ) : loading && !rows ? (
        <p className="state">Loading students...</p>
      ) : rows && rows.length === 0 ? (
        <p className="state">There are no students in this class yet.</p>
      ) : rows ? (
        <>
          <p className="muted-line">
            {rows.length} students, {markedCount} with marks{dirtyCount > 0 ? `, ${dirtyCount} unsaved` : ""}. CA is out of {MAX_CA}, exam out of {MAX_EXAM}.
            Unsaved changes are lost if you change the class, subject, term or session.
          </p>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="table-wrap">
            <table className="table marks">
              <thead>
                <tr>
                  <th>#</th><th>Name</th><th>Admission No.</th>
                  <th>CA /{MAX_CA}</th><th>Exam /{MAX_EXAM}</th><th>Total</th><th>Grade</th><th>Remark</th><th>Status</th>
                  {!isTeacher && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const name = `${r.student.firstName} ${r.student.lastName}`;
                  const problem = rowErrors[r.student.id];
                  const dirty = isDirty(r);
                  return (
                    <tr key={r.student.id}>
                      <td>{i + 1}</td>
                      <td>{name}</td>
                      <td>{r.student.admissionNumber}</td>
                      <td>
                        <input className={"mark-input" + (problem ? " invalid" : "")} inputMode="decimal" value={r.ca}
                          onChange={(e) => edit(r.student.id, "ca", e.target.value)} aria-label={`CA score for ${name}`} />
                      </td>
                      <td>
                        <input className={"mark-input" + (problem ? " invalid" : "")} inputMode="decimal" value={r.exam}
                          onChange={(e) => edit(r.student.id, "exam", e.target.value)} aria-label={`Exam score for ${name}`} />
                      </td>
                      <td>{r.result ? r.result.totalScore : "-"}</td>
                      <td>{r.result ? r.result.grade : "-"}</td>
                      <td>{r.result ? r.result.remark : "-"}</td>
                      <td>
                        {problem ? <span className="cell-error">{problem}</span>
                          : dirty ? <span className="muted-line">Unsaved</span>
                          : r.result ? "Saved" : "-"}
                      </td>
                      {!isTeacher && (
                        <td className="row-actions">
                          {r.result && <button className="danger" onClick={() => setClearing({ ...r, name })}>Clear</button>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="form-error" role="alert">{error}</p>
          <div className="actions">
            <button className="btn btn--primary" onClick={save} disabled={saving || dirtyCount === 0}>
              {saving ? "Saving..." : dirtyCount > 0 ? `Save marks (${dirtyCount})` : "Save marks"}
            </button>
          </div>
        </>
      ) : (
        <p className="form-error" role="alert">{error}</p>
      )}

      {clearing && (
        <ConfirmModal title="Clear mark" confirmLabel="Clear" danger onConfirm={confirmClear} onClose={() => setClearing(null)}>
          <p>Remove the saved mark of <strong>{clearing.name}</strong>? The student will have no mark for this subject, term and session.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
