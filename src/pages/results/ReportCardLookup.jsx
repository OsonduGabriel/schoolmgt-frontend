import { useEffect, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getStudentsByClass } from "../../api/studentApi";
import { getReportCard, TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";
import ReportCardView from "./ReportCardView";

// Admin: pick a class, a student, a term and a session, and view / print the report card.
export default function ReportCardLookup() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  function chooseClass(id) {
    setClassId(id);
    setStudentId("");
    setStudents([]);
    setCard(null);
    setError("");
    if (id) getStudentsByClass(id).then(setStudents).catch((e) => setError(getErrorMessage(e)));
  }

  async function view() {
    setCard(null);
    setError("");
    setLoading(true);
    try {
      setCard(await getReportCard(studentId, term, session));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="filters no-print">
        <label>Class
          <select value={classId} onChange={(e) => chooseClass(e.target.value)}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <label>Student
          <select value={studentId} onChange={(e) => { setStudentId(e.target.value); setCard(null); setError(""); }} disabled={!classId}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.admissionNumber})</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={(t) => { setTerm(t); setCard(null); }} onSession={(s) => { setSession(s); setCard(null); }} />
        <button className="btn btn--primary btn--sm filters__btn" onClick={view}
          disabled={!studentId || !isValidSession(session) || loading}>
          {loading ? "Loading..." : "View report card"}
        </button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {card ? <ReportCardView data={card} />
        : !error && <p className="state">Choose a student, term and session, then view the report card.</p>}
    </div>
  );
}
