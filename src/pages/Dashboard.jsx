import { studentsApi, teachersApi, classesApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const { items: students, loading: loadingStudents } = useResource(studentsApi);
  const { items: teachers, loading: loadingTeachers } = useResource(teachersApi);
  const { items: classes, loading: loadingClasses } = useResource(classesApi);

  const loading = loadingStudents || loadingTeachers || loadingClasses;

  return (
    <div>
      <div className="page-head">
        <h1>Overview</h1>
      </div>

      <p style={{ color: "var(--ink-soft)", marginBottom: 24 }}>
        Welcome back, {user.firstName}. Here's where things stand.
      </p>

      <div className="stat-grid">
        <div className="stat">
          <span className="n">{loading ? "—" : students.length}</span>
          <span className="label">Students enrolled</span>
        </div>
        <div className="stat">
          <span className="n">{loading ? "—" : teachers.length}</span>
          <span className="label">Teachers on staff</span>
        </div>
        <div className="stat">
          <span className="n">{loading ? "—" : classes.length}</span>
          <span className="label">Active classes</span>
        </div>
      </div>
    </div>
  );
}
