import { useState } from "react";
import { createClass, updateClass } from "../../../api/classApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "../../../components/Modal";

// cls = null -> add mode. cls = object -> edit mode.
export default function ClassForm({ cls, onClose, onSaved }) {
  const isEdit = Boolean(cls);
  const [form, setForm] = useState({
    name: cls?.name || "",
    arm: cls?.arm || "",
    capacity: cls?.capacity ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const name = form.name.trim();
    const arm = form.arm.trim();
    const capacity = String(form.capacity).trim();
    if (!name) return setError("Class name is required.");
    if (capacity && (!/^\d+$/.test(capacity) || Number(capacity) < 1)) {
      return setError("Capacity must be a whole number of 1 or more.");
    }
    // Only send what has a value: the API rejects empty numbers.
    const body = { name };
    if (arm || cls?.arm) body.arm = arm;
    if (capacity) body.capacity = Number(capacity);

    setSaving(true);
    setError("");
    try {
      const saved = isEdit ? await updateClass(cls.id, body) : await createClass(body);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit class" : "Add class"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label className="span2">Class name
          <input name="name" value={form.name} onChange={set} placeholder="e.g. Form 1, Lower Sixth, Class 5" autoFocus />
        </label>
        <label>Arm / section (optional)
          <input name="arm" value={form.arm} onChange={set} placeholder="e.g. A, Science, Arts" />
        </label>
        <label>Capacity (optional)
          <input name="capacity" inputMode="numeric" value={form.capacity} onChange={set} placeholder="e.g. 60" />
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
