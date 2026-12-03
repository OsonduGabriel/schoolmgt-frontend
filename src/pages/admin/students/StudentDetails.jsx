import { classLabel } from "../../../api/classApi";
import Modal from "./Modal";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "-");

export default function StudentDetails({ student, classObj, onClose }) {
  const rows = [
    ["Full name", `${student.firstName} ${student.lastName}`],
    ["Admission number", student.admissionNumber],
    ["Email", student.email],
    ["Gender", student.gender],
    ["Date of birth", fmt(student.dateOfBirth)],
    ["Class", classLabel(classObj)],
    ["Added", fmt(student.createdAt)],
  ];
  return (
    <Modal title="Student details" onClose={onClose}>
      <dl className="details">
        {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
      <div className="actions"><button className="btn btn--outline" onClick={onClose}>Close</button></div>
    </Modal>
  );
}
