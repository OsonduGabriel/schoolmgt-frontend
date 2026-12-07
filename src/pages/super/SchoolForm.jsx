import { useState } from "react";
import { createSchool, updateSchool } from "../../api/superApi";
import { getErrorMessage } from "../../api/api";
import Modal from "../../components/Modal";

const emptySchool = { name: "", code: "", email: "", phone: "", address: "" };
const emptyAdmin = { firstName: "", lastName: "", email: "", password: "" };
const emailOk = (v) => /^\S+@\S+\.\S+$/.test(v);

// school = null -> create (optionally with the first admin). school = object -> edit.
// onSaved(result): create -> { school, admin? }, edit -> the updated school
export default function SchoolForm({ school, onClose, onSaved }) {
  const isEdit = Boolean(school);
  const [form, setForm] = useState(isEdit ? { ...emptySchool, ...Object.fromEntries(Object.entries(school).filter(([k, v]) => k in emptySchool && v != null)) } : emptySchool);
  const [withAdmin, setWithAdmin] = useState(true);
  const [admin, setAdmin] = useState(emptyAdmin);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const setA = (e) => setAdmin((a) => ({ ...a, [e.target.name]: e.target.value }));

  function validate() {
    if (!form.name.trim()) return "School name is required.";
    if (form.code.trim() && !/^[A-Za-z0-9-]{2,20}$/.test(form.code.trim())) return "Code must be 2 to 20 letters, numbers or hyphens.";
    if (form.email.trim() && !emailOk(form.email.trim())) return "Enter a valid school email address.";
    if (!isEdit && withAdmin) {
      if (!admin.firstName.trim() || !admin.lastName.trim()) return "Enter the admin's first and last name.";
      if (!emailOk(admin.email.trim())) return "Enter a valid email for the admin.";
      if (admin.password && admin.password.length < 8) return "The admin password must be at least 8 characters, or leave it empty to generate one.";
    }
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setSaving(true);
    setError("");
    const body = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };
    // Empty code on create = let the server generate one. On edit an empty code is never sent.
    if (form.code.trim()) body.code = form.code.trim();
    try {
      if (isEdit) {
        onSaved(await updateSchool(school.id, body));
      } else {
        if (withAdmin) {
          body.admin = {
            firstName: admin.firstName.trim(),
            lastName: admin.lastName.trim(),
            email: admin.email.trim(),
            ...(admin.password ? { password: admin.password } : {}),
          };
        }
        onSaved(await createSchool(body));
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit school" : "Add school"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label className="span2">School name
          <input name="name" value={form.name} onChange={set} />
        </label>
        <label>Code {isEdit ? "" : "(optional)"}
          <input name="code" value={form.code} onChange={set} placeholder={isEdit ? "" : "Generated if empty"} />
        </label>
        <label>School email
          <input type="email" name="email" value={form.email} onChange={set} />
        </label>
        <label>Phone
          <input name="phone" value={form.phone} onChange={set} />
        </label>
        <label>Address
          <input name="address" value={form.address} onChange={set} />
        </label>

        {!isEdit && (
          <>
            <label className="span2 check">
              <input type="checkbox" checked={withAdmin} onChange={(e) => setWithAdmin(e.target.checked)} />
              Create the school's first admin now
            </label>
            {withAdmin && (
              <>
                <label>Admin first name<input name="firstName" value={admin.firstName} onChange={setA} /></label>
                <label>Admin last name<input name="lastName" value={admin.lastName} onChange={setA} /></label>
                <label className="span2">Admin email (their login)
                  <input type="email" name="email" value={admin.email} onChange={setA} />
                </label>
                <label className="span2">Password (optional)
                  <input type="text" name="password" value={admin.password} onChange={setA} autoComplete="off"
                    placeholder="Leave empty to generate a temporary password" />
                </label>
              </>
            )}
          </>
        )}

        <p className="form-error span2" role="alert">{error}</p>
        <div className="span2 actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : isEdit ? "Save" : "Create school"}</button>
        </div>
      </form>
    </Modal>
  );
}
