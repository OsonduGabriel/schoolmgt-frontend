import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getClasses, classLabel } from "../../api/classApi";
import { getClassSubjects, saveClassSubjects, copyClassSubjects } from "../../api/gradingApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";

// The subjects each class takes, with the coefficient and group of each (ARTS, SCIENCE, OTHER ...).
// The report card multiplies a subject's average by its coefficient and totals each group.

const GROUP_SUGGESTIONS = ["ARTS", "SCIENCE", "COMMERCIAL", "OTHER"];

const toRows = (subjects) =>
  subjects.map((s) => ({
    subjectId: s.subjectId, name: s.name, code: s.code, included: s.included,
    coefficient: String(s.coefficient ?? 1), groupName: s.groupName || "",
  }));

export default function ClassSubjects() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [rows, setRows] = useState(null);
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [copyFrom, setCopyFrom] = useState("");
  const [confirmCopy, setConfirmCopy] = useState(false);

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => classLabel(a).localeCompare(classLabel(b), undefined, { numeric: true })),
    [classes]
  );

  function show(data) {
    const list = toRows(data.subjects);
    setRows(list);
    setOriginal(JSON.stringify(list));
  }

  useEffect(() => {
    setRows(null);
    setNotice("");
    setCopyFrom("");
    if (!classId) return;
    let live = true;
    setLoading(true);
    setError("");
    getClassSubjects(classId)
      .then((d) => live && show(d))
      .catch((e) => live && setError(getErrorMessage(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [classId]);

  const dirty = rows !== null && JSON.stringify(rows) !== original;
  const included = rows ? rows.filter((r) => r.included) : [];
  const totalCoef = included.reduce((sum, r) => sum + (Number(r.coefficient) || 0), 0);
  const groups = useMemo(
    () => [...new Set([...GROUP_SUGGESTIONS, ...(rows || []).map((r) => r.groupName.trim().toUpperCase()).filter(Boolean)])],
    [rows]
  );

  const edit = (i, patch) => { setNotice(""); setError(""); setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r))); };

  // move a subject past the next included subject above or below it
  function move(i, step) {
    setNotice("");
    setRows((list) => {
      let j = i + step;
      while (j >= 0 && j < list.length && !list[j].included) j += step;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    setNotice("");
    for (const r of included) {
      const n = Number(r.coefficient);
      if (r.coefficient.trim() === "" || !Number.isFinite(n) || n <= 0 || n > 100) {
        return setError(`${r.name}: the coefficient must be a number above 0.`);
      }
    }
    setSaving(true);
    setError("");
    try {
      const data = await saveClassSubjects(classId, included.map((r, i) => ({
        subjectId: r.subjectId, coefficient: Number(r.coefficient), groupName: r.groupName.trim() || null, order: i + 1,
      })));
      show(data);
      setNotice("Subjects saved.");
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function doCopy() {
    show(await copyClassSubjects(classId, copyFrom));
    setConfirmCopy(false);
    setCopyFrom("");
    setNotice("Subjects copied from the other class.");
  }

  const others = sortedClasses.filter((c) => c.id !== classId);

  return (
    <div>
      <p className="muted-line">
        Choose the subjects a class takes and give each a coefficient. Classes can have different lists. Marks are entered under{" "}
        <Link to="/admin/results">Results</Link>.
      </p>
      <div className="filters">
        <label>Class
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Select class</option>
            {sortedClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        {rows && others.length > 0 && (
          <>
            <label>Copy the list of
              <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
                <option value="">Another class</option>
                {others.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
              </select>
            </label>
            <button className="btn btn--outline btn--sm filters__btn" disabled={!copyFrom} onClick={() => setConfirmCopy(true)}>Copy</button>
          </>
        )}
      </div>

      {!classId ? (
        <p className="state">{classes.length === 0 && !error ? "No classes yet. Create classes and subjects first." : "Choose a class to set its subjects and coefficients."}</p>
      ) : loading ? (
        <p className="state">Loading...</p>
      ) : rows && rows.length === 0 ? (
        <p className="state">There are no subjects yet. Add subjects first, then set them up for each class.</p>
      ) : rows ? (
        <>
          {notice && <p className="notice" role="status">{notice}</p>}
          <datalist id="group-suggestions">{groups.map((g) => <option key={g} value={g} />)}</datalist>
          <div className="table-wrap">
            <table className="table gs-table">
              <thead>
                <tr><th>Taken</th><th>Subject</th><th>Coefficient</th><th>Group</th><th>Order</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.subjectId} className={r.included ? "" : "is-off"}>
                    <td>
                      <input type="checkbox" checked={r.included} aria-label={`${r.name} is taken by this class`}
                        onChange={(e) => edit(i, { included: e.target.checked })} />
                    </td>
                    <td>{r.name} <span className="muted-line">{r.code}</span></td>
                    <td>
                      <input className="num" inputMode="decimal" value={r.coefficient} disabled={!r.included}
                        aria-label={`Coefficient of ${r.name}`} onChange={(e) => edit(i, { coefficient: e.target.value })} />
                    </td>
                    <td>
                      <input list="group-suggestions" value={r.groupName} disabled={!r.included} maxLength={60}
                        aria-label={`Group of ${r.name}`} onChange={(e) => edit(i, { groupName: e.target.value })} />
                    </td>
                    <td className="row-actions">
                      {r.included && (
                        <>
                          <button type="button" className="btn btn--outline btn--sm" onClick={() => move(i, -1)} aria-label={`Move ${r.name} up`}>Up</button>
                          <button type="button" className="btn btn--outline btn--sm" onClick={() => move(i, 1)} aria-label={`Move ${r.name} down`}>Down</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted-line">
            {included.length} {included.length === 1 ? "subject" : "subjects"}, total coefficient {Math.round(totalCoef * 100) / 100}
            {dirty ? ". You have unsaved changes." : "."}
          </p>
          <p className="form-error" role="alert">{error}</p>
          <div className="actions actions--start">
            <button className="btn btn--primary" onClick={save} disabled={saving || !dirty}>{saving ? "Saving..." : "Save subjects"}</button>
          </div>
        </>
      ) : (
        <p className="form-error" role="alert">{error}</p>
      )}

      {confirmCopy && (
        <ConfirmModal title="Copy subjects" confirmLabel="Copy" onConfirm={doCopy} onClose={() => setConfirmCopy(false)}>
          <p>Replace the subjects and coefficients of this class with those of{" "}
            <strong>{classLabel(classes.find((c) => c.id === copyFrom))}</strong>?</p>
        </ConfirmModal>
      )}
    </div>
  );
}
