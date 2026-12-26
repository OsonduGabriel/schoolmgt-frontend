import { useCallback, useEffect, useMemo, useState } from "react";
import { getClasses, deleteClass, classLabel, setClassMaster } from "../../api/classApi";
import { getStudents } from "../../api/studentApi";
import { getTeachers, teacherName } from "../../api/teacherApi";
import { getErrorMessage } from "../../api/api";
import ClassForm from "./classes/ClassForm";
import ClassStudents from "./classes/ClassStudents";
import ConfirmModal from "../../components/ConfirmModal";

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [savingMaster, setSavingMaster] = useState("");
  const [masterError, setMasterError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  // modal: null | { type: "add" | "edit" | "students" | "delete", cls? }
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cls, stu, tea] = await Promise.all([getClasses(), getStudents(), getTeachers()]);
      setClasses(cls);
      setTeachers(tea);
      setStudents(stu);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const map = {};
    students.forEach((s) => { if (s.classId) map[s.classId] = (map[s.classId] || 0) + 1; });
    return map;
  }, [students]);

  const visible = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return kw ? classes.filter((c) => classLabel(c).toLowerCase().includes(kw)) : classes;
  }, [classes, keyword]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 3500); };
  const close = () => setModal(null);

  async function chooseMaster(cls, teacherId) {
    setSavingMaster(cls.id);
    setMasterError("");
    try {
      const saved = await setClassMaster(cls.id, teacherId || null);
      setClasses((list) => list.map((c) => (c.id === saved.id ? saved : c)));
      flash(teacherId ? `Class master of ${classLabel(cls)} saved.` : `${classLabel(cls)} has no class master now.`);
    } catch (e) {
      setMasterError(getErrorMessage(e));
    } finally {
      setSavingMaster("");
    }
  }

  function onSaved(saved, wasEdit) {
    setClasses((list) => {
      const next = wasEdit ? list.map((c) => (c.id === saved.id ? { ...c, ...saved } : c)) : [...list, saved];
      return next.sort((a, b) => classLabel(a).localeCompare(classLabel(b), undefined, { numeric: true }));
    });
    close();
    flash(wasEdit ? "Class updated." : "Class added.");
  }

  async function confirmDelete() {
    await deleteClass(modal.cls.id);
    setClasses((list) => list.filter((c) => c.id !== modal.cls.id));
    close();
    flash("Class deleted.");
  }

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Classes</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add class</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by class name or arm" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {masterError && <p className="form-error" role="alert">{masterError}</p>}

      {loading ? (
        <p className="state">Loading classes...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={load}>Try again</button>
        </div>
      ) : visible.length === 0 ? (
        <p className="state">{keyword ? "No classes match your search." : "No classes yet. Add the first one so you can assign students to it."}</p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
            <thead>
              <tr><th>Class</th><th>Class master</th><th>Students</th><th>Capacity</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visible.map((c) => {
                const count = counts[c.id] || 0;
                const full = c.capacity && count >= c.capacity;
                return (
                  <tr key={c.id}>
                    <td>{classLabel(c)}</td>
                    <td data-label="Class master">
                      <select className="class-master" value={c.classMasterId || ""} disabled={savingMaster === c.id}
                        aria-label={`Class master of ${classLabel(c)}`}
                        onChange={(e) => chooseMaster(c, e.target.value)}>
                        <option value="">Not assigned</option>
                        {teachers.map((t) => <option key={t.id} value={t.id}>{teacherName(t)}</option>)}
                      </select>
                    </td>
                    <td data-label="Students">{count}{full ? " (full)" : ""}</td>
                    <td data-label="Capacity">{c.capacity ?? "-"}</td>
                    <td className="row-actions">
                      <button onClick={() => setModal({ type: "students", cls: c })}>Students</button>
                      <button onClick={() => setModal({ type: "edit", cls: c })}>Edit</button>
                      <button className="danger" onClick={() => setModal({ type: "delete", cls: c })}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal?.type === "add" && <ClassForm onClose={close} onSaved={onSaved} />}
      {modal?.type === "edit" && <ClassForm cls={modal.cls} onClose={close} onSaved={onSaved} />}
      {modal?.type === "students" && <ClassStudents cls={modal.cls} onClose={close} />}
      {modal?.type === "delete" && (
        <ConfirmModal title="Delete class" confirmLabel="Delete" danger onConfirm={confirmDelete} onClose={close}>
          <p>Delete <strong>{classLabel(modal.cls)}</strong>? A class that still has students cannot be deleted: move them to another class first.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
