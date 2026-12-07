import { useCallback, useEffect, useMemo, useState } from "react";
import { getUsers, createUser, resetUserPassword } from "../../api/userApi";
import { getErrorMessage } from "../../api/api";
import Modal from "../../components/Modal";
import CredentialsModal from "../../components/CredentialsModal";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "-");
const emailOk = (v) => /^\S+@\S+\.\S+$/.test(v);
const ROLE_LABEL = { admin: "Admin", teacher: "Teacher", student: "Student" };

// Add a teacher login. (Student logins are created from the Students page, together
// with the student record, so a login never exists without its student.)
function AddTeacherModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return setError("Enter the first and last name.");
    if (!emailOk(form.email.trim())) return setError("Enter a valid email address.");
    if (form.password && form.password.length < 8) return setError("The password must be at least 8 characters, or leave it empty to generate one.");
    setSaving(true);
    setError("");
    try {
      onSaved(await createUser({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), role: "teacher",
        ...(form.password ? { password: form.password } : {}),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Add teacher" onClose={onClose}>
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
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : "Add teacher"}</button>
        </div>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose, onDone }) {
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (custom && custom.length < 8) return setError("The password must be at least 8 characters, or leave it empty to generate one.");
    setBusy(true);
    setError("");
    try {
      onDone(await resetUserPassword(user.id, custom));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Reset password: ${user.firstName} ${user.lastName}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>{user.email} will have to sign in with the new password.</p>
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

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setUsers(await getUsers(role));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? users.filter((u) => `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)) : users;
  }, [users, search]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 4000); };
  const close = () => setModal(null);

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Users</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add teacher</button>
      </div>
      <p className="muted-line">Everyone who can log in to your school. Student logins are created from the Students page.</p>

      <div className="toolbar">
        <input type="search" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="admin">Admins</option>
          <option value="teacher">Teachers</option>
          <option value="student">Students</option>
        </select>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? (
        <p className="state">Loading users...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={load}>Try again</button>
        </div>
      ) : visible.length === 0 ? (
        <p className="state">No users found.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td>{u.firstName} {u.lastName}</td>
                  <td>{u.email}</td>
                  <td>{ROLE_LABEL[u.role] || u.role}</td>
                  <td>{fmt(u.createdAt)}</td>
                  <td className="row-actions">
                    {u.role === "admin"
                      ? <span className="muted-line">Reset by the platform administrator</span>
                      : <button onClick={() => setModal({ type: "reset", user: u })}>Reset password</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal?.type === "add" && (
        <AddTeacherModal onClose={close} onSaved={({ user, temporaryPassword }) => {
          load();
          if (temporaryPassword) {
            setModal({ type: "credentials", title: "Teacher added", name: `${user.firstName} ${user.lastName}`, email: user.email, password: temporaryPassword });
          } else { close(); flash("Teacher added."); }
        }} />
      )}
      {modal?.type === "reset" && (
        <ResetPasswordModal user={modal.user} onClose={close} onDone={({ temporaryPassword }) => {
          if (temporaryPassword) {
            setModal({ type: "credentials", title: "Password reset", name: `${modal.user.firstName} ${modal.user.lastName}`, email: modal.user.email, password: temporaryPassword });
          } else { close(); flash("Password reset."); }
        }} />
      )}
      {modal?.type === "credentials" && (
        <CredentialsModal title={modal.title} name={modal.name} email={modal.email} password={modal.password}
          onClose={() => { close(); flash("Done."); }} />
      )}
    </div>
  );
}
