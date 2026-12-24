import useAuth from "../../hooks/useAuth";
import DocHeader, { formatDate } from "./DocHeader";

const show = (v, digits) => (v === null || v === undefined ? "-" : Number(v).toFixed(digits));

// A term marked under the grading scheme: the school's assessments and coefficients.
function SchemeTerm({ term: t }) {
  const columns = t.assessments.length + 5;
  return (
    <table className="rc-table rc-term">
      <thead>
        <tr><th colSpan={columns} className="rc-left">{t.term}{t.className ? ` · ${t.className}` : ""}</th></tr>
        <tr>
          <th className="rc-left">Subject</th>
          {t.assessments.map((a) => <th key={a.key}>{a.label}<br /><small>/{a.maxScore}</small></th>)}
          <th>Average<br /><small>/{t.outOf}</small></th><th>Coef</th><th>Total</th><th>Remark</th>
        </tr>
      </thead>
      <tbody>
        {t.subjects.map((x) => (
          <tr key={x.code}>
            <td className="rc-left">{x.name.toUpperCase()}</td>
            {t.assessments.map((a) => <td key={a.key}>{x.scores[a.key] ?? "-"}</td>)}
            <td className="rc-bold">{show(x.average, 2)}</td><td>{x.coefficient}</td><td>{show(x.total, 2)}</td><td>{x.remark}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td className="rc-left" colSpan={columns} >
            Total: <strong>{show(t.total, 2)}</strong> (coefficients {t.totalCoef}) &nbsp;|&nbsp; Average: <strong>{show(t.average, 2)}</strong> / {t.outOf}
            &nbsp;|&nbsp; Position <strong>{t.position}</strong> of {t.ranked} &nbsp;|&nbsp; Passed in <strong>{t.passedSubjects}/{t.subjectCount}</strong>
            {t.appreciation ? <> &nbsp;|&nbsp; <strong>{t.appreciation}</strong></> : null}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

// A student's whole academic record: every term of every session with its marks and average.
// Nothing is calculated here: the terms, totals and averages are the API's.
export default function TranscriptView({ data }) {
  const { school: sessionSchool } = useAuth();
  const school = data.school || sessionSchool;
  const today = new Date().toLocaleDateString("en-GB");

  // terms arrive in calendar order; group them under their session
  const sessions = [];
  data.terms.forEach((t) => {
    const last = sessions[sessions.length - 1];
    if (last && last.session === t.session) last.terms.push(t);
    else sessions.push({ session: t.session, terms: [t] });
  });

  return (
    <div className="rc rc--transcript">
      <div className="rc-actions no-print">
        <button className="btn btn--outline btn--sm" onClick={() => window.print()}>Print</button>
      </div>

      <DocHeader school={school} title="ACADEMIC TRANSCRIPT" />

      <dl className="rc-info">
        <div><dt>Full names:</dt><dd className="rc-info__strong">{data.student.name}</dd></div>
        <div><dt>Date of birth:</dt><dd>{formatDate(data.student.dateOfBirth)}</dd></div>
        <div><dt>Reg. no:</dt><dd className="rc-info__strong">{data.student.admissionNumber}</dd></div>
        <div><dt>Current class:</dt><dd>{data.student.className || "-"}</dd></div>
        <div><dt>Sex:</dt><dd>{data.student.gender ? data.student.gender.charAt(0) : ""}</dd></div>
        <div><dt>Overall average:</dt><dd className="rc-info__strong">{data.overallAverage === null ? "-" : `${show(data.overallAverage, 2)} / ${data.overallOutOf || 100}`}</dd></div>
      </dl>

      {sessions.length === 0 && <p className="state">No results have been recorded for this student yet.</p>}

      {sessions.map((s) => (
        <section key={s.session} className="rc-session">
          <h4 className="rc-session__title">Academic year {s.session}
            {(data.annual || []).filter((a) => a.session === s.session).map((a) => <span key={a.session}> · Annual average {show(a.average, 2)} / {a.outOf}</span>)}
          </h4>
          {s.terms.map((t) => (t.system === "scheme" ? <SchemeTerm key={t.term} term={t} /> : (
            <table key={t.term} className="rc-table rc-term">
              <thead>
                <tr><th colSpan={6} className="rc-left">{t.term}</th></tr>
                <tr><th className="rc-left">Subject</th><th>CA<br /><small>/40</small></th><th>Exam<br /><small>/60</small></th><th>Total<br /><small>/100</small></th><th>Grade</th><th>Remark</th></tr>
              </thead>
              <tbody>
                {t.subjects.map((x) => (
                  <tr key={x.code}>
                    <td className="rc-left">{x.name.toUpperCase()}</td>
                    <td>{x.caScore}</td><td>{x.examScore}</td>
                    <td className="rc-bold">{x.totalScore}</td><td className="rc-bold">{x.grade}</td><td>{x.remark}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="rc-left" colSpan={3}>Total marks: <strong>{t.total}</strong> / {t.maxTotal}</td>
                  <td colSpan={3} className="rc-avg">Average: <strong>{show(t.average, 2)}</strong> / 100 &nbsp;|&nbsp; Passed in <strong>{t.passedSubjects}/{t.subjectCount}</strong></td>
                </tr>
              </tfoot>
            </table>
          )))}
        </section>
      ))}

      <div className="rc-sign-row">
        <div className="rc-sign">Registrar's signature</div>
        <div className="rc-sign">Principal's signature and stamp</div>
      </div>
      <p className="rc-foot">Issued on {today}. This transcript is issued without cancellation.</p>
    </div>
  );
}
