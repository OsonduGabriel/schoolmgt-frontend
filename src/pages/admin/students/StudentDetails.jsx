import { useState } from "react";
import { classLabel } from "../../../api/classApi";
import { createStudentAccount } from "../../../api/studentApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "./Modal";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "-");

// onAccountCreated(result): result = { student, account: { email, temporaryPassword? } }
export default function StudentDetails({ student, classObj, onClose, onAccountCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const rows = [
    ["Full name", `${student.firstName} ${student.lastName}`],
    ["Admission number", student.admissionNumber],
    ["Email", student.email],
    ["Gender", student.gender],
    ["Date of birth", fmt(student.dateOfBirth)],
    ["Class", classLabel(classObj)],
    ["Login", student.userId ? "Has a login" : "No login yet"],
    ["Added", fmt(student.createdAt)],
  ];

  async function createLogin() {
    setBusy(true);
    setError("");
    try {
      onAccountCreated(await createStudentAccount(student.id));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Student details" onClose={onClose}>
      <dl className="details">
        {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        {!student.userId && onAccountCreated && (
          <button className="btn btn--primary" onClick={createLogin} disabled={busy}>
            {busy ? "Creating..." : "Create login"}
          </button>
        )}
        <button className="btn btn--outline" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
