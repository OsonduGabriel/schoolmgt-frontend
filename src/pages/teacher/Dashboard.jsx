import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getMyAssignments, groupBySubject } from "../../api/assignmentApi";
import { classLabel } from "../../api/classApi";
import { getErrorMessage } from "../../api/api";

export default function TeacherDashboard() {
  const { user, school } = useAuth();
  const [assignments, setAssignments] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyAssignments().then(setAssignments).catch((e) => setError(getErrorMessage(e)));
  }, []);

  const groups = assignments ? groupBySubject(assignments) : [];

  return (
    <div className="card pad">
      <h2>Welcome, {user.firstName}</h2>
      <p>{school ? `${school.name}. ` : ""}Mark and review attendance from <Link to="/teacher/attendance">Attendance</Link>.</p>

      <p className="field-title">Your subjects and classes</p>
      {error ? (
        <p className="form-error" role="alert">{error}</p>
      ) : assignments === null ? (
        <p className="state">Loading...</p>
      ) : groups.length === 0 ? (
        <p className="muted-line">You have no subjects assigned yet. Ask your school administrator to assign them.</p>
      ) : (
        <ul className="assign-list">
          {groups.map((g) => (
            <li key={g.subject?.id}>
              <strong>{g.subject?.name}</strong>
              <span className="chips">
                {g.classes.map((c) => <span className="chip" key={c.assignmentId}>{classLabel(c.class)}</span>)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
