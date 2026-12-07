import { useCallback, useEffect, useMemo, useState } from "react";
import { getStudents, searchStudents } from "../../api/studentApi";
import { getClasses, classLabel } from "../../api/classApi";
import { getErrorMessage } from "../../api/api";
import StudentForm from "./students/StudentForm";
import StudentDetails from "./students/StudentDetails";
import ConfirmDelete from "./students/ConfirmDelete";
import CredentialsModal from "../../components/CredentialsModal";

const PAGE_SIZE = 10;

export default function Students() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [page, setPage] = useState(1);
  // modal: null | { type: "add" | "edit" | "view" | "delete", student? }
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const classById = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);

  // Load classes once.
  useEffect(() => {
    getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e)));
  }, []);

  // Load students: all, or a name search (debounced).
  const load = useCallback(async (kw) => {
    setLoading(true);
    setError("");
    try {
      setStudents(kw.trim() ? await searchStudents(kw.trim()) : await getStudents());
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { load(keyword); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [keyword, load]);

  const filtered = useMemo(
    () => (classFilter ? students.filter((s) => s.classId === classFilter) : students),
    [students, classFilter]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 3500); };
  const close = () => setModal(null);

  function onSaved(saved, wasEdit, account) {
    setStudents((list) => wasEdit ? list.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...list]);
    if (account?.temporaryPassword) {
      // the generated password exists only in this response: show it now
      setModal({ type: "credentials", student: saved, account, title: "Student added" });
      return;
    }
    close();
    flash(wasEdit ? "Student updated." : "Student added.");
  }

  // "Create login" from the details dialog, for a student that has no login yet
  function onAccountCreated({ student, account }) {
    setStudents((list) => list.map((s) => (s.id === student.id ? student : s)));
    setModal({ type: "credentials", student, account, title: "Login created" });
  }
  function onDeleted(id) {
    setStudents((list) => list.filter((s) => s.id !== id));
    close();
    flash("Student deleted.");
  }

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Students</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add student</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by first or last name" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
        <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}>
          <option value="">All classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
        </select>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? (
        <p className="state">Loading students...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={() => load(keyword)}>Try again</button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="state">{keyword || classFilter ? "No students match your search." : "No students yet. Add the first one."}</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Admission No.</th><th>Class</th><th>Gender</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.id}>
                    <td>{s.firstName} {s.lastName}</td>
                    <td>{s.admissionNumber}</td>
                    <td>{classLabel(classById[s.classId])}</td>
                    <td>{s.gender}</td>
                    <td className="row-actions">
                      <button onClick={() => setModal({ type: "view", student: s })}>View</button>
                      <button onClick={() => setModal({ type: "edit", student: s })}>Edit</button>
                      <button className="danger" onClick={() => setModal({ type: "delete", student: s })}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current} of {pages} ({filtered.length} students)</span>
            <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </>
      )}

      {modal?.type === "add" && <StudentForm classes={classes} onClose={close} onSaved={onSaved} />}
      {modal?.type === "edit" && <StudentForm student={modal.student} classes={classes} onClose={close} onSaved={onSaved} />}
      {modal?.type === "view" && (
        <StudentDetails student={modal.student} classObj={classById[modal.student.classId]} onClose={close}
          onAccountCreated={onAccountCreated} />
      )}
      {modal?.type === "credentials" && (
        <CredentialsModal title={modal.title} name={`${modal.student.firstName} ${modal.student.lastName}`}
          email={modal.account.email} password={modal.account.temporaryPassword}
          onClose={() => { close(); flash("Student login ready."); }} />
      )}
      {modal?.type === "delete" && <ConfirmDelete student={modal.student} onClose={close} onDeleted={onDeleted} />}
    </div>
  );
}
