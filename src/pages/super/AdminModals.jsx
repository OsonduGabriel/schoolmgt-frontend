import { useState } from "react";
import { createSchoolAdmin, resetSchoolAdminPassword } from "../../api/superApi";
import { getErrorMessage } from "../../api/api";
import Modal from "../../components/Modal";

const emailOk = (v) => /^\S+@\S+\.\S+$/.test(v);

// Add an admin to a school. onSaved({ user, temporaryPassword? })
export function AddAdminModal({ school, onClose, onSaved }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return setError("Enter the admin's first and last name.");
    if (!emailOk(form.email.trim())) return setError("Enter a valid email address.");
    if (form.password && form.password.length < 8) return setError("The password must be at least 8 characters, or leave it empty to generate one.");
    setSaving(true);
    setError("");
    try {
      onSaved(await createSchoolAdmin(school.id, {
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(),
        ...(form.password ? { password: form.password } : {}),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={`Add admin to ${school.name}`} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label>First name<input name="firstName" value={form.firstName} onChange={set} /></label>
        <label>Last name<input name="lastName" value={form.lastName} onChange={set} /></label>
        <label className="span2">Email (their login)<input type="email" name="email" value={form.email} onChange={set} /></label>
        <label className="span2">Password (optional)
          <input type="text" name="password" value={form.password} onChange={set} autoComplete="off"
            placeholder="Leave empty to generate a temporary password" />
        </label>
        <p className="form-error span2" role="alert">{error}</p>
        <div className="span2 actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : "Add admin"}</button>
        </div>
      </form>
    </Modal>
  );
}

// Reset an admin's password: generate one, or type one. onDone({ temporaryPassword? })
export function ResetAdminPasswordModal({ school, admin, onClose, onDone }) {
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (custom && custom.length < 8) return setError("The password must be at least 8 characters, or leave it empty to generate one.");
    setBusy(true);
    setError("");
    try {
      onDone(await resetSchoolAdminPassword(school.id, admin.id, custom));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Reset password: ${admin.firstName} ${admin.lastName}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>{admin.email} will be signed in with the new password from now on.</p>
        <label className="stack">New password (optional)
          <input type="text" value={custom} onChange={(e) => setCustom(e.target.value)} autoComplete="off"
            placeholder="Leave empty to generate a temporary password" />
        </label>
        <p className="form-error" role="alert">{error}</p>
        <div className="actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={busy}>{busy ? "Resetting..." : "Reset password"}</button>
        </div>
      </form>
    </Modal>
  );
}
