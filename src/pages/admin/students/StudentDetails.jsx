import { useState } from "react";
import { classLabel } from "../../../api/classApi";
import { createStudentAccount } from "../../../api/studentApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "./Modal";
import { STUDENT_ACCESS_OPEN } from "../../../utils/studentAccess";
import { rollNumber } from "../../../layout/format.js";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "-");

// onAccountCreated(result): result = { student, account: { email, temporaryPassword? } }
export default function StudentDetails({ student, classObj, onClose, onAccountCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // A student without an email needs one before a login can be created
  const [email, setEmail] = useState("");

  const rows = [
    ["Full name", `${student.firstName} ${student.lastName}`],
    ["Admission number", student.admissionNumber],
    ["Roll No", rollNumber(student.admissionNumber) || "-"],
    ["Repeater", student.repeater ? "Yes" : "No"],
    ["Email", student.email || "-"],
    ["Gender", student.gender],
    ["Date of birth", fmt(student.dateOfBirth)],
    ["Class", classLabel(classObj)],
    ...(STUDENT_ACCESS_OPEN ? [["Login", student.userId ? "Has a login" : "No login yet"]] : []),
    ["Added", fmt(student.createdAt)],
  ];

  async function createLogin() {
    if (!student.email && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError("Enter the email this student will use to log in.");
    }
    setBusy(true);
    setError("");
    try {
      onAccountCreated(await createStudentAccount(student.id, student.email ? undefined : email.trim()));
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
      {STUDENT_ACCESS_OPEN && !student.userId && !student.email && onAccountCreated && (
        <label className="field-stack">Email for the login
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" />
        </label>
      )}
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        {STUDENT_ACCESS_OPEN && !student.userId && onAccountCreated && (
          <button className="btn btn--primary" onClick={createLogin} disabled={busy}>
            {busy ? "Creating..." : "Create login"}
          </button>
        )}
        <button className="btn btn--outline" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
