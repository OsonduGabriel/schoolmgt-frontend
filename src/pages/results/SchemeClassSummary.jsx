import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getClasses, classLabel } from "../../api/classApi";
import { getSchemeClassSummary } from "../../api/gradingApi";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";

// Everybody's term result for one class (admin): each subject's total with its remark, the grand total,
// average, position and appreciation. Every figure is calculated by the server.
export default function SchemeClassSummary() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  useEffect(() => {
    setData(null);
    if (!classId || !isValidSession(session)) return;
    let live = true;
    setLoading(true);
    setError("");
    getSchemeClassSummary({ classId, term, session })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(getErrorMessage(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [classId, term, session]);

  const rows = data
    ? [...data.rows].sort((a, b) => (a.position ?? 9999) - (b.position ?? 9999) || a.student.lastName.localeCompare(b.student.lastName))
    : [];
  const hasMarks = rows.some((r) => r.hasResults);

  return (
    <div>
      <div className="filters no-print">
        <label>Class
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
        {data && <button className="btn btn--outline btn--sm filters__btn" onClick={() => window.print()}>Print</button>}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {!classId ? (
        <p className="state">Choose a class to see its results.</p>
      ) : loading ? (
        <p className="state">Loading results...</p>
      ) : data && data.rows.length === 0 ? (
        <p className="state">There are no students in this class yet.</p>
      ) : data ? (
        <>
          <h3 className="print-title">{classLabel(data.class)}: {data.term}, {data.session}</h3>
          {!data.configured && (
            <p className="notice notice--warn no-print" role="status">
              This class has no subject list yet, so every subject with marks counts once. Set subjects and coefficients under{" "}
              <Link to="/admin/grading">Grading</Link>.
            </p>
          )}
          {!hasMarks ? (
            <p className="state">No marks have been entered for this class in this term yet.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Pos.</th><th>Name</th>
                      {data.subjects.map((s) => <th key={s.subjectId} title={`${s.name}, coefficient ${s.coefficient}`}>{s.code}</th>)}
                      <th>Total /{data.maxTotal}</th><th>Average /{data.subjectMax}</th><th>Appreciation</th><th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.student.id}>
                        <td>{r.position ?? "-"}</td>
                        <td>{r.student.firstName} {r.student.lastName}</td>
                        {data.subjects.map((s) => {
                          const res = r.subjectResults[s.subjectId];
                          return <td key={s.subjectId}>{res && res.hasMarks ? `${res.total} (${res.remark})` : "-"}</td>;
                        })}
                        <td>{r.hasResults ? r.grandTotal : "-"}</td>
                        <td>{r.average ?? "-"}</td>
                        <td>{r.appreciation ?? "-"}</td>
                        <td>{r.passed === null ? "-" : r.passed ? "Passed" : "Failed"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.profile.studentsWithResults > 0 && (
                <p className="muted-line">
                  Class average {data.profile.average}, highest {data.profile.highest}, lowest {data.profile.lowest},
                  {" "}{data.profile.percentPassed}% passed ({data.profile.studentsWithResults} of {data.classSize} students have marks).
                </p>
              )}
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
