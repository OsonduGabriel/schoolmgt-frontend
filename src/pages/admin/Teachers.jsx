import { useCallback, useEffect, useMemo, useState } from "react";
import { getTeachers, deleteTeacher, teacherName } from "../../api/teacherApi";
import { getClasses, classLabel } from "../../api/classApi";
import { getSubjects } from "../../api/subjectApi";
import { getAssignments, groupBySubject } from "../../api/assignmentApi";
import { getErrorMessage } from "../../api/api";
import TeacherForm from "./teachers/TeacherForm";
import TeacherAssignments from "./teachers/TeacherAssignments";
import ConfirmModal from "../../components/ConfirmModal";
import CredentialsModal from "../../components/CredentialsModal";

const PAGE_SIZE = 10;
const MAX_GROUPS_SHOWN = 3;

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  // modal: null | { type: "add" | "edit" | "assign" | "delete" | "credentials", teacher? }
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [t, c, s, a] = await Promise.all([getTeachers(), getClasses(), getSubjects(), getAssignments()]);
      setTeachers(t);
      setClasses(c);
      setSubjects(s);
      setAssignments(a);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const reloadAssignments = useCallback(async () => setAssignments(await getAssignments()), []);

  const byTeacher = useMemo(() => {
    const map = {};
    assignments.forEach((a) => { (map[a.teacherId] ||= []).push(a); });
    return map;
  }, [assignments]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return teachers;
    return teachers.filter((t) =>
      `${teacherName(t)} ${t.staffId} ${t.department || ""} ${t.User?.email || ""}`.toLowerCase().includes(kw)
    );
  }, [teachers, keyword]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 3500); };
  const close = () => setModal(null);

  async function onSaved(saved, wasEdit, account) {
    if (wasEdit) {
      setTeachers((list) => list.map((t) => (t.id === saved.id ? { ...t, ...saved, User: t.User } : t)));
      close();
      flash("Teacher updated.");
      return;
    }
    await load(); // pick up the new teacher and any assignments created with it
    if (account?.temporaryPassword) {
      // the generated password exists only in this response: show it now
      setModal({ type: "credentials", teacher: saved, account });
      return;
    }
    close();
    flash("Teacher added.");
  }

  async function confirmDelete() {
    await deleteTeacher(modal.teacher.id);
    setTeachers((list) => list.filter((t) => t.id !== modal.teacher.id));
    setAssignments((list) => list.filter((a) => a.teacherId !== modal.teacher.id));
    close();
    flash("Teacher deleted.");
  }

  function summary(teacherId) {
    const groups = groupBySubject(byTeacher[teacherId] || []);
    if (groups.length === 0) return <span className="muted-line">Not assigned yet</span>;
    return (
      <div className="teach-summary">
        {groups.slice(0, MAX_GROUPS_SHOWN).map((g) => (
          <div key={g.subject?.id}><strong>{g.subject?.name}:</strong> {g.classes.map((c) => classLabel(c.class)).join(", ")}</div>
        ))}
        {groups.length > MAX_GROUPS_SHOWN && <div className="muted-line">+{groups.length - MAX_GROUPS_SHOWN} more subjects</div>}
      </div>
    );
  }

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Teachers</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add teacher</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by name, staff ID, department or email" value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(1); }} />
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? (
        <p className="state">Loading teachers...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={load}>Try again</button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="state">{keyword ? "No teachers match your search." : "No teachers yet. Add the first one."}</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Staff ID</th><th>Department</th><th>Teaches</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t.id}>
                    <td>{teacherName(t)}<div className="muted-line">{t.User?.email}</div></td>
                    <td>{t.staffId}</td>
                    <td>{t.department || "-"}</td>
                    <td>{summary(t.id)}</td>
                    <td className="row-actions">
                      <button onClick={() => setModal({ type: "assign", teacher: t })}>Assignments</button>
                      <button onClick={() => setModal({ type: "edit", teacher: t })}>Edit</button>
                      <button className="danger" onClick={() => setModal({ type: "delete", teacher: t })}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current} of {pages} ({filtered.length} teachers)</span>
            <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </>
      )}

      {modal?.type === "add" && <TeacherForm subjects={subjects} classes={classes} onClose={close} onSaved={onSaved} />}
      {modal?.type === "edit" && (
        <TeacherForm teacher={modal.teacher} subjects={subjects} classes={classes} onClose={close} onSaved={onSaved} />
      )}
      {modal?.type === "assign" && (
        <TeacherAssignments teacher={modal.teacher} subjects={subjects} classes={classes}
          assignments={byTeacher[modal.teacher.id] || []} onChanged={reloadAssignments} onClose={close} />
      )}
      {modal?.type === "credentials" && (
        <CredentialsModal title="Teacher added" name={teacherName(modal.teacher)}
          email={modal.account.email} password={modal.account.temporaryPassword}
          onClose={() => { close(); flash("Teacher login ready."); }} />
      )}
      {modal?.type === "delete" && (
        <ConfirmModal title="Delete teacher" confirmLabel="Delete" danger onConfirm={confirmDelete} onClose={close}>
          <p>Delete <strong>{teacherName(modal.teacher)}</strong>? Their login and all their subject and class assignments are removed. This cannot be undone.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
