import { useState } from "react";
import { classesApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY = { name: "", arm: "", capacity: "" };

export default function Classes() {
  const { user } = useAuth();
  const canEdit = user.role === "admin";
  const { items, loading, error, create, remove } = useResource(classesApi);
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
      await create({ ...form, capacity: Number(form.capacity) });
      setForm(EMPTY);
      setShowForm(false);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Remove this class?")) return;
    try {
      await remove(id);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Classes</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span className="page-count">{items.length} classes</span>
          {canEdit && (
            <button className="btn" onClick={() => setShowForm((s) => !s)}>
              {showForm ? "Close" : "Add class"}
            </button>
          )}
        </div>
      </div>

      {showForm && canEdit && (
        <div className="panel">
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>New class</h2>
          {formError && <div className="alert alert-error">{formError}</div>}
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label>Name</label>
              <input required placeholder="e.g. JSS 2" value={form.name} onChange={update("name")} />
            </div>
            <div className="field">
              <label>Arm</label>
              <input required placeholder="e.g. A" value={form.arm} onChange={update("arm")} />
            </div>
            <div className="field">
              <label>Capacity</label>
              <input type="number" min="1" required value={form.capacity} onChange={update("capacity")} />
            </div>
            <div className="form-actions">
              <button className="btn" type="submit">Create class</button>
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
            <th>Arm</th>
            <th>Capacity</th>
            {canEdit && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.arm}</td>
              <td>{c.capacity}</td>
              {canEdit && (
                <td>
                  <div className="row-actions">
                    <button className="danger" onClick={() => handleDelete(c.id)}>Remove</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {!loading && items.length === 0 && (
        <div className="empty-state">No classes on record yet.</div>
      )}
    </div>
  );
}
