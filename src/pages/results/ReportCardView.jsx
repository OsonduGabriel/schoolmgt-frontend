import useAuth from "../../hooks/useAuth";

// A report card exactly as the API returns it (nothing is calculated here).
// data: { student: { name, admissionNumber }, term, session, subjects: [...], average, subjectCount }
export default function ReportCardView({ data }) {
  const { school } = useAuth();

  return (
    <div className="report">
      <div className="report__head">
        <div>
          <h3>{school?.name || "School"}</h3>
          <p className="muted-line">Report card: {data.term}, {data.session}</p>
        </div>
        <button className="btn btn--outline btn--sm no-print" onClick={() => window.print()}>Print</button>
      </div>

      <dl className="details report__student">
        <div><dt>Student</dt><dd>{data.student.name}</dd></div>
        <div><dt>Admission number</dt><dd>{data.student.admissionNumber}</dd></div>
      </dl>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Subject</th><th>CA</th><th>Exam</th><th>Total</th><th>Grade</th><th>Remark</th></tr>
          </thead>
          <tbody>
            {data.subjects.map((s) => (
              <tr key={s.code}>
                <td>{s.name}</td><td>{s.caScore}</td><td>{s.examScore}</td>
                <td>{s.totalScore}</td><td>{s.grade}</td><td>{s.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="report__avg"><strong>Average:</strong> {data.average} <span className="muted-line">({data.subjectCount} subjects)</span></p>
    </div>
  );
}
