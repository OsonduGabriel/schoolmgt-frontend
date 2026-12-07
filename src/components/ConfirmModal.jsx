import { useState } from "react";
import Modal from "./Modal";
import { getErrorMessage } from "../api/api";

// Generic "are you sure?" dialog.
// onConfirm is async; if it throws, the error is shown and the dialog stays open.
export default function ConfirmModal({ title, children, confirmLabel = "Confirm", danger = false, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div>{children}</div>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={"btn " + (danger ? "btn--danger" : "btn--primary")} onClick={confirm} disabled={busy}>
          {busy ? "Please wait..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
