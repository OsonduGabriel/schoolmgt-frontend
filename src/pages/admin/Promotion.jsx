import { useCallback, useEffect, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getPromotion, promoteStudents, undoPromotion } from "../../api/promotionApi";
import { currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";

// The year that just ended: from September a new session has started, so it is the one before.
function endedSession(date = new Date()) {
  return currentSession(date.getMonth() >= 8 ? new Date(date.getFullYear(), 0, 1) : date);
}

export default function Promotion() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [toClassId, setToClassId] = useState("");
  const [session, setSession] = useState(endedSession());
  const [sheet, setSheet] = useState(null);
  const [actions, setActions] = useState({});
  const [confirm, setConfirm] = useState(null); // "promote" | "undo"
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  const ready = classId && isValidSession(session);
  const load = useCallback(async (live = () => true) => {
    setSheet(null);
    setActions({});
    if (!ready) return;
    try {
      const data = await getPromotion({ classId, session });
      if (live()) setSheet(data);
    } catch (e) {
      if (live()) setError(getErrorMessage(e));
    }
  }, [ready, classId, session]);

  useEffect(() => {
    let live = true;
    setError("");
    setNotice("");
    load(() => live);
    return () => { live = false; };
  }, [load]);

  const name = (id) => classLabel(classes.find((c) => c.id === id) || { name: "" });
  // Schools with a grading scheme follow the annual average; without one everyone starts as "moves up"
  const actionOf = (id) => actions[id] ?? (sheet?.graded ? sheet.students.find((s) => s.id === id)?.suggested ?? "" : "move");
  const undecided = (sheet?.students || []).filter((s) => actionOf(s.id) === "").length;
  const chosen = (sheet?.students || []).filter((s) => !["skip", ""].includes(actionOf(s.id))).map((s) => ({ studentId: s.id, action: actionOf(s.id) }));
  const moving = chosen.filter((c) => c.action === "move").length;
  const canPromote = undecided === 0 && chosen.length > 0 && (moving === 0 || toClassId);

  async function promote() {
    const result = await promoteStudents({ classId, session, toClassId: toClassId || undefined, students: chosen });
    setConfirm(null);
    await load();
    setNotice(`${result.moved} moved up, ${result.repeating} repeating.`);
  }

  async function undo() {
    const result = await undoPromotion({ classId, session });
    setConfirm(null);
    await load();
    setNotice(`${result.restored} put back.${result.leftAlone ? ` ${result.leftAlone} had been moved again and were left as they are.` : ""}`);
  }

  return (
    <div className="card pad">
      <div className="page-head"><h2>End-of-year promotion</h2></div>
      <p className="hint">Do this after the last term's report cards are complete. Past results and report cards stay with the class they belong to.</p>

      <div className="filters">
        <label>School year that ended
          <input value={session} onChange={(e) => setSession(e.target.value.trim())} placeholder="2025/2026"
            className={session && !isValidSession(session) ? "invalid" : ""} />
        </label>
        <label>Class
          <select value={classId} onChange={(e) => { setClassId(e.target.value); setToClassId(""); }}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <label>Moves up to
          <select value={toClassId} onChange={(e) => setToClassId(e.target.value)} disabled={!classId}>
            <option value="">Select class</option>
            {classes.filter((c) => c.id !== classId).map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {sheet?.recorded > 0 && (
        <div className="toolbar">
          <span className="hint">{sheet.recorded} student{sheet.recorded === 1 ? "" : "s"} of this class already dealt with for {session}.</span>
          <button className="btn btn--outline" onClick={() => setConfirm("undo")}>Undo</button>
        </div>
      )}

      {!ready ? <p className="state">Choose the school year and class.</p>
        : !sheet ? (!error && <p className="state">Loading...</p>)
        : sheet.students.length === 0 ? <p className="state">No students left to promote in this class for {session}.</p>
        : (
          <>
            <div className="table-wrap">
              <table className="table stack">
                <thead><tr><th>Student</th><th>Reg. no</th>{sheet.graded && <th>Annual average</th>}<th>Next year</th></tr></thead>
                <tbody>
                  {sheet.students.map((s) => (
                    <tr key={s.id}>
                      <td>{s.lastName} {s.firstName}</td>
                      <td data-label="Reg. no">{s.admissionNumber}</td>
                      {sheet.graded && <td data-label="Annual average">{s.annualAverage === null ? "-" : s.annualAverage.toFixed(2)}{s.granted ? " (promote anyway)" : ""}</td>}
                      <td data-label="Next year">
                        <select className="class-master" value={actionOf(s.id)} aria-label={`Next year for ${s.firstName} ${s.lastName}`}
                          onChange={(e) => setActions((a) => ({ ...a, [s.id]: e.target.value }))}>
                          {actionOf(s.id) === "" && <option value="">Choose</option>}
                          <option value="move">Moves up</option>
                          <option value="repeat">Repeats</option>
                          <option value="skip">Leave out (was not in this class that year)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="toolbar">
              <button className="btn btn--primary" disabled={!canPromote} onClick={() => setConfirm("promote")}>Promote</button>
              {undecided > 0 && <span className="hint">{undecided} with no marks, so no annual average: choose what happens to them.</span>}
              {moving > 0 && !toClassId && <span className="hint">Choose the class they move up to.</span>}
            </div>
          </>
        )}

      {confirm === "promote" && (
        <ConfirmModal title="Promote this class?" confirmLabel="Promote" onClose={() => setConfirm(null)} onConfirm={promote}>
          <p>{name(classId)}, {session}: {moving} move{moving === 1 ? "s" : ""} up{moving > 0 ? ` to ${name(toClassId)}` : ""}, {chosen.length - moving} repeat{chosen.length - moving === 1 ? "s" : ""}.</p>
        </ConfirmModal>
      )}
      {confirm === "undo" && (
        <ConfirmModal title="Undo this promotion?" confirmLabel="Undo" danger onClose={() => setConfirm(null)} onConfirm={undo}>
          <p>The students of {name(classId)} promoted for {session} go back to it.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
