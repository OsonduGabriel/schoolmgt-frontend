import { useEffect, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getClassSummary, TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";

// Everybody's totals for one class, term and session, with average and position (admin).
// Every number is calculated by the server.
export default function ClassSummary() {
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
    getClassSummary({ classId, term, session })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(getErrorMessage(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [classId, term, session]);

  const ordered = data
    ? [...data.rows].sort((a, b) => (a.position ?? 9999) - (b.position ?? 9999) || a.student.lastName.localeCompare(b.student.lastName))
    : [];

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
          {data.subjects.length === 0 && <p className="state">No marks have been entered for this class in this term yet.</p>}
          {data.subjects.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pos.</th><th>Name</th>
                    {data.subjects.map((s) => <th key={s.id} title={s.name}>{s.code}</th>)}
                    <th>Total</th><th>Average</th>
                  </tr>
                </thead>
                <tbody>
                  {ordered.map((r) => (
                    <tr key={r.student.id}>
                      <td>{r.position ?? "-"}</td>
                      <td>{r.student.firstName} {r.student.lastName}</td>
                      {data.subjects.map((s) => {
                        const score = r.scores[s.id];
                        return <td key={s.id}>{score ? `${score.totalScore} (${score.grade})` : "-"}</td>;
                      })}
                      <td>{r.subjectCount ? r.total : "-"}</td>
                      <td>{r.average ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
