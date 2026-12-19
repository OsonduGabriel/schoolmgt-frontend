import { useCallback, useEffect, useState } from "react";
import { getScheme, saveScheme, getPresets, applyPreset, TERMS } from "../../api/gradingApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";
import BandsEditor, { bandsToForm, bandsFromForm } from "./BandsEditor";

// How the school grades: the assessments of each term (SEQ1, SEQ2 ... or CA and Exam), how they are
// combined, the pass marks and the remark bands. The server does all the calculating; this page only
// edits the rules.

const PRESET_TEXT = {
  frankvic: "Two sequences per term, each out of 20. The two are averaged, then multiplied by the subject's coefficient. Remarks CVWA to CNA, as on the Frankvic report card.",
  ca_exam: "Continuous assessment out of 40 plus the exam out of 60, graded A to F. This is how marks were entered before grading schemes.",
};

const METHOD_TEXT = {
  average: "Average: each score is scaled to the overall maximum, then the scores are averaged (a missing score is skipped, not counted as 0).",
  sum: "Sum: the scores are added up and the subject maximum is the sum of the assessment maximums.",
};

const text = (n) => (n === null || n === undefined ? "" : String(n));

function toForm(s) {
  return {
    name: s.name,
    combineMethod: s.combineMethod,
    overallMax: text(s.overallMax),
    passMark: text(s.passMark),
    subjectPassMark: text(s.subjectPassMark),
    honourRollMin: text(s.honourRollMin),
    assessments: [...s.assessments]
      .sort((a, b) => a.order - b.order)
      .map((a) => ({ key: a.key, label: a.label, maxScore: text(a.maxScore), term: a.term || "", saved: true })),
    subjectBands: bandsToForm(s.subjectBands),
    rules: (s.subjectBandRules || []).map((r) => ({
      minCoefficient: text(r.minCoefficient), maxCoefficient: text(r.maxCoefficient), bands: bandsToForm(r.bands),
    })),
    overallBands: bandsToForm(s.overallBands),
  };
}

const isNumber = (v) => String(v).trim() !== "" && Number.isFinite(Number(v));

// -> { body } or { problem }
function toBody(f) {
  if (!f.name.trim()) return { problem: "Give the scheme a name." };
  if (!isNumber(f.overallMax) || Number(f.overallMax) <= 0) return { problem: "The overall maximum must be a number above 0." };
  if (!isNumber(f.passMark) || Number(f.passMark) < 0) return { problem: "Enter the average needed to pass the term." };
  if (!isNumber(f.subjectPassMark) || Number(f.subjectPassMark) < 0) return { problem: "Enter the mark needed to pass a subject." };
  if (f.honourRollMin.trim() !== "" && (!isNumber(f.honourRollMin) || Number(f.honourRollMin) < 0)) {
    return { problem: "The honour roll average must be a number, or empty for no honour roll." };
  }

  if (f.assessments.length === 0) return { problem: "Add at least one assessment." };
  const keys = new Set();
  for (const a of f.assessments) {
    if (!/^[A-Za-z0-9_]{1,20}$/.test(a.key.trim())) return { problem: "An assessment key uses letters, digits or _ (up to 20), for example SEQ1." };
    const k = a.key.trim().toUpperCase();
    if (keys.has(k)) return { problem: `${k} is used twice. Every assessment needs its own key.` };
    keys.add(k);
    if (!a.label.trim()) return { problem: `${k} needs a label.` };
    if (!isNumber(a.maxScore) || Number(a.maxScore) <= 0) return { problem: `${k} needs a maximum above 0.` };
  }

  const subject = bandsFromForm(f.subjectBands, "Subject remarks");
  if (subject.problem) return subject;
  const overall = bandsFromForm(f.overallBands, "Overall appreciation");
  if (overall.problem) return overall;

  const rules = [];
  for (const [i, r] of f.rules.entries()) {
    const where = `Coefficient rule ${i + 1}`;
    const min = r.minCoefficient.trim();
    const max = r.maxCoefficient.trim();
    if (min === "" && max === "") return { problem: `${where}: enter a smallest or a largest coefficient (or both).` };
    if ((min !== "" && (!isNumber(min) || Number(min) <= 0)) || (max !== "" && (!isNumber(max) || Number(max) <= 0))) {
      return { problem: `${where}: coefficients must be numbers above 0.` };
    }
    if (min !== "" && max !== "" && Number(min) > Number(max)) return { problem: `${where}: the smallest coefficient is above the largest.` };
    const bands = bandsFromForm(r.bands, where);
    if (bands.problem) return bands;
    rules.push({ minCoefficient: min === "" ? null : Number(min), maxCoefficient: max === "" ? null : Number(max), bands: bands.bands });
  }

  return {
    body: {
      name: f.name.trim(),
      combineMethod: f.combineMethod,
      overallMax: Number(f.overallMax),
      passMark: Number(f.passMark),
      subjectPassMark: Number(f.subjectPassMark),
      honourRollMin: f.honourRollMin.trim() === "" ? null : Number(f.honourRollMin),
      subjectBands: subject.bands,
      subjectBandRules: rules,
      overallBands: overall.bands,
      assessments: f.assessments.map((a, i) => ({
        key: a.key.trim().toUpperCase(), label: a.label.trim(), maxScore: Number(a.maxScore), term: a.term || null, order: i + 1,
      })),
    },
  };
}

