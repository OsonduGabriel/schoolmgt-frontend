import { useCallback, useEffect, useState } from "react";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getTermDetail, saveTermDetail, MAX_PLACE } from "../../api/termDetailApi";
import { getErrorMessage } from "../../api/api";
import useScheme from "../../hooks/useScheme";
import TermSession from "./TermSession";

const EMPTY = { issuedAt: "", issuedOn: "", resumesOn: "" };
const fromServer = (d) => ({ issuedAt: d.issuedAt || "", issuedOn: d.issuedOn || "", resumesOn: d.resumesOn || "" });

// Admin: the details printed on every report card of one term ("Done in <town>, on <date>" and
// "School resumes on <date>"). Enter them once; every card of that term and session shows them.
export default function TermDetails() {
  const { scheme } = useScheme();
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const valid = isValidSession(session);
  const changed = JSON.stringify(form) !== JSON.stringify(saved);

  const load = useCallback(async () => {
    if (!valid) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const d = fromServer(await getTermDetail({ term, session }));
      setForm(d);
      setSaved(d);
    } catch (e) {
      setForm(EMPTY);
      setSaved(EMPTY);
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [term, session, valid]);

  useEffect(() => { load(); }, [load]);

  const set = (field) => (e) => { setForm((f) => ({ ...f, [field]: e.target.value })); setNotice(""); };

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const d = fromServer(await saveTermDetail({
        term, session,
        issuedAt: form.issuedAt.trim() || null,
        issuedOn: form.issuedOn || null,
        resumesOn: form.resumesOn || null,
      }));
      setForm(d);
      setSaved(d);
      setNotice(`Saved for ${term}, ${session}. Every report card of this term now shows these details.`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="filters no-print">
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
      </div>

      {scheme === null && (
        <p className="notice notice--warn" role="status">
          These details are printed on report cards drawn from the grading scheme. Set one up under Grading to use them.
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? <p className="state">Loading...</p> : valid && (
        <div className="form-grid" style={{ maxWidth: 640 }}>
          <label className="span2">Done in (town or place)
            <input value={form.issuedAt} onChange={set("issuedAt")} maxLength={MAX_PLACE} placeholder="Mutengene" />
          </label>
          <label>Date issued
            <input type="date" value={form.issuedOn} onChange={set("issuedOn")} />
          </label>
          <label>School resumes on
            <input type="date" value={form.resumesOn} onChange={set("resumesOn")} />
          </label>
          <p className="hint span2">
            Printed on every report card of {term}, {session}. Leave the place empty to print "Issued on ..." only. If no date
            issued is saved, each card shows the date it is printed.
          </p>
          <div className="span2">
            <button className="btn btn--primary" onClick={save} disabled={!changed || saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
