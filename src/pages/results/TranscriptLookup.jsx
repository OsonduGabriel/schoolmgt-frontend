import { useEffect, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getStudentsByClass } from "../../api/studentApi";
import { getTranscript } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TranscriptView from "./TranscriptView";

// Admin: pick a class and a student and view / print the student's transcript.
export default function TranscriptLookup() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  function chooseClass(id) {
    setClassId(id);
    setStudentId("");
    setStudents([]);
    setData(null);
    setError("");
    if (id) getStudentsByClass(id).then(setStudents).catch((e) => setError(getErrorMessage(e)));
  }

  async function view() {
    setData(null);
    setError("");
    setLoading(true);
    try {
      setData(await getTranscript(studentId));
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
          <select value={studentId} onChange={(e) => { setStudentId(e.target.value); setData(null); setError(""); }} disabled={!classId}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.admissionNumber})</option>)}
          </select>
        </label>
        <button className="btn btn--primary btn--sm filters__btn" onClick={view} disabled={!studentId || loading}>
          {loading ? "Loading..." : "View transcript"}
        </button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {data ? <TranscriptView data={data} />
        : !error && <p className="state">Choose a class and a student, then view the transcript.</p>}
    </div>
  );
}
