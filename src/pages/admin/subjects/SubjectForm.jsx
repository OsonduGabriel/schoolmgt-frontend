import { useState } from "react";
import { createSubject, updateSubject } from "../../../api/subjectApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "../../../components/Modal";

// subject = null -> add mode. subject = object -> edit mode.
export default function SubjectForm({ subject, onClose, onSaved }) {
  const isEdit = Boolean(subject);
  const [form, setForm] = useState({ name: subject?.name || "", code: subject?.code || "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const body = { name: form.name.trim(), code: form.code.trim() };
    if (!body.name || !body.code) return setError("Enter the subject name and code.");
    setSaving(true);
    setError("");
    try {
      const saved = isEdit ? await updateSubject(subject.id, body) : await createSubject(body);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit subject" : "Add subject"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label className="span2">Subject name
          <input name="name" value={form.name} onChange={set} placeholder="e.g. Mathematics" autoFocus />
        </label>
        <label className="span2">Subject code
          <input name="code" value={form.code} onChange={set} placeholder="e.g. MTH" />
        </label>
        <p className="form-error span2" role="alert">{error}</p>
        <div className="span2 actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}
