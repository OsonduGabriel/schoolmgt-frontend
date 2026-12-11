import { useState } from "react";
import { createTeacherWithAccount, updateTeacher } from "../../../api/teacherApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "../../../components/Modal";
import AssignmentRows, { emptyRow, filledRows, hasIncompleteRow } from "./AssignmentRows";

const empty = { firstName: "", lastName: "", email: "", staffId: "", department: "", phone: "", qualification: "" };

// teacher = null -> add mode (creates the teacher AND their login). teacher = object -> edit mode.
export default function TeacherForm({ teacher, subjects, classes, onClose, onSaved }) {
  const isEdit = Boolean(teacher);
  const [form, setForm] = useState(
    isEdit
      ? { ...empty, staffId: teacher.staffId || "", department: teacher.department || "", phone: teacher.phone || "", qualification: teacher.qualification || "" }
      : empty
  );
  const [rows, setRows] = useState([emptyRow()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  function validate() {
    if (!isEdit) {
      if (!form.firstName.trim() || !form.lastName.trim()) return "Enter the first and last name.";
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Enter a valid email address.";
    }
    if (!form.staffId.trim()) return "Staff ID is required.";
    if (!isEdit && hasIncompleteRow(rows)) return "Each subject needs at least one class (or remove the empty row).";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setSaving(true);
    setError("");

    // Only send fields that have a value: the API rejects empty phone numbers.
    const optional = {};
    for (const k of ["department", "phone", "qualification"]) if (form[k].trim()) optional[k] = form[k].trim();

    try {
      if (isEdit) {
        // Blank text fields can be cleared; a blank phone is left unchanged (the API rejects empty phone numbers)
        const body = { staffId: form.staffId.trim(), department: form.department.trim(), qualification: form.qualification.trim() };
        if (form.phone.trim()) body.phone = form.phone.trim();
        return onSaved(await updateTeacher(teacher.id, body), true, null);
      }
      const assignments = filledRows(rows);
      const result = await createTeacherWithAccount({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        staffId: form.staffId.trim(),
        ...optional,
        ...(assignments.length ? { assignments } : {}),
      });
      onSaved(result.teacher, false, result.account);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit teacher" : "Add teacher"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        {isEdit ? (
          <p className="span2 muted-line">
            {teacher.User?.firstName} {teacher.User?.lastName} ({teacher.User?.email}). The name and login email cannot be changed here.
          </p>
        ) : (
          <>
            <label>First name<input name="firstName" value={form.firstName} onChange={set} /></label>
            <label>Last name<input name="lastName" value={form.lastName} onChange={set} /></label>
            <label className="span2">Email (this is their login)
              <input type="email" name="email" value={form.email} onChange={set} />
            </label>
          </>
        )}
        <label>Staff ID<input name="staffId" value={form.staffId} onChange={set} placeholder="e.g. T-001" /></label>
        <label>Department (optional)<input name="department" value={form.department} onChange={set} placeholder="e.g. Sciences" /></label>
        <label>Phone (optional)<input name="phone" value={form.phone} onChange={set} placeholder="e.g. +237670000000" /></label>
        <label>Qualification (optional)<input name="qualification" value={form.qualification} onChange={set} placeholder="e.g. B.Sc. Mathematics" /></label>

        {!isEdit && (
          <div className="span2">
            <p className="field-title">Subjects and classes this teacher teaches (optional)</p>
            <AssignmentRows subjects={subjects} classes={classes} rows={rows} onChange={setRows} />
          </div>
        )}

        <p className="form-error span2" role="alert">{error}</p>
        <div className="span2 actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}
