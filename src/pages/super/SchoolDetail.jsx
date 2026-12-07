import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getSchool, suspendSchool, reactivateSchool, removeSchoolAdmin } from "../../api/superApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";
import CredentialsModal from "../../components/CredentialsModal";
import SchoolForm from "./SchoolForm";
import StatusBadge from "./StatusBadge";
import DeleteSchoolModal from "./DeleteSchoolModal";
import { AddAdminModal, ResetAdminPasswordModal } from "./AdminModals";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "-");

export default function SchoolDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setSchool(await getSchool(id));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(""), 4000); };
  const close = () => setModal(null);

  if (loading) return <div className="card pad"><p className="state">Loading school...</p></div>;
  if (error || !school) {
    return (
      <div className="card pad">
        <p className="state state--error" role="alert">{error || "School not found."}</p>
        <p className="state"><Link to="/super">Back to schools</Link></p>
      </div>
    );
  }

  const suspended = school.status === "suspended";

  async function toggleStatus() {
    if (suspended) await reactivateSchool(school.id); else await suspendSchool(school.id);
    close();
    flash(suspended ? "School reactivated." : "School suspended.");
    load();
  }

  function showCredentials(title, admin, password) {
    setModal({ type: "credentials", title, name: `${admin.firstName} ${admin.lastName}`, email: admin.email, password });
  }

  return (
    <div>
      <p className="crumbs"><Link to="/super">Schools</Link> / {school.name}</p>

      <div className="card pad">
        <div className="page-head">
          <div>
            <h2>{school.name} <StatusBadge status={school.status} /></h2>
            <p className="muted-line">
              Code {school.code}
              {school.email ? ` · ${school.email}` : ""}{school.phone ? ` · ${school.phone}` : ""}{school.address ? ` · ${school.address}` : ""}
            </p>
          </div>
          <div className="actions actions--row">
            <button className="btn btn--outline btn--sm" onClick={() => setModal({ type: "edit" })}>Edit</button>
            <button className={"btn btn--sm " + (suspended ? "btn--primary" : "btn--outline")} onClick={() => setModal({ type: "status" })}>
              {suspended ? "Reactivate" : "Suspend"}
            </button>
          </div>
        </div>

        {notice && <p className="notice" role="status">{notice}</p>}

        <div className="stat-grid">
          {[["Admins", school.counts.admins], ["Teachers", school.counts.teachers], ["Students", school.counts.students],
            ["Classes", school.counts.classes], ["Subjects", school.counts.subjects]].map(([label, n]) => (
            <div className="stat" key={label}><div className="stat__n">{n}</div><div className="stat__l">{label}</div></div>
          ))}
        </div>
      </div>

      <div className="card pad section">
        <div className="page-head">
          <h2>Admins</h2>
          <button className="btn btn--primary btn--sm" onClick={() => setModal({ type: "addAdmin" })}>Add admin</button>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Added</th><th>Actions</th></tr></thead>
            <tbody>
              {school.admins.map((a) => (
                <tr key={a.id}>
                  <td>{a.firstName} {a.lastName}</td>
                  <td>{a.email}</td>
                  <td>{fmt(a.createdAt)}</td>
                  <td className="row-actions">
                    <button onClick={() => setModal({ type: "reset", admin: a })}>Reset password</button>
                    <button className="danger" onClick={() => setModal({ type: "removeAdmin", admin: a })}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card pad section danger-zone">
        <h2>Delete school</h2>
        {suspended ? (
          <>
            <p>This permanently deletes the school and all of its data. It cannot be undone.</p>
            <button className="btn btn--danger" onClick={() => setModal({ type: "delete" })}>Delete school permanently</button>
          </>
        ) : (
          <p>To delete this school permanently, suspend it first.</p>
        )}
      </div>

      {modal?.type === "edit" && (
        <SchoolForm school={school} onClose={close}
          onSaved={() => { close(); flash("School updated."); load(); }} />
      )}
      {modal?.type === "status" && (
        <ConfirmModal title={suspended ? "Reactivate school" : "Suspend school"} confirmLabel={suspended ? "Reactivate" : "Suspend"}
          danger={!suspended} onConfirm={toggleStatus} onClose={close}>
          {suspended
            ? <p>Reactivate <strong>{school.name}</strong>? Its users will be able to log in again.</p>
            : <p>Suspend <strong>{school.name}</strong>? Everyone in this school is signed out immediately and cannot log in until you reactivate it. No data is deleted.</p>}
        </ConfirmModal>
      )}
      {modal?.type === "addAdmin" && (
        <AddAdminModal school={school} onClose={close}
          onSaved={({ user, temporaryPassword }) => {
            load();
            if (temporaryPassword) showCredentials(`Admin added to ${school.name}`, user, temporaryPassword);
            else { close(); flash("Admin added."); }
          }} />
      )}
      {modal?.type === "reset" && (
        <ResetAdminPasswordModal school={school} admin={modal.admin} onClose={close}
          onDone={({ temporaryPassword }) => {
            if (temporaryPassword) showCredentials("Password reset", modal.admin, temporaryPassword);
            else { close(); flash("Password reset."); }
          }} />
      )}
      {modal?.type === "removeAdmin" && (
        <ConfirmModal title="Remove admin" confirmLabel="Remove" danger onClose={close}
          onConfirm={async () => { await removeSchoolAdmin(school.id, modal.admin.id); close(); flash("Admin removed."); load(); }}>
          <p>Remove <strong>{modal.admin.firstName} {modal.admin.lastName}</strong> ({modal.admin.email})? They will no longer be able to log in. A school must always keep at least one admin.</p>
        </ConfirmModal>
      )}
      {modal?.type === "credentials" && (
        <CredentialsModal title={modal.title} name={modal.name} email={modal.email} password={modal.password}
          onClose={() => { close(); flash("Done."); }} />
      )}
      {modal?.type === "delete" && (
        <DeleteSchoolModal school={school} counts={school.counts} onClose={close}
          onDeleted={() => navigate("/super", { replace: true, state: { notice: `${school.name} was permanently deleted.` } })} />
      )}
    </div>
  );
}
