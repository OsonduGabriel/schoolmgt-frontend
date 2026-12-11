import { Link } from "react-router-dom";
import { classLabel } from "../../../api/classApi";

// Editable list of "subject + the classes it is taught in" rows.
// rows: [{ subjectId, classIds: [] }]   onChange(nextRows)
// Used when adding a teacher and when adding assignments to an existing one.
export const emptyRow = () => ({ subjectId: "", classIds: [] });

// Keep only rows that are filled in; used before sending to the API.
export const filledRows = (rows) => rows.filter((r) => r.subjectId && r.classIds.length > 0);

// Rows that are half filled in (a subject without a class or the other way round)
export const hasIncompleteRow = (rows) => rows.some((r) => Boolean(r.subjectId) !== (r.classIds.length > 0));

export default function AssignmentRows({ subjects, classes, rows, onChange }) {
  if (subjects.length === 0 || classes.length === 0) {
    return (
      <p className="hint">
        To give this teacher subjects and classes, first create{" "}
        {subjects.length === 0 && <Link to="/admin/subjects">a subject</Link>}
        {subjects.length === 0 && classes.length === 0 && " and "}
        {classes.length === 0 && <Link to="/admin/classes">a class</Link>}.
        You can also do it later from the Assignments button.
      </p>
    );
  }

  const patch = (i, change) => onChange(rows.map((r, idx) => (idx === i ? { ...r, ...change } : r)));
  const toggle = (i, classId) => {
    const current = rows[i].classIds;
    patch(i, { classIds: current.includes(classId) ? current.filter((c) => c !== classId) : [...current, classId] });
  };

  return (
    <div className="assign-rows">
      {rows.map((row, i) => (
        <div className="assign-row" key={i}>
          <div className="assign-row__head">
            <select value={row.subjectId} onChange={(e) => patch(i, { subjectId: e.target.value })} aria-label="Subject">
              <option value="">Select subject</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
            {rows.length > 1 && (
              <button type="button" className="btn btn--outline btn--sm" onClick={() => onChange(rows.filter((_, idx) => idx !== i))}>
                Remove
              </button>
            )}
          </div>
          <div className="class-picks">
            {classes.map((c) => (
              <label key={c.id} className="check class-pick">
                <input type="checkbox" checked={row.classIds.includes(c.id)} onChange={() => toggle(i, c.id)} />
                {classLabel(c)}
              </label>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="btn btn--outline btn--sm" onClick={() => onChange([...rows, emptyRow()])}>
        Add another subject
      </button>
    </div>
  );
}
