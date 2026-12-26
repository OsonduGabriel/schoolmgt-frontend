import { useCallback, useEffect, useState } from "react";
import { classLabel } from "../../api/classApi";
import { getConductClasses, getConduct, saveConduct } from "../../api/conductApi";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TermSession from "./TermSession";

const FIELDS = [
  { key: "punishment", label: "Punishment", text: true },
  { key: "absences", label: "Times absent", whole: true },
  { key: "lateness", label: "Lateness (hours)" },
  { key: "suspension", label: "Suspension (days)" },
  { key: "dismissal", label: "Dismissal", text: true },
];

const granted = (v) => (v ? "yes" : "");
const toText = (v) => (v === null || v === undefined ? "" : String(v));
const invalid = (field, value) => !field.text && value.trim() !== ""
  && !(Number(value) >= 0 && Number(value) <= 10000 && (!field.whole || Number.isInteger(Number(value))));

// Discipline and attendance for the report cards of one class. The server lists only the
// classes this person may use: all for an admin, their own for a class master.
export default function ConductEntry() {
  const [classes, setClasses] = useState(null);
  const [classId, setClassId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [rows, setRows] = useState(null); // [{ student, values, saved }]
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getConductClasses()
      .then((list) => {
        setClasses(list);
        if (list.length === 1) setClassId(list[0].id);
      })
      .catch((e) => { setClasses([]); setError(getErrorMessage(e)); });
  }, []);

  const ready = classId && isValidSession(session);

  // a slow answer for an earlier class or term must never fill the table
  useEffect(() => {
    let live = true;
    setRows(null);
    setNotice("");
    setError("");
    if (!ready) return undefined;
    setLoading(true);
    getConduct({ classId, term, session })
      .then((sheet) => {
        if (!live) return;
        setRows(sheet.rows.map((r) => {
          const values = Object.fromEntries(FIELDS.map((f) => [f.key, toText(r[f.key])]));
          if (sheet.annual) values.promotionGranted = granted(r.promotionGranted);
          return { student: r.student, values, saved: values, annual: sheet.annual, annualAverage: r.annualAverage, passed: r.passed };
        }));
      })
      .catch((e) => live && setError(getErrorMessage(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [ready, classId, term, session]);

  const isDirty = useCallback((r) => Object.keys(r.values).some((k) => r.values[k] !== r.saved[k]), []);
  const dirty = rows ? rows.filter(isDirty) : [];
  const hasInvalid = dirty.some((r) => FIELDS.some((f) => invalid(f, r.values[f.key])));

  function edit(studentId, key, value) {
    setNotice("");
    setRows((list) => list.map((r) => (r.student.id === studentId ? { ...r, values: { ...r.values, [key]: value } } : r)));
  }

  // End of term: everyone starts as present (0), then only the absent students need a number.
  // Numbers already entered are kept.
  const unmarked = rows ? rows.filter((r) => r.values.absences.trim() === "").length : 0;

  function markAllPresent() {
    setNotice("");
    setRows((list) => list.map((r) => (r.values.absences.trim() === "" ? { ...r, values: { ...r.values, absences: "0" } } : r)));
  }

  async function save() {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await saveConduct({
        classId, term, session,
        records: dirty.map((r) => {
          const { promotionGranted, ...figures } = r.values;
          return { studentId: r.student.id, ...figures, ...(r.annual ? { promotionGranted: promotionGranted === "yes" } : {}) };
        }),
      });
      const sent = new Map(dirty.map((r) => [r.student.id, r.values]));
      setRows((list) => list && list.map((r) => (sent.has(r.student.id) ? { ...r, saved: sent.get(r.student.id) } : r)));
      setNotice(`Saved ${dirty.length} student${dirty.length === 1 ? "" : "s"}.`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (classes === null) return <p className="state">Loading...</p>;
  if (classes.length === 0) {
    return error
      ? <p className="form-error" role="alert">{error}</p>
      : <p className="state">There is no class here for you. Only the class master (assigned by the admin under Classes) or an admin can enter discipline and attendance.</p>;
  }

  return (
    <div>
      <div className="filters no-print">
        <label>Class
          <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={saving}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {loading ? <p className="state">Loading...</p>
        : rows === null ? (!error && <p className="state">Choose a class, term and session.</p>)
        : rows.length === 0 ? <p className="state">This class has no students.</p>
        : (
          <>
            <p className="hint">
              These are printed on each report card. A box left empty stays blank on the card; type 0 to print 0.
              {dirty.length > 0 && <strong> {dirty.length} unsaved</strong>}
            </p>
            <div className="toolbar">
              <button className="btn btn--outline" onClick={markAllPresent} disabled={saving || unmarked === 0}>Mark all present</button>
              <span className="hint">Then change 0 to the number of times a student was absent, and save.</span>
            </div>
            {rows[0].annual && (
              <p className="hint">
                Promote anyway only affects the Promotion page. The card still shows FAILED, so write “promoted on trial” on it by hand.
              </p>
            )}
            <div className="table-wrap">
              <table className="table stack conduct-table">
                <thead>
                  <tr><th>Student</th>{FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}{rows[0].annual && <><th>Annual average</th><th>Promote anyway</th></>}</tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.student.id}>
                      <td>{r.student.lastName} {r.student.firstName}<div className="muted-line">{r.student.admissionNumber}</div></td>
                      {FIELDS.map((f) => (
                        <td key={f.key} data-label={f.label}>
                          <input
                            className={(f.text ? "is-text" : "is-number") + (invalid(f, r.values[f.key]) ? " invalid" : "")}
                            inputMode={f.text ? "text" : "decimal"} maxLength={f.text ? 100 : 7}
                            value={r.values[f.key]} disabled={saving}
                            aria-label={`${f.label} for ${r.student.firstName} ${r.student.lastName}`}
                            onChange={(e) => edit(r.student.id, f.key, e.target.value)} />
                        </td>
                      ))}
                      {r.annual && (
                        <>
                          <td data-label="Annual average">{r.annualAverage === null ? "-" : r.annualAverage.toFixed(2)}</td>
                          <td data-label="Promote anyway">
                            {r.passed === true ? <span className="muted-line">Passed</span> : (
                              <input type="checkbox" checked={r.values.promotionGranted === "yes"} disabled={saving}
                                aria-label={`Promote ${r.student.firstName} ${r.student.lastName} anyway`}
                                onChange={(e) => edit(r.student.id, "promotionGranted", granted(e.target.checked))} />
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasInvalid && <p className="form-error" role="alert">Times absent must be a whole number. Lateness and suspension must be numbers, 0 or more.</p>}
            <div className="toolbar">
              <button className="btn btn--primary" onClick={save} disabled={saving || dirty.length === 0 || hasInvalid}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </>
        )}
    </div>
  );
}
