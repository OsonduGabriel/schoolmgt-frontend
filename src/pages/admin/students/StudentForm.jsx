import { useState } from "react";
import { Link } from "react-router-dom";
import { createStudent, createStudentWithAccount, updateStudent } from "../../../api/studentApi";
import { getErrorMessage } from "../../../api/api";
import { classLabel } from "../../../api/classApi";
import Modal from "./Modal";

const empty = {
  firstName: "", lastName: "", gender: "", dateOfBirth: "",
  admissionNumber: "", email: "", classId: "",
};

// student = null -> add mode. student = object -> edit mode.
export default function StudentForm({ student, classes, onClose, onSaved }) {
  const isEdit = Boolean(student);
  const [form, setForm] = useState(
    isEdit ? { ...empty, ...student, dateOfBirth: student.dateOfBirth?.slice(0, 10) || "" } : empty
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // Add mode: create the student's login together with the student (recommended)
  const [createLogin, setCreateLogin] = useState(true);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  function validate() {
    const req = ["firstName", "lastName", "gender", "dateOfBirth", "classId"];
    if (!isEdit) req.push("admissionNumber", "email");
    if (req.some((k) => !String(form[k]).trim())) return "Please fill in all fields.";
    if (!isEdit && !/^\S+@\S+\.\S+$/.test(form.email)) return "Enter a valid email address.";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setSaving(true);
    setError("");
    try {
      if (isEdit) {
        const saved = await updateStudent(student.id, {
          firstName: form.firstName.trim(), lastName: form.lastName.trim(),
          gender: form.gender, dateOfBirth: form.dateOfBirth, classId: form.classId,
        });
        return onSaved(saved, true, null);
      }
      const body = {
        firstName: form.firstName.trim(), lastName: form.lastName.trim(),
        gender: form.gender, dateOfBirth: form.dateOfBirth,
        admissionNumber: form.admissionNumber.trim(), email: form.email.trim(),
        classId: form.classId,
      };
      if (createLogin) {
        // student + login in one all-or-nothing request
        const { student: saved, account } = await createStudentWithAccount(body);
        onSaved(saved, false, account);
      } else {
        onSaved(await createStudent(body), false, null);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit student" : "Add student"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <label>First name<input name="firstName" value={form.firstName} onChange={set} /></label>
        <label>Last name<input name="lastName" value={form.lastName} onChange={set} /></label>
        <label>Gender
          <select name="gender" value={form.gender} onChange={set}>
            <option value="">Select</option><option>Male</option><option>Female</option>
          </select>
        </label>
        <label>Date of birth<input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={set} /></label>
        <label>Admission number
          <input name="admissionNumber" value={form.admissionNumber} onChange={set} disabled={isEdit} />
        </label>
        <label>Email
          <input type="email" name="email" value={form.email} onChange={set} disabled={isEdit} />
        </label>
        <label className="span2">Class
          <select name="classId" value={form.classId} onChange={set}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
          {classes.length === 0 && (<small className="hint">No classes yet. <Link to="/admin/classes">Create a class first</Link>, then come back.</small>)}
        </label>
        {!isEdit && (
          <label className="span2 check">
            <input type="checkbox" checked={createLogin} onChange={(e) => setCreateLogin(e.target.checked)} />
            Also create a login so this student can sign in (the email above is the login)
          </label>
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
