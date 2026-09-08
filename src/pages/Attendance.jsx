import { useState } from "react";
import { attendanceApi, studentsApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";

const EMPTY = { studentId: "", date: "", status: "Present" };

export default function Attendance() {
  const { items, loading, error, create } = useResource(attendanceApi);
  const { items: students } = useResource(studentsApi);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function studentName(id) {
    const s = students.find((s) => s.id === id);
    return s ? `${s.firstName} ${s.lastName}` : id;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    try {
      await create(form);
      setForm(EMPTY);
    } catch (err) {
      setFormError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Attendance</h1>
        <span className="page-count">{items.length} records</span>
      </div>

      <div className="panel">
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>Mark attendance</h2>
        {formError && <div className="alert alert-error">{formError}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>Student</label>
            <select required value={form.studentId} onChange={update("studentId")}>
              <option value="">Select a student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" required value={form.date} onChange={update("date")} />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={update("status")}>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
            </select>
          </div>
          <div className="form-actions">
            <button className="btn" type="submit">Save record</button>
          </div>
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <table className="ledger">
        <thead>
          <tr>
            <th>Student</th>
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td>{a.student ? `${a.student.firstName} ${a.student.lastName}` : studentName(a.studentId)}</td>
              <td>{a.date}</td>
              <td><span className="badge">{a.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>

      {!loading && items.length === 0 && (
        <div className="empty-state">No attendance recorded yet.</div>
      )}
    </div>
  );
}