// What each term is made of, in words, so the admin can check it adds up
function termSummary(f) {
  return TERMS.map((term) => {
    const list = f.assessments.filter((a) => a.key.trim() && (!a.term || a.term === term));
    if (list.length === 0) return { term, line: "No assessment: marks cannot be entered for this term." };
    const names = list.map((a) => `${a.key.trim().toUpperCase()} /${a.maxScore || "?"}`);
    if (f.combineMethod === "sum") {
      const total = list.reduce((sum, a) => sum + (Number(a.maxScore) || 0), 0);
      return { term, line: `${names.join(" + ")} = ${total}` };
    }
    return { term, line: `${names.join(" and ")}, averaged out of ${f.overallMax || "?"}` };
  });
}

export default function SchemeSettings() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [presets, setPresets] = useState([]);
  const [hasScheme, setHasScheme] = useState(false);
  const [form, setForm] = useState(null);
  const [savedMethod, setSavedMethod] = useState("average");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(null); // preset waiting for confirmation

  const show = useCallback((scheme) => {
    setHasScheme(!!scheme);
    setForm(scheme ? toForm(scheme) : null);
    setSavedMethod(scheme ? scheme.combineMethod : "average");
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [scheme, list] = await Promise.all([getScheme(), getPresets()]);
        if (!live) return;
        setPresets(list);
        show(scheme);
      } catch (e) {
        if (live) setLoadError(getErrorMessage(e));
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, [show]);

  const edit = (patch) => { setNotice(""); setError(""); setForm((f) => ({ ...f, ...patch })); };

  function editAssessment(i, patch) {
    edit({ assessments: form.assessments.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  }
  function moveAssessment(i, step) {
    const j = i + step;
    if (j < 0 || j >= form.assessments.length) return;
    const list = [...form.assessments];
    [list[i], list[j]] = [list[j], list[i]];
    edit({ assessments: list });
  }
  const removeAssessment = (i) => edit({ assessments: form.assessments.filter((_, j) => j !== i) });
  const addAssessment = () => edit({
    assessments: [...form.assessments, { key: "", label: "", maxScore: form.assessments.at(-1)?.maxScore || "20", term: "", saved: false }],
  });

  function editRule(i, patch) { edit({ rules: form.rules.map((r, j) => (j === i ? { ...r, ...patch } : r)) }); }
  const removeRule = (i) => edit({ rules: form.rules.filter((_, j) => j !== i) });
  const addRule = () => edit({
    rules: [...form.rules, { minCoefficient: "", maxCoefficient: "", bands: form.subjectBands.map((b) => ({ ...b })) }],
  });

  async function save() {
    setNotice("");
    const { body, problem } = toBody(form);
    if (problem) return setError(problem);
    setSaving(true);
    setError("");
    try {
      show(await saveScheme(body));
      setNotice("Grading scheme saved.");
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function confirmPreset() {
    show(await applyPreset(pending.id));
    setPending(null);
    setError("");
    setNotice(`The "${pending.name}" scheme is now in use. Review it below, then set coefficients for each class.`);
  }

  if (loading) return <p className="state">Loading...</p>;
  if (loadError) return <p className="form-error" role="alert">{loadError}</p>;

  const presetCards = (
    <div className="preset-grid">
      {presets.map((p) => (
        <div className="preset" key={p.id}>
          <h4>{p.name}</h4>
          <p>{PRESET_TEXT[p.id] || ""}</p>
          <button className="btn btn--primary btn--sm" onClick={() => setPending(p)}>
            {hasScheme ? "Replace with this" : "Use this scheme"}
          </button>
        </div>
      ))}
    </div>
  );

  const confirm = pending && (
    <ConfirmModal title="Replace the grading scheme" confirmLabel="Replace" onConfirm={confirmPreset} onClose={() => setPending(null)}>
      <p>Replace the current rules with <strong>{pending.name}</strong>? Marks already saved are kept, but a scheme that no longer has an assessment with saved marks is refused.</p>
    </ConfirmModal>
  );

  if (!hasScheme) {
    return (
      <div>
        <p className="muted-line">Choose how your school grades. You can change every rule afterwards.</p>
        {notice && <p className="notice" role="status">{notice}</p>}
        {presetCards}
        {confirm}
      </div>
    );
  }

  const sum = form.combineMethod === "sum";

  return (
    <div className="gs">
      {notice && <p className="notice" role="status">{notice}</p>}

      <section className="gs-section">
        <h3>Basics</h3>
        <div className="form-grid">
          <label className="span2">Scheme name
            <input value={form.name} maxLength={100} onChange={(e) => edit({ name: e.target.value })} />
          </label>
          <label>How are the assessments combined?
            <select value={form.combineMethod} onChange={(e) => edit({ combineMethod: e.target.value })}>
              <option value="average">Average</option>
              <option value="sum">Sum</option>
            </select>
          </label>
          {!sum && (
            <label>Overall maximum (average out of)
              <input className="num" inputMode="decimal" value={form.overallMax} onChange={(e) => edit({ overallMax: e.target.value })} />
            </label>
          )}
          <p className="hint span2">{METHOD_TEXT[form.combineMethod]}</p>
          {form.combineMethod !== savedMethod && (
            <p className="notice notice--warn span2" role="status">
              Changing the method changes every calculated total, average and position for marks that are already saved.
            </p>
          )}
          <label>Subject pass mark{sum ? "" : ` (out of ${form.overallMax || "?"})`}
            <input className="num" inputMode="decimal" value={form.subjectPassMark} onChange={(e) => edit({ subjectPassMark: e.target.value })} />
          </label>
          <label>Term pass mark (average)
            <input className="num" inputMode="decimal" value={form.passMark} onChange={(e) => edit({ passMark: e.target.value })} />
          </label>
          <label>Honour roll from average
            <input className="num" inputMode="decimal" value={form.honourRollMin} placeholder="No honour roll"
              onChange={(e) => edit({ honourRollMin: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="gs-section">
        <h3>Assessments</h3>
        <p className="muted-line">
          The columns of the marks sheet. Leave the term on &quot;Every term&quot; for tests that count all year, or set the term a
          sequence belongs to (for example SEQ1 and SEQ2 in First Term).
        </p>
        <div className="table-wrap">
          <table className="table gs-table">
            <thead>
              <tr><th>Key</th><th>Label</th><th>Out of</th><th>Term</th><th>Order</th><th /></tr>
            </thead>
            <tbody>
              {form.assessments.map((a, i) => (
                <tr key={i}>
                  <td>
                    {a.saved ? <strong>{a.key}</strong>
                      : <input className="num" value={a.key} maxLength={20} aria-label={`Key of assessment ${i + 1}`}
                          onChange={(e) => editAssessment(i, { key: e.target.value })} />}
                  </td>
                  <td><input value={a.label} maxLength={60} aria-label={`Label of ${a.key || `assessment ${i + 1}`}`}
                    onChange={(e) => editAssessment(i, { label: e.target.value })} /></td>
                  <td><input className="num" inputMode="decimal" value={a.maxScore} aria-label={`Maximum of ${a.key || `assessment ${i + 1}`}`}
                    onChange={(e) => editAssessment(i, { maxScore: e.target.value })} /></td>
                  <td>
                    <select value={a.term} aria-label={`Term of ${a.key || `assessment ${i + 1}`}`} onChange={(e) => editAssessment(i, { term: e.target.value })}>
                      <option value="">Every term</option>
                      {TERMS.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </td>
                  <td className="row-actions">
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => moveAssessment(i, -1)} disabled={i === 0}
                      aria-label={`Move ${a.key || "assessment"} up`}>Up</button>
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => moveAssessment(i, 1)} disabled={i === form.assessments.length - 1}
                      aria-label={`Move ${a.key || "assessment"} down`}>Down</button>
                  </td>
                  <td><button type="button" className="btn btn--outline btn--sm" onClick={() => removeAssessment(i)}
                    aria-label={`Remove ${a.key || `assessment ${i + 1}`}`}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="actions actions--start">
          <button type="button" className="btn btn--outline btn--sm" onClick={addAssessment}>Add assessment</button>
        </div>
        <ul className="gs-terms">
          {termSummary(form).map((t) => <li key={t.term}><strong>{t.term}:</strong> {t.line}</li>)}
        </ul>
      </section>

      <section className="gs-section">
        <h3>Subject remarks</h3>
        <p className="muted-line">The remark printed beside each subject, from the percentage of the subject maximum. Highest first.</p>
        <BandsEditor name="Subject remark" bands={form.subjectBands} onChange={(subjectBands) => edit({ subjectBands })} />

        <h4>Different bands for some coefficients</h4>
        <p className="muted-line">
          Some schools ask for more in lighter subjects. A rule replaces the bands above for subjects whose coefficient is in its range.
          The first matching rule is used; subjects that match no rule use the bands above.
        </p>
        {form.rules.map((r, i) => (
          <div className="rule" key={i}>
            <div className="rule__head">
              <label>Coefficient from
                <input className="num" inputMode="decimal" value={r.minCoefficient} placeholder="any"
                  aria-label={`Rule ${i + 1} smallest coefficient`} onChange={(e) => editRule(i, { minCoefficient: e.target.value })} />
              </label>
              <label>to
                <input className="num" inputMode="decimal" value={r.maxCoefficient} placeholder="any"
                  aria-label={`Rule ${i + 1} largest coefficient`} onChange={(e) => editRule(i, { maxCoefficient: e.target.value })} />
              </label>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => removeRule(i)} aria-label={`Remove rule ${i + 1}`}>Remove rule</button>
            </div>
            <BandsEditor name={`Rule ${i + 1}`} bands={r.bands} onChange={(bands) => editRule(i, { bands })} />
          </div>
        ))}
        <div className="actions actions--start">
          <button type="button" className="btn btn--outline btn--sm" onClick={addRule}>Add coefficient rule</button>
        </div>
      </section>

      <section className="gs-section">
        <h3>Overall appreciation</h3>
        <p className="muted-line">The word for the term average, from its percentage of the maximum (for example 90% of 20 is 18). Highest first.</p>
        <BandsEditor name="Appreciation" bands={form.overallBands} onChange={(overallBands) => edit({ overallBands })} />
      </section>

      <p className="form-error" role="alert">{error}</p>
      <div className="actions actions--start">
        <button className="btn btn--primary" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save grading scheme"}</button>
      </div>

      <section className="gs-section">
        <h3>Start again from a preset</h3>
        <p className="muted-line">Replaces every rule above. Refused when it would remove an assessment that already has marks.</p>
        {presetCards}
      </section>
      {confirm}
    </div>
  );
}
