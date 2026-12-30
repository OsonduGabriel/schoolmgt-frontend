import { useEffect, useState } from "react";
import { classLabel } from "../../api/classApi";
import { getSchoolOverview } from "../../api/analysisApi";
import { isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";
import PassBar from "./PassBar";

const show = (v, suffix = "") => (v === null || v === undefined ? "-" : `${v}${suffix}`);
const SHORT = 10;

// rows arrive from the server weakest first
function Table({ title, first, rows, max }) {
  const [all, setAll] = useState(false);
  const visible = all ? rows : rows.slice(0, SHORT);
  return (
    <>
      <h3>{title}</h3>
      <div className="table-wrap">
        <table className="table stack">
          <thead>
            <tr><th>{first}</th><th>With marks</th><th>Average /{max}</th><th>Passed</th><th>Pass rate</th><th>Failed</th><th>Fail rate</th></tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.key}>
                <td>{r.label}{r.note && <div className="muted-line">{r.note}</div>}</td>
                <td data-label="With marks">{r.of === undefined ? r.sat : `${r.sat} of ${r.of}`}</td>
                <td data-label="Average">{show(r.average)}</td>
                <td data-label="Passed">{r.sat ? r.passed : "-"}</td>
                <td data-label="Pass rate"><PassBar value={r.passRate} /></td>
                <td data-label="Failed">{r.sat ? r.failed : "-"}</td>
                <td data-label="Fail rate">{show(r.failRate, "%")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > SHORT && (
        <button className="btn btn--outline btn--sm no-print" onClick={() => setAll(!all)}>
          {all ? `Show the ${SHORT} weakest` : `Show all ${rows.length}`}
        </button>
      )}
    </>
  );
}

export default function SchoolOverview({ term, setTerm, session, setSession, onOpenClass }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setError("");
    if (!isValidSession(session)) return undefined;
    let live = true;
    getSchoolOverview({ term, session })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(getErrorMessage(e)));
    return () => { live = false; };
  }, [term, session]);

  const open = (c) => (
    <button type="button" className="sa-link" onClick={() => onOpenClass(c.id)}>{classLabel(c)}</button>
  );

  return (
    <div>
      <div className="filters no-print">
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
        {data && <button className="btn btn--outline btn--sm filters__btn" onClick={() => window.print()}>Print</button>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!data ? (!error && isValidSession(session) && <p className="state">Loading overview...</p>)
        : data.school.sat === 0 ? <p className="state">No marks have been entered in this term yet.</p>
        : (
          <>
            <h3 className="print-title">School performance, {data.term}, {data.session}</h3>
            <p>
              <strong>{data.school.passRate}% passed, {data.school.failRate}% failed.</strong>{" "}
              School average {data.school.average} out of {data.subjectMax}. {data.school.sat} of {data.school.students} students have marks.
            </p>
            <p className="hint">Weakest first. Choose a class name to see its subjects in detail.</p>
            <Table title="Classes" first="Class" max={data.subjectMax}
              rows={data.classes.map((c) => ({ ...c, key: c.class.id, label: open(c.class), of: c.classSize }))} />
            <Table title="Subjects across the school" first="Subject" max={data.subjectMax}
              rows={data.subjects.map((s) => ({ ...s, key: s.subjectId, label: s.name, note: `${s.classes} class${s.classes === 1 ? "" : "es"} with marks` }))} />
            <Table title="Subject by class" first="Class and subject" max={data.subjectMax}
              rows={data.classSubjects.map((r) => ({ ...r, key: `${r.class.id}-${r.subjectId}`, label: <>{open(r.class)} · {r.name}</>, note: r.teachers.join(", ") || "No teacher assigned", of: r.classSize }))} />
          </>
        )}
    </div>
  );
}
