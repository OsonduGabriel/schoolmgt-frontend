import { useState } from "react";
import { deleteStudent } from "../../../api/studentApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "./Modal";

export default function ConfirmDelete({ student, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteStudent(student.id);
      onDeleted(student.id);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Delete student" onClose={onClose}>
      <p>Delete <strong>{student.firstName} {student.lastName}</strong> ({student.admissionNumber})? This cannot be undone.</p>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className="btn btn--danger" onClick={confirm} disabled={busy}>{busy ? "Deleting..." : "Delete"}</button>
      </div>
    </Modal>
  );
}
