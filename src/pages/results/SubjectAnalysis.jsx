import { Fragment, useEffect, useState } from "react";
import { classLabel } from "../../api/classApi";
import { getConductClasses } from "../../api/conductApi";
import { getSubjectAnalysis } from "../../api/analysisApi";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";
import SchoolOverview from "./SchoolOverview";
import PassBar from "./PassBar";

const show = (v, suffix = "") => (v === null || v === undefined ? "-" : `${v}${suffix}`);
const signed = (v) => (v === null ? "-" : v > 0 ? `▲ ${v}` : v < 0 ? `▼ ${-v}` : "0");

function Detail({ subject: s, max }) {
  const g = (x) => (x.sat ? `${x.passed} of ${x.sat} passed (${x.passRate}%), ${x.failed} failed (${x.failRate}%)` : "no marks");
  return (
    <div className="sa-detail">
      <p><strong>Boys:</strong> {g(s.male)}. <strong>Girls:</strong> {g(s.female)}.</p>
      <p><strong>Highest / lowest:</strong> {show(s.highest)} / {show(s.lowest)} out of {max}.</p>
      <p><strong>By assessment:</strong> {s.assessments.map((a) => `${a.key} ${show(a.average)} /${a.maxScore} (${a.entered} entered)`).join(", ")}.</p>
      <p><strong>By term:</strong> {s.trend.map((t) => `${t.term.split(" ")[0]} ${show(t.average)}${t.passRate === null ? "" : ` (${t.passRate}% passed, ${t.failRate}% failed)`}`).join(", ")}.</p>
      <p><strong>Remarks:</strong> {s.bands.map((b) => `${b.label} ${b.count}`).join(", ")}.</p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Student (weakest first)</th>{s.assessments.map((a) => <th key={a.key}>{a.key}</th>)}<th>Average</th><th>Remark</th><th>Rank</th></tr></thead>
          <tbody>
            {s.students.map((p) => (
              <tr key={p.id} className={p.passed === false ? "sa-fail" : ""}>
                <td>{p.lastName} {p.firstName}</td>
                {s.assessments.map((a) => <td key={a.key}>{show(p.scores[a.key])}</td>)}
                <td>{show(p.average)}</td><td>{show(p.remark)}</td><td>{show(p.rank)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// How each subject of a class is doing. The server lists only the classes this person may
// see (all for an admin, their own for a class master) and calculates every figure.
function ClassAnalysis({ classId, setClassId, term, setTerm, session, setSession }) {
  const [classes, setClasses] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [weakest, setWeakest] = useState(false);

  useEffect(() => {
    getConductClasses()
      .then((list) => { setClasses(list); if (list.length === 1) setClassId(list[0].id); })
      .catch((e) => { setClasses([]); setError(getErrorMessage(e)); });
  }, []);

  useEffect(() => {
    setData(null);
    setError("");
    setOpen(null);
    if (!classId || !isValidSession(session)) return undefined;
    let live = true;
    setLoading(true);
    getSubjectAnalysis({ classId, term, session })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(getErrorMessage(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; setLoading(false); };
  }, [classId, term, session]);

  if (classes === null) return <p className="state">Loading...</p>;
  if (classes.length === 0) {
    return error
      ? <p className="form-error" role="alert">{error}</p>
      : <p className="state">There is no class here for you. Only the class master (assigned by the admin under Classes) or an admin can see the subject analysis.</p>;
  }

  const subjects = data
    ? weakest ? [...data.subjects].sort((a, b) => (a.passRate ?? Infinity) - (b.passRate ?? Infinity)) : data.subjects
    : [];
  const marked = subjects.filter((s) => s.sat > 0);
  const byRate = [...marked].sort((a, b) => b.passRate - a.passRate || b.average - a.average);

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
        {data && (
          <>
            <label>Order
              <select value={weakest ? "weak" : "list"} onChange={(e) => setWeakest(e.target.value === "weak")}>
                <option value="list">Class subject list</option>
                <option value="weak">Weakest first</option>
              </select>
            </label>
            <button className="btn btn--outline btn--sm filters__btn" onClick={() => window.print()}>Print</button>
          </>
        )}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {!classId ? <p className="state">Choose a class to analyse.</p>
        : loading ? <p className="state">Loading analysis...</p>
        : !data ? null
        : marked.length === 0 ? <p className="state">No marks have been entered for this class in this term yet.</p>
        : (
          <>
            <h3 className="print-title">{classLabel(data.class)}: subject analysis, {data.term}, {data.session}</h3>
            <p className="muted-line">
              {data.classSize} students. Pass mark {data.passMark} out of {data.subjectMax}.
              Best pass rate: {byRate[0].name} ({byRate[0].passRate}%).
              {byRate.length > 1 && ` Lowest: ${byRate.at(-1).name} (${byRate.at(-1).passRate}%).`}
            </p>
            <div className="table-wrap">
              <table className="table stack">
                <thead>
                  <tr>
                    <th>Subject</th><th>Coef</th><th>With marks</th><th>Average /{data.subjectMax}</th>
                    <th>Passed</th><th>Pass rate</th><th>Failed</th><th>Fail rate</th><th>Since last term</th><th className="no-print" />
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <Fragment key={s.subjectId}>
                      <tr>
                        <td>{s.name}<div className="muted-line">{s.teachers.join(", ") || "No teacher assigned"}</div></td>
                        <td data-label="Coef">{s.coefficient}</td>
                        <td data-label="With marks">{s.sat} of {data.classSize}</td>
                        <td data-label="Average">{show(s.average)}</td>
                        <td data-label="Passed">{s.sat ? s.passed : "-"}</td>
                        <td data-label="Pass rate"><PassBar value={s.passRate} /></td>
                        <td data-label="Failed">{s.sat ? s.failed : "-"}</td>
                        <td data-label="Fail rate">{show(s.failRate, "%")}</td>
                        <td data-label="Since last term">{signed(s.change)}</td>
                        <td className="no-print">
                          <button className="btn btn--outline btn--sm" aria-expanded={open === s.subjectId}
                            onClick={() => setOpen(open === s.subjectId ? null : s.subjectId)}>
                            {open === s.subjectId ? "Hide" : "Details"}
                          </button>
                        </td>
                      </tr>
                      {open === s.subjectId && <tr><td colSpan={10}><Detail subject={s} max={data.subjectMax} /></td></tr>}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
    </div>
  );
}

// One class (admin or its class master), or the whole school (admin). The choice of class,
// term and session is kept here so a row of the overview can open that class.
export default function SubjectAnalysis({ admin = false }) {
  const [school, setSchool] = useState(false);
  const [classId, setClassId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const shared = { term, setTerm, session, setSession };

  return (
    <div>
      {admin && (
        <div className="toolbar no-print">
          {[[false, "One class"], [true, "Whole school"]].map(([value, label]) => (
            <button key={label} aria-pressed={school === value} onClick={() => setSchool(value)}
              className={"btn btn--sm " + (school === value ? "btn--primary" : "btn--outline")}>{label}</button>
          ))}
        </div>
      )}
      {school
        ? <SchoolOverview {...shared} onOpenClass={(id) => { setClassId(id); setSchool(false); }} />
        : <ClassAnalysis {...shared} classId={classId} setClassId={setClassId} />}
    </div>
  );
}
