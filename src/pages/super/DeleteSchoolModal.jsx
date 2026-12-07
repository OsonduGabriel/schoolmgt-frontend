import { useState } from "react";
import { deleteSchool } from "../../api/superApi";
import { getErrorMessage } from "../../api/api";
import Modal from "../../components/Modal";

// PERMANENT deletion. The button stays disabled until the exact school name is typed.
export default function DeleteSchoolModal({ school, counts, onClose, onDeleted }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = typed.trim() === school.name;

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteSchool(school.id, typed);
      onDeleted();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Delete school permanently" onClose={onClose}>
      <p className="notice notice--warn" role="alert">This cannot be undone.</p>
      <p>
        Deleting <strong>{school.name}</strong> permanently removes the school and everything in it:
        {" "}{counts.students} students, {counts.teachers} teachers, {counts.admins} admins,
        {" "}{counts.classes} classes, {counts.subjects ?? 0} subjects, and all attendance and results.
      </p>
      <label className="stack">
        Type the school's name to confirm: <strong>{school.name}</strong>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" aria-label="Type the school name" />
      </label>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className="btn btn--danger" onClick={confirm} disabled={!matches || busy}>
          {busy ? "Deleting..." : "Delete permanently"}
        </button>
      </div>
    </Modal>
  );
}
