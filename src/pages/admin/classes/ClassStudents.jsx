import { useEffect, useState } from "react";
import { getClassStudents, classLabel } from "../../../api/classApi";
import { getErrorMessage } from "../../../api/api";
import Modal from "../../../components/Modal";

// Read-only list of the students in one class.
export default function ClassStudents({ cls, onClose }) {
  const [students, setStudents] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getClassStudents(cls.id).then(setStudents).catch((e) => setError(getErrorMessage(e)));
  }, [cls.id]);

  return (
    <Modal title={`Students in ${classLabel(cls)}`} onClose={onClose}>
      {error ? (
        <p className="form-error" role="alert">{error}</p>
      ) : students === null ? (
        <p className="state">Loading students...</p>
      ) : students.length === 0 ? (
        <p className="state">No students in this class yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Admission No.</th></tr></thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id}><td>{i + 1}</td><td>{s.firstName} {s.lastName}</td><td>{s.admissionNumber}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="actions">
        <button className="btn btn--outline" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
