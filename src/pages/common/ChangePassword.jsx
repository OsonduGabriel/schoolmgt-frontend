import { useState } from "react";
import { changePassword } from "../../api/authApi";
import { getErrorMessage } from "../../api/api";

// Used by every role (route: <home>/password).
export default function ChangePassword() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (e) => {
    setDone(false);
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  async function submit(e) {
    e.preventDefault();
    setError("");
    setDone(false);
    if (!form.current || !form.next || !form.confirm) return setError("Please fill in all fields.");
    if (form.next.length < 8) return setError("The new password must be at least 8 characters long.");
    if (form.next !== form.confirm) return setError("The new passwords do not match.");
    if (form.next === form.current) return setError("The new password must be different from the current one.");
    setSaving(true);
    try {
      await changePassword(form.current, form.next);
      setForm({ current: "", next: "", confirm: "" });
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card pad narrow">
      <h2>Change password</h2>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label className="span2">Current password
          <input type="password" name="current" autoComplete="current-password" value={form.current} onChange={set} />
        </label>
        <label className="span2">New password (at least 8 characters)
          <input type="password" name="next" autoComplete="new-password" value={form.next} onChange={set} />
        </label>
        <label className="span2">Confirm new password
          <input type="password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={set} />
        </label>
        {done && <p className="notice span2" role="status">Password changed.</p>}
        <p className="form-error span2" role="alert">{error}</p>
        <div className="span2 actions">
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : "Change password"}</button>
        </div>
      </form>
    </div>
  );
}
