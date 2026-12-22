import { useCallback, useEffect, useRef, useState } from "react";
import { classLabel } from "../../api/classApi";
import { getSchemeSheet, saveSchemeMarks } from "../../api/gradingApi";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";
import useMarksOptions from "./useMarksOptions";

// Enter the marks of ONE subject for a whole class, one column per assessment of the school's grading
// scheme (SEQ1, SEQ2 ... or CA, Exam). One save for everybody. Averages, totals, remarks and ranks are the
// server's and appear after a save.
//   mode="admin":   any class and subject
//   mode="teacher": only the subjects and classes the teacher is assigned to

const asText = (n) => (n === null || n === undefined ? "" : String(n));

export default function SchemeMarksEntry({ mode }) {
  const isTeacher = mode === "teacher";
  const { classes, subjectsFor, loading: optionsLoading, error: optionsError } = useMarksOptions(isTeacher);

  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());

  const [sheet, setSheet] = useState(null);
  const [inputs, setInputs] = useState({}); // { studentId: { KEY: "14" } }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const cells = useRef({});

  const subjectChoices = subjectsFor(classId);

  function chooseClass(id) {
    setClassId(id);
    setSubjectId("");
    setSheet(null);
  }
  // A teacher with one subject in the class does not need to pick it
  const onlySubjectId = subjectChoices.length === 1 ? subjectChoices[0].id : "";
  useEffect(() => {
    if (isTeacher && classId && !subjectId && onlySubjectId) setSubjectId(onlySubjectId);
  }, [isTeacher, classId, subjectId, onlySubjectId]);

  const ready = classId && subjectId && isValidSession(session);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setRowErrors({});
    try {
      const data = await getSchemeSheet({ classId, subjectId, term, session });
      setSheet(data);
      const next = {};
      for (const r of data.rows) {
        next[r.student.id] = Object.fromEntries(data.assessments.map((a) => [a.key, asText(r.scores[a.key])]));
      }
      setInputs(next);
    } catch (e) {
      setSheet(null);
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [classId, subjectId, term, session]);

  useEffect(() => {
    setNotice("");
    if (ready) load();
    else setSheet(null);
  }, [ready, load]);

  // ---- editing
  const changedKeys = (r) => (sheet ? sheet.assessments.filter((a) => (inputs[r.student.id]?.[a.key] ?? "") !== asText(r.scores[a.key])).map((a) => a.key) : []);
  const dirtyRows = sheet ? sheet.rows.filter((r) => changedKeys(r).length > 0) : [];
  const markedCount = sheet ? sheet.rows.filter((r) => r.hasMarks).length : 0;

  function edit(studentId, key, value) {
    setNotice("");
    setInputs((all) => ({ ...all, [studentId]: { ...all[studentId], [key]: value } }));
    setRowErrors((e) => ({ ...e, [studentId]: undefined }));
  }

  // Enter moves down the same column, like a register sheet
  function onKey(e, row, col) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const next = cells.current[`${row + 1}:${col}`];
    if (next) { next.focus(); next.select(); }
  }

  async function save() {
    setNotice("");
    if (dirtyRows.length === 0) return setNotice("Nothing to save: you have not changed any marks.");

    const problems = {};
    const records = dirtyRows.map((r) => {
      const scores = {};
      for (const key of changedKeys(r)) {
        const a = sheet.assessments.find((x) => x.key === key);
        const value = String(inputs[r.student.id][key]).trim();
        if (value === "") { scores[key] = null; continue; }
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0 || n > a.maxScore) {
          problems[r.student.id] = `${a.label} must be between 0 and ${a.maxScore}.`;
          break;
        }
        scores[key] = n;
      }
      return { studentId: r.student.id, scores };
    });
    setRowErrors(problems);
    if (Object.keys(problems).length > 0) return setError("Fix the marked rows, then save again.");

    setSaving(true);
    setError("");
    try {
      const out = await saveSchemeMarks({ classId, subjectId, term, session, records });
      await load();
      const parts = [];
      if (out.created) parts.push(`${out.created} added`);
      if (out.updated) parts.push(`${out.updated} updated`);
      if (out.cleared) parts.push(`${out.cleared} removed`);
      setNotice(`Marks saved${parts.length ? ` (${parts.join(", ")})` : ""}.`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const sumMethod = sheet?.combineMethod === "sum";

  return (
    <div>
      <div className="filters">
        <label>Class
          <select value={classId} onChange={(e) => chooseClass(e.target.value)}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <label>Subject
          <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setSheet(null); }} disabled={!classId}>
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
      ) : loading && !sheet ? (
        <p className="state">Loading students...</p>
      ) : sheet && sheet.rows.length === 0 ? (
        <p className="state">There are no students in this class yet.</p>
      ) : sheet ? (
        <>
          <p className="muted-line">
            {sheet.rows.length} students, {markedCount} with marks{dirtyRows.length > 0 ? `, ${dirtyRows.length} unsaved` : ""}.{" "}
            Coefficient {sheet.subject.coefficient}{sheet.subject.groupName ? `, group ${sheet.subject.groupName}` : ""}.{" "}
            {sheet.assessments.map((a) => `${a.label} is out of ${a.maxScore}`).join(", ")}.
            Press Enter to go to the next student. Empty a box and save to remove that mark.
            Unsaved changes are lost if you change the class, subject, term or session.
          </p>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="table-wrap">
            <table className="table marks">
              <thead>
                <tr>
                  <th>#</th><th>Name</th><th>Admission No.</th>
                  {sheet.assessments.map((a) => <th key={a.key}>{a.label} /{a.maxScore}</th>)}
                  <th>{sumMethod ? "Score" : "Average"} /{sheet.subjectMax}</th>
                  <th>Total /{Math.round(sheet.subjectMax * sheet.subject.coefficient * 100) / 100}</th>
                  <th>Remark</th><th>Rank</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((r, i) => {
                  const name = `${r.student.firstName} ${r.student.lastName}`;
                  const problem = rowErrors[r.student.id];
                  const dirty = changedKeys(r).length > 0;
                  return (
                    <tr key={r.student.id}>
                      <td>{i + 1}</td>
                      <td>{name}</td>
                      <td>{r.student.admissionNumber}</td>
                      {sheet.assessments.map((a, j) => (
                        <td key={a.key}>
                          <input className={"mark-input" + (problem ? " invalid" : "")} inputMode="decimal"
                            ref={(el) => { cells.current[`${i}:${j}`] = el; }}
                            value={inputs[r.student.id]?.[a.key] ?? ""}
                            onChange={(e) => edit(r.student.id, a.key, e.target.value)}
                            onKeyDown={(e) => onKey(e, i, j)}
                            aria-label={`${a.label} score for ${name}`} />
                        </td>
                      ))}
                      <td>{r.hasMarks ? r.average : "-"}</td>
                      <td>{r.hasMarks ? r.total : "-"}</td>
                      <td>{r.hasMarks ? r.remark : "-"}</td>
                      <td>{r.rank ?? "-"}</td>
                      <td>
                        {problem ? <span className="cell-error">{problem}</span>
                          : dirty ? <span className="muted-line">Unsaved</span>
                          : r.hasMarks ? "Saved" : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="form-error" role="alert">{error}</p>
          <div className="actions">
            <button className="btn btn--primary" onClick={save} disabled={saving || dirtyRows.length === 0}>
              {saving ? "Saving..." : dirtyRows.length > 0 ? `Save marks (${dirtyRows.length})` : "Save marks"}
            </button>
          </div>
        </>
      ) : (
        <p className="form-error" role="alert">{error}</p>
      )}
    </div>
  );
}
