import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getSchools, suspendSchool, reactivateSchool } from "../../api/superApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";
import CredentialsModal from "../../components/CredentialsModal";
import SchoolForm from "./SchoolForm";
import StatusBadge from "./StatusBadge";

export default function Schools() {
  const location = useLocation();
  const navigate = useNavigate();
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  // modal: null | { type: "add" } | { type: "status", school } | { type: "credentials", ... }
  const [modal, setModal] = useState(null);
  // A message passed from another page (e.g. after deleting a school)
  const [notice, setNotice] = useState(location.state?.notice || "");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSchools(await getSchools({ ...(search.trim() ? { search: search.trim() } : {}), ...(status ? { status } : {}) }));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  // Drop the one-time notice from the router state so a refresh does not show it again
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 4000); };
  const close = () => setModal(null);

  function onCreated({ school, admin }) {
    load();
    if (admin?.temporaryPassword) {
      setModal({
        type: "credentials",
        title: `Admin created for ${school.name}`,
        name: `${admin.user.firstName} ${admin.user.lastName}`,
        email: admin.user.email,
        password: admin.temporaryPassword,
      });
    } else {
      close();
      flash(`${school.name} was created.`);
    }
  }

  async function toggleStatus(school) {
    if (school.status === "active") await suspendSchool(school.id);
    else await reactivateSchool(school.id);
    close();
    flash(school.status === "active" ? `${school.name} was suspended.` : `${school.name} was reactivated.`);
    load();
  }

  return (
    <div className="card pad">
      <div className="page-head">
        <h2>Schools</h2>
        <button className="btn btn--primary" onClick={() => setModal({ type: "add" })}>Add school</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by school name or code" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? (
        <p className="state">Loading schools...</p>
      ) : error ? (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button className="btn btn--outline btn--sm" onClick={load}>Try again</button>
        </div>
      ) : schools.length === 0 ? (
        <p className="state">{search || status ? "No schools match your search." : "No schools yet. Add the first one."}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>School</th><th>Status</th><th>Admins</th><th>Teachers</th><th>Students</th><th>Classes</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {schools.map((s) => (
                <tr key={s.id}>
                  <td><Link to={`/super/schools/${s.id}`}><strong>{s.name}</strong></Link><div className="muted-line">{s.code}</div></td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>{s.counts.admins}</td>
                  <td>{s.counts.teachers}</td>
                  <td>{s.counts.students}</td>
                  <td>{s.counts.classes}</td>
                  <td className="row-actions">
                    <Link to={`/super/schools/${s.id}`}>Open</Link>
                    <button className={s.status === "active" ? "danger" : ""} onClick={() => setModal({ type: "status", school: s })}>
                      {s.status === "active" ? "Suspend" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal?.type === "add" && <SchoolForm onClose={close} onSaved={onCreated} />}
      {modal?.type === "credentials" && (
        <CredentialsModal title={modal.title} name={modal.name} email={modal.email} password={modal.password}
          onClose={() => { close(); flash("School created."); }} />
      )}
      {modal?.type === "status" && (
        <ConfirmModal
          title={modal.school.status === "active" ? "Suspend school" : "Reactivate school"}
          confirmLabel={modal.school.status === "active" ? "Suspend" : "Reactivate"}
          danger={modal.school.status === "active"}
          onConfirm={() => toggleStatus(modal.school)} onClose={close}>
          {modal.school.status === "active"
            ? <p>Suspend <strong>{modal.school.name}</strong>? Everyone in this school is signed out immediately and cannot log in until you reactivate it. No data is deleted.</p>
            : <p>Reactivate <strong>{modal.school.name}</strong>? Its users will be able to log in again.</p>}
        </ConfirmModal>
      )}
    </div>
  );
}
