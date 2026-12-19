import useAuth from "../../hooks/useAuth";
import DocHeader, { formatDate, ordinal } from "./DocHeader";

const show = (v, digits) => (v === null || v === undefined ? "-" : digits === undefined ? v : Number(v).toFixed(digits));

// A report card in the layout of the school's printed card: heading, student details, one table of
// subjects (teacher, CA, exam, total, subject rank, grade), the term's result summary with the class
// profile and grading key, then the class council decision with both remarks and signatures.
// Nothing is calculated here: every number, rank, position and verdict is the API's.
export default function ReportCardView({ data }) {
  const { school: sessionSchool } = useAuth();
  const school = data.school || sessionSchool;
  const profile = data.classProfile || {};
  const subjects = [...data.subjects].sort((a, b) => a.name.localeCompare(b.name));
  const today = new Date().toLocaleDateString("en-GB");

  return (
    <div className="rc">
      <div className="rc-actions no-print">
        <button className="btn btn--outline btn--sm" onClick={() => window.print()}>Print</button>
      </div>

      <DocHeader school={school} title={`${data.term.toUpperCase()} PROGRESS REPORT CARD`} />

      <dl className="rc-info">
        <div><dt>Full names:</dt><dd className="rc-info__strong">{data.student.name}</dd></div>
        <div><dt>Date of birth:</dt><dd>{formatDate(data.student.dateOfBirth)}</dd></div>
        <div><dt>Reg. no:</dt><dd className="rc-info__strong">{data.student.admissionNumber}</dd></div>
        <div><dt>Class:</dt><dd className="rc-info__strong">{data.student.className || "-"}</dd></div>
        <div><dt>Sex:</dt><dd>{data.student.gender ? data.student.gender.charAt(0) : ""}</dd></div>
        <div><dt>Academic year:</dt><dd>{data.session}</dd></div>
      </dl>

      <table className="rc-table">
        <thead>
          <tr>
            <th className="rc-left">Subjects</th><th>Teacher's name</th><th>CA<br /><small>/40</small></th>
            <th>Exam<br /><small>/60</small></th><th>Total<br /><small>/100</small></th>
            <th>Subject rank</th><th>Grade</th><th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((s) => (
            <tr key={s.code}>
              <td className="rc-left">{s.name.toUpperCase()}</td>
              <td className="rc-teacher">{s.teachers.join(" / ")}</td>
              <td>{s.caScore}</td><td>{s.examScore}</td>
              <td className="rc-bold">{s.totalScore}</td>
              <td>{ordinal(s.rank)}</td>
              <td className="rc-bold">{s.grade}</td>
              <td>{s.remark}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="rc-left" colSpan={4}>TOTAL MARKS</td>
            <td className="rc-bold">{data.total}</td>
            <td colSpan={3} className="rc-avg">Average: <strong>{show(data.average, 2)}</strong> / 100</td>
          </tr>
        </tfoot>
      </table>

      <table className="rc-table rc-summary">
        <thead>
          <tr><th colSpan={6}>TERM'S RESULT SUMMARY</th></tr>
          <tr><th colSpan={2}>STUDENT'S RESULTS</th><th colSpan={2}>GRADING KEY</th><th colSpan={2}>CLASS PROFILE</th></tr>
        </thead>
        <tbody>
          <tr>
            <td className="rc-left">Class size</td><td className="rc-bold">{data.classSize}</td>
            <td rowSpan={6} colSpan={2} className="rc-key">
              {(data.gradingScale || []).map((g) => (
                <div key={g.grade}><strong>{g.grade}</strong> {g.min}-{g.max}% <span>{g.remark}</span></div>
              ))}
            </td>
            <td className="rc-left">% Passed</td><td className="rc-bold">{show(profile.percentPassed, 2)}</td>
          </tr>
          <tr>
            <td className="rc-left">Total marks</td><td className="rc-bold">{data.total} / {data.maxTotal}</td>
            <td className="rc-left">Class average</td><td className="rc-bold">{show(profile.average, 2)}</td>
          </tr>
          <tr>
            <td className="rc-left">Subjects taken</td><td className="rc-bold">{data.subjectCount}</td>
            <td className="rc-left">Highest average</td><td className="rc-bold">{show(profile.highestAverage, 2)}</td>
          </tr>
          <tr>
            <td className="rc-left">Average</td><td className="rc-bold">{show(data.average, 2)} / 100</td>
            <td className="rc-left">Lowest average</td><td className="rc-bold">{show(profile.lowestAverage, 2)}</td>
          </tr>
          <tr className="rc-position">
            <td className="rc-left">Position</td>
            <td className="rc-bold rc-position__value">{ordinal(data.position)}<small> of {data.classSize}</small></td>
            <td colSpan={2} rowSpan={2} className="rc-note">Pass mark: {data.passMark}%</td>
          </tr>
          <tr>
            <td className="rc-left">Grade</td><td className="rc-bold">{data.averageGrade} ({data.averageRemark})</td>
          </tr>
        </tbody>
      </table>

      <table className="rc-table rc-council">
        <thead>
          <tr><th colSpan={2}>CLASS COUNCIL DECISION</th></tr>
        </thead>
        <tbody>
          <tr>
            <td className="rc-remark">
              <div className="rc-remark__label">Class teacher's remark</div>
              <div className="rc-remark__text">{data.teacherRemark || ""}</div>
              <div className="rc-sign">Class teacher's signature</div>
            </td>
            <td className="rc-remark">
              <div className="rc-remark__label">Principal's remark</div>
              <div className="rc-remark__text">{data.principalRemark || ""}</div>
              <div className="rc-sign">Principal's signature</div>
            </td>
          </tr>
          <tr>
            <td className="rc-left">Passed in <strong>{data.passedSubjects}/{data.subjectCount}</strong> subjects</td>
            <td className="rc-decision"><span className={data.passed ? "is-pass" : "is-fail"}>{data.passed ? "PASSED" : "FAILED"}</span></td>
          </tr>
        </tbody>
      </table>

      <p className="rc-foot">Issued on {today}. This report card is issued without cancellation.</p>
    </div>
  );
}
