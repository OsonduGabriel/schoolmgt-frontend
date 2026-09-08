import { useState } from "react";
import { studentsApi, classesApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY = {
  firstName: "",
  lastName: "",
  gender: "Male",
  dateOfBirth: "",
  admissionNumber: "",
  classId: "",
  email: "",
};

export default function Students() {
  const { user } = useAuth();
  const canEdit = user.role === "admin";
  const { items, loading, error, create, update, remove } = useResource(studentsApi);
  const { items: classes } = useResource(classesApi);

  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);

  function update_(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function startEdit(student) {
    setEditingId(student.id);
    setForm({
      firstName: student.firstName,
      lastName: student.lastName,
      gender: student.gender,
      dateOfBirth: student.dateOfBirth?.slice(0, 10) || "",
      admissionNumber: student.admissionNumber,
      classId: student.classId,
      email: student.email,
    });
    setShowForm(true);
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    try {
      if (editingId) {
        await update(editingId, form);
      } else {
        await create(form);
      }
      setShowForm(false);
      setForm(EMPTY);
      setEditingId(null);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Remove this student record?")) return;
    try {
      await remove(id);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Students</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span className="page-count">{items.length} on record</span>
          {canEdit && (
            <button className="btn" onClick={startCreate}>
              {showForm ? "Close" : "Add student"}
            </button>
          )}
        </div>
      </div>

      {showForm && canEdit && (
        <div className="panel">
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>
            {editingId ? "Edit student" : "New student"}
          </h2>
          {formError && <div className="alert alert-error">{formError}</div>}
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label>First name</label>
              <input required value={form.firstName} onChange={update_("firstName")} />
            </div>
            <div className="field">
              <label>Last name</label>
              <input required value={form.lastName} onChange={update_("lastName")} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select value={form.gender} onChange={update_("gender")}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div className="field">
              <label>Date of birth</label>
              <input type="date" required value={form.dateOfBirth} onChange={update_("dateOfBirth")} />
            </div>
            <div className="field">
              <label>Admission number</label>
              <input required value={form.admissionNumber} onChange={update_("admissionNumber")} />
            </div>
            <div className="field">
              <label>Class</label>
              <select required value={form.classId} onChange={update_("classId")}>
                <option value="">Select a class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.arm}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" required value={form.email} onChange={update_("email")} />
            </div>
            <div className="form-actions">
              <button className="btn" type="submit">{editingId ? "Save changes" : "Create student"}</button>
              <button className="btn btn-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <table className="ledger">
        <thead>
          <tr>
            <th>Name</th>
            <th>Admission no.</th>
            <th>Class</th>
            <th>Email</th>
            {canEdit && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id}>
              <td>{s.firstName} {s.lastName}</td>
              <td>{s.admissionNumber}</td>
              <td>{s.class?.name ? `${s.class.name} ${s.class.arm || ""}` : "—"}</td>
              <td>{s.email}</td>
              {canEdit && (
                <td>
                  <div className="row-actions">
                    <button onClick={() => startEdit(s)}>Edit</button>
                    <button className="danger" onClick={() => handleDelete(s.id)}>Remove</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {!loading && items.length === 0 && (
        <div className="empty-state">No students on record yet.</div>
      )}
    </div>
  );
}
