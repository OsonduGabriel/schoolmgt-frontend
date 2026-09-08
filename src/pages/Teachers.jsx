import { useState } from "react";
import { teachersApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY = { staffId: "", department: "", phone: "", qualification: "" };

export default function Teachers() {
  const { user } = useAuth();
  const canEdit = user.role === "admin";
  const { items, loading, error, create, remove } = useResource(teachersApi);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);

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
    if (!confirm("Remove this teacher profile?")) return;
    try {
      await remove(id);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Teachers</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span className="page-count">{items.length} on record</span>
          {canEdit && (
            <button className="btn" onClick={() => setShowForm((s) => !s)}>
              {showForm ? "Close" : "Add teacher"}
            </button>
          )}
        </div>
      </div>

      {showForm && canEdit && (
        <div className="panel">
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>New teacher profile</h2>
          <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: -8, marginBottom: 16 }}>
            Note: the API links a teacher profile to an existing registered user account.
          </p>
          {formError && <div className="alert alert-error">{formError}</div>}
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label>Staff ID</label>
              <input required value={form.staffId} onChange={update("staffId")} />
            </div>
            <div className="field">
              <label>Department</label>
              <input required value={form.department} onChange={update("department")} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input required value={form.phone} onChange={update("phone")} />
            </div>
            <div className="field">
              <label>Qualification</label>
              <input required value={form.qualification} onChange={update("qualification")} />
            </div>
            <div className="form-actions">
              <button className="btn" type="submit">Create teacher</button>
              <button className="btn btn-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <table className="ledger">
        <thead>
          <tr>
            <th>Staff ID</th>
            <th>Department</th>
            <th>Phone</th>
            <th>Qualification</th>
            {canEdit && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id}>
              <td>{t.staffId}</td>
              <td>{t.department}</td>
              <td>{t.phone}</td>
              <td>{t.qualification}</td>
              {canEdit && (
                <td>
                  <div className="row-actions">
                    <button className="danger" onClick={() => handleDelete(t.id)}>Remove</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {!loading && items.length === 0 && (
        <div className="empty-state">No teachers on record yet.</div>
      )}
    </div>
  );
}
