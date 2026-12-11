import { useCallback, useEffect, useMemo, useState } from "react";
import { getSubjects, deleteSubject } from "../../api/subjectApi";
import { getAssignments } from "../../api/assignmentApi";
import { teacherName } from "../../api/teacherApi";
import { classLabel } from "../../api/classApi";
import { getErrorMessage } from "../../api/api";
import SubjectForm from "./subjects/SubjectForm";
import ConfirmModal from "../../components/ConfirmModal";

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  // modal: null | { type: "add" | "edit" | "delete", subject? }
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, a] = await Promise.all([getSubjects(), getAssignments()]);
      setSubjects(s);
      setAssignments(a);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // subjectId -> [{ teacher, classes: [...] }]
  const taughtBy = useMemo(() => {
    const map = {};
    for (const a of assignments) {
      const teachers = (map[a.subjectId] ||= {});
      (teachers[a.teacherId] ||= { teacher: a.teacher, classes: [] }).classes.push(a.class);
    }
    return map;
  }, [assignments]);

  const visible = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return kw ? subjects.filter((s) => `${s.name} ${s.code}`.toLowerCase().includes(kw)) : subjects;
  }, [subjects, keyword]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 3500); };
  const close = () => setModal(null);

  function onSaved(saved, wasEdit) {
    setSubjects((list) => {
      const next = wasEdit ? list.map((s) => (s.id === saved.id ? { ...s, ...saved } : s)) : [...list, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
    close();
    flash(wasEdit ? "Subject updated." : "Subject added.");
  }

  async function confirmDelete() {
    await deleteSubject(modal.subject.id);
    setSubjects((list) => list.filter((s) => s.id !== modal.subject.id));
    setAssignments((list) => list.filter((a) => a.subjectId !== modal.subject.id));
    close();
    flash("Subject deleted.");
  }

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Subjects</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add subject</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by subject name or code" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? (
        <p className="state">Loading subjects...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={load}>Try again</button>
        </div>
      ) : visible.length === 0 ? (
        <p className="state">{keyword ? "No subjects match your search." : "No subjects yet. Add the first one."}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Subject</th><th>Code</th><th>Taught by</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((s) => {
                const teachers = Object.values(taughtBy[s.id] || {});
                return (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.code}</td>
                    <td>
                      {teachers.length === 0 ? <span className="muted-line">No teacher yet</span> : (
                        <div className="teach-summary">
                          {teachers.map((t) => (
                            <div key={t.teacher?.id}><strong>{teacherName(t.teacher)}:</strong> {t.classes.map(classLabel).join(", ")}</div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="row-actions">
                      <button onClick={() => setModal({ type: "edit", subject: s })}>Edit</button>
                      <button className="danger" onClick={() => setModal({ type: "delete", subject: s })}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal?.type === "add" && <SubjectForm onClose={close} onSaved={onSaved} />}
      {modal?.type === "edit" && <SubjectForm subject={modal.subject} onClose={close} onSaved={onSaved} />}
      {modal?.type === "delete" && (
        <ConfirmModal title="Delete subject" confirmLabel="Delete" danger onConfirm={confirmDelete} onClose={close}>
          <p>Delete <strong>{modal.subject.name}</strong>? Its teacher assignments are removed too. A subject that already has results cannot be deleted.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
