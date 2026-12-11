import { useState } from "react";
import { assignTeacher, removeAssignment, groupBySubject } from "../../../api/assignmentApi";
import { classLabel } from "../../../api/classApi";
import { teacherName } from "../../../api/teacherApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "../../../components/Modal";
import AssignmentRows, { emptyRow, filledRows, hasIncompleteRow } from "./AssignmentRows";

// See, add and remove the subjects and classes one teacher teaches.
// assignments: this teacher's current assignments. onChanged() reloads them in the parent.
export default function TeacherAssignments({ teacher, assignments, subjects, classes, onChanged, onClose }) {
  const [rows, setRows] = useState([emptyRow()]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const groups = groupBySubject(assignments);

  async function remove(assignmentId) {
    setBusy(true);
    setError("");
    try {
      await removeAssignment(assignmentId);
      await onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    if (hasIncompleteRow(rows)) return setError("Each subject needs at least one class (or remove the empty row).");
    const toSave = filledRows(rows);
    if (toSave.length === 0) return setError("Choose a subject and at least one class.");
    setBusy(true);
    setError("");
    // One subject at a time: stop at the first problem so the message says exactly which one failed
    const remaining = [];
    let failure = "";
    for (const row of toSave) {
      if (failure) { remaining.push(row); continue; }
      try {
        await assignTeacher({ teacherId: teacher.id, subjectId: row.subjectId, classIds: row.classIds });
      } catch (err) {
        failure = getErrorMessage(err);
        remaining.push(row);
      }
    }
    await onChanged();
    setRows(remaining.length ? remaining : [emptyRow()]);
    setError(failure);
    setBusy(false);
  }

  return (
    <Modal title={`Subjects and classes: ${teacherName(teacher)}`} onClose={onClose}>
      {groups.length === 0 ? (
        <p className="state">No subjects assigned yet.</p>
      ) : (
        <ul className="assign-list">
          {groups.map((g) => (
            <li key={g.subject?.id}>
              <strong>{g.subject?.name}</strong>
              <span className="chips">
                {g.classes.map((c) => (
                  <span className="chip" key={c.assignmentId}>
                    {classLabel(c.class)}
                    <button type="button" className="chip__x" disabled={busy} onClick={() => remove(c.assignmentId)}
                      aria-label={`Remove ${g.subject?.name} in ${classLabel(c.class)}`}>×</button>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="field-title">Add subjects and classes</p>
      <AssignmentRows subjects={subjects} classes={classes} rows={rows} onChange={setRows} />

      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="btn btn--outline" onClick={onClose}>Close</button>
        {subjects.length > 0 && classes.length > 0 && (
          <button className="btn btn--primary" onClick={add} disabled={busy}>{busy ? "Saving..." : "Add"}</button>
        )}
      </div>
    </Modal>
  );
}
