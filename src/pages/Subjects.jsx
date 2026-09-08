import { useState } from "react";
import { subjectsApi, teachersApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY = { name: "", code: "" };

export default function Subjects() {
  const { user } = useAuth();
  const canEdit = user.role === "admin";
  const { items, loading, error, create, remove, reload } = useResource(subjectsApi);
  const { items: teachers } = useResource(teachersApi);

  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [assigning, setAssigning] = useState({});

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    try {
      await create(form);
      setForm(EMPTY);
      setShowForm(false);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Remove this subject?")) return;
    try {
      await remove(id);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleAssign(subjectId, teacherId) {
    if (!teacherId) return;
    try {
      await subjectsApi.assignTeacher(subjectId, teacherId);
      reload();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Subjects</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span className="page-count">{items.length} subjects</span>
          {canEdit && (
            <button className="btn" onClick={() => setShowForm((s) => !s)}>
              {showForm ? "Close" : "Add subject"}
            </button>
          )}
        </div>
      </div>

      {showForm && canEdit && (
        <div className="panel">
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>New subject</h2>
          {formError && <div className="alert alert-error">{formError}</div>}
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label>Name</label>
              <input required placeholder="e.g. Mathematics" value={form.name} onChange={update("name")} />
            </div>
            <div className="field">
              <label>Code</label>
              <input required placeholder="e.g. MTH101" value={form.code} onChange={update("code")} />
            </div>
            <div className="form-actions">
              <button className="btn" type="submit">Create subject</button>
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
            <th>Code</th>
            <th>Teacher</th>
            {canEdit && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.code}</td>
              <td>
                {canEdit ? (
                  <select
                    value={assigning[s.id] ?? s.teacherId ?? ""}
                    onChange={(e) => {
                      setAssigning((a) => ({ ...a, [s.id]: e.target.value }));
                      handleAssign(s.id, e.target.value);
                    }}
                  >
                    <option value="">Unassigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.staffId}</option>
                    ))}
                  </select>
                ) : (
                  s.teacher?.staffId || "Unassigned"
                )}
              </td>
              {canEdit && (
                <td>
                  <div className="row-actions">
                    <button className="danger" onClick={() => handleDelete(s.id)}>Remove</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {!loading && items.length === 0 && (
        <div className="empty-state">No subjects on record yet.</div>
      )}
    </div>
  );
}
