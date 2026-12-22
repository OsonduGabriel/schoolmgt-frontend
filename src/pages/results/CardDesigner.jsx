import { useEffect, useMemo, useRef, useState } from "react";
import LayoutRenderer from "../../layout/LayoutRenderer.jsx";
import { FIELD_CATALOGUE, FILTER_NAMES } from "../../layout/layoutEngine.js";
import {
  describeCell, getCell, getItem, isItemSrc, setCellContent, setCellFlags, deleteItem, itemRuns, setRunText,
  itemSummary, listItems, listUnmapped, findTypedLegend, applySchemeLegend,
} from "../../layout/layoutEdit.js";
import { sampleCard } from "../../layout/sampleData.js";
import { saveTemplateLayout } from "../../api/templateApi";
import { getClasses, classLabel } from "../../api/classApi";
import { getStudentsByClass } from "../../api/studentApi";
import { getReportData } from "../../api/reportDataApi";
import { TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import useCardImages from "../../hooks/useCardImages";
import useScheme from "../../hooks/useScheme";
import TermSession from "./TermSession";

const SCOPES = [["card", "Card"], ["group", "Group row"], ["subject", "Subject row"], ["assessment", "Each sequence column"]];
const FILTERS = ["upper", "lower", "date", "ordinal", "fixed:2", "fixed:1", "trim:2", "dash", "yesno", "passfail", "join"].filter((f) => FILTER_NAMES.includes(f.split(":")[0]));

function CellEditor({ layout, src, apply }) {
  const cell = getCell(layout, src);
  const d = describeCell(cell);
  if (!cell) return null;
  const style = cell.style || {};
  const field = d.mode === "field" ? d : { path: "student.fullName", filters: [] };

  return (
    <div className="stack">
      <strong>Selected cell</strong>
      {cell.unmapped && <p className="notice notice--warn">The Excel cell {cell.unmapped} held a formula PandaEdu could not match to a field. Choose what it should show.</p>}
      <label>Shows
        <select value={d.mode} onChange={(e) => {
          const mode = e.target.value;
          if (mode === "field") apply(setCellContent(layout, src, { mode, path: field.path, filters: field.filters }));
          else if (mode === "legend") apply(setCellContent(layout, src, { mode, legend: "subject" }));
          else apply(setCellContent(layout, src, { mode, text: mode === "text" ? "Text" : "" }));
        }}>
          <option value="text">Typed text</option>
          <option value="field">A field (filled for each student)</option>
          <option value="blank">Nothing</option>
          <option value="legend">Grading legend</option>
          {d.mode === "parts" && <option value="parts">Conditional text (as imported)</option>}
          {d.mode === "image" && <option value="image">Picture</option>}
        </select>
      </label>

      {d.mode === "text" && (
        <label>Text
          <textarea rows={3} value={d.text} onChange={(e) => apply(setCellContent(layout, src, { mode: "text", text: e.target.value }), `${src}:text`)} />
        </label>
      )}
      {d.mode === "field" && (
        <>
          <label>Field
            <select value={d.path} onChange={(e) => apply(setCellContent(layout, src, { mode: "field", path: e.target.value, filters: d.filters }))}>
              {SCOPES.map(([scope, label]) => (
                <optgroup key={scope} label={label}>
                  {FIELD_CATALOGUE.filter((f) => f.scope === scope).map((f) => <option key={f.path} value={f.path}>{f.label}</option>)}
                </optgroup>
              ))}
              {!FIELD_CATALOGUE.some((f) => f.path === d.path) && <option value={d.path}>{d.path}</option>}
            </select>
          </label>
          <label>Format
            <select value={d.filters.join("|")} onChange={(e) => apply(setCellContent(layout, src, { mode: "field", path: d.path, filters: e.target.value ? e.target.value.split("|") : [] }))}>
              <option value="">As it is</option>
              {FILTERS.map((f) => <option key={f} value={f}>{f}</option>)}
              {d.filters.length > 0 && !FILTERS.includes(d.filters.join("|")) && <option value={d.filters.join("|")}>{d.filters.join("|")}</option>}
            </select>
          </label>
          <p className="hint">Group and subject fields only work inside the subject table rows; the sequence fields only in the sequence column.</p>
        </>
      )}
      {d.mode === "legend" && (
        <label>Which legend
          <select value={d.legend} onChange={(e) => apply(setCellContent(layout, src, { mode: "legend", legend: e.target.value }))}>
            <option value="subject">Subject remarks (CVWA, CWA ...)</option>
            <option value="overall">Overall appreciation</option>
          </select>
        </label>
      )}
      {d.mode === "parts" && (
        <>
          <p className="hint">This cell chooses between texts (for example "Done in ... on ..." or "Issued on ..."): {d.text}</p>
          <button className="btn btn--outline btn--sm" onClick={() => apply(setCellContent(layout, src, { mode: "text", text: "" }))}>Replace with typed text</button>
        </>
      )}

      <div className="filters">
        <label><input type="checkbox" checked={!!style.bold} onChange={(e) => apply(setCellFlags(layout, src, { bold: e.target.checked || undefined }))} /> Bold</label>
        <label><input type="checkbox" checked={!!style.italic} onChange={(e) => apply(setCellFlags(layout, src, { italic: e.target.checked || undefined }))} /> Italic</label>
        <label>Size
          <input type="number" min="4" max="40" step="0.5" style={{ width: 70 }} value={style.size ?? ""} onChange={(e) => apply(setCellFlags(layout, src, { size: e.target.value === "" ? undefined : Number(e.target.value) }), `${src}:size`)} />
        </label>
        <label>Align
          <select value={style.align || ""} onChange={(e) => apply(setCellFlags(layout, src, { align: e.target.value || undefined }))}>
            <option value="">Default</option><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function ItemEditor({ layout, src, apply, onDeleted }) {
  const item = getItem(layout, src);
  if (!item) return null;
  const runs = itemRuns(item);
  return (
    <div className="stack">
      <strong>Selected {item.kind === "image" ? "picture" : item.kind === "line" ? "line" : "text box"}</strong>
      {runs.length === 0 && <p className="hint">{itemSummary(item)}</p>}
      {runs.map((r) => (
        <label key={`${r.paragraph}.${r.run}`}>{runs.length > 1 ? `Line ${r.paragraph + 1}, part ${r.run + 1}` : "Text"}{r.showIf ? " (only sometimes shown)" : ""}
          <textarea rows={2} value={r.text} onChange={(e) => apply(setRunText(layout, src, r.paragraph, r.run, e.target.value), `${src}:${r.paragraph}.${r.run}`)} />
        </label>
      ))}
      {runs.length > 0 && <p className="hint">You can type fields such as {"{{school.name}}"} or {"{{term.name|upper}}"}.</p>}
      <button className="btn btn--danger btn--sm" onClick={() => { apply(deleteItem(layout, src)); onDeleted(); }}>Delete this {item.kind === "image" ? "picture" : item.kind === "line" ? "line" : "text box"}</button>
    </div>
  );
}

export default function CardDesigner({ template, onSaved, onClose }) {
  const { scheme } = useScheme();
  // the layout as last saved here; compared with the working one (the server stores JSON with its own key order, so it is not used for this)
  const [savedLayout, setSavedLayout] = useState(template.layout);
  const [layout, setLayout] = useState(template.layout);
  const [history, setHistory] = useState([]);
  const lastKey = useRef(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // preview data: made-up student, or a real one
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [real, setReal] = useState(null);
  const images = useCardImages(template);

  useEffect(() => { if (scheme) getClasses().then(setClasses).catch(() => {}); }, [scheme]);
  useEffect(() => {
    let alive = true;
    setReal(null);
    if (!studentId || !isValidSession(session)) return undefined;
    getReportData(studentId, term, session).then((c) => alive && setReal(c)).catch((e) => alive && setError(getErrorMessage(e)));
    return () => { alive = false; };
  }, [studentId, term, session]);

  const data = useMemo(() => ({ ...(real || sampleCard()), images }), [real, images]);
  const dirty = useMemo(() => JSON.stringify(layout) !== JSON.stringify(savedLayout), [layout, savedLayout]);

  function apply(next, key = null) {
    if (next === layout) return;
    setHistory((h) => (key && key === lastKey.current ? h : [...h.slice(-49), layout]));
    lastKey.current = key;
    setLayout(next);
    setMessage("");
  }
  function undo() {
    setHistory((h) => {
      if (!h.length) return h;
      setLayout(h[h.length - 1]);
      lastKey.current = null;
      return h.slice(0, -1);
    });
  }
  async function save() {
    setBusy(true); setError(""); setMessage("");
    try {
      const t = await saveTemplateLayout(template.id, layout);
      setSavedLayout(layout);
      setHistory([]);
      setMessage("Design saved.");
      onSaved(t);
    } catch (e) { setError(getErrorMessage(e)); } finally { setBusy(false); }
  }
  function discard() { setLayout(savedLayout); setHistory([]); setSelected(null); lastKey.current = null; }
  function close() { if (!dirty || window.confirm("Close without saving your changes?")) onClose(); }

  const unmapped = useMemo(() => listUnmapped(layout), [layout]);
  const items = useMemo(() => listItems(layout), [layout]);
  const legend = useMemo(() => findTypedLegend(layout), [layout]);
  const edit = useMemo(() => ({ selected, onPick: setSelected }), [selected]);
  const picked = selected && (isItemSrc(selected) ? getItem(layout, selected) : getCell(layout, selected));

  return (
    <div className="card pad">
      <div className="page-head no-print">
        <h3>Edit design: {template.name}</h3>
        <div className="actions">
          <button className="btn btn--outline btn--sm" onClick={undo} disabled={!history.length}>Undo</button>
          <button className="btn btn--outline btn--sm" onClick={discard} disabled={!dirty}>Discard changes</button>
          <button className="btn btn--primary btn--sm" onClick={save} disabled={!dirty || busy}>{busy ? "Saving..." : "Save"}</button>
          <button className="btn btn--outline btn--sm" onClick={close}>Close</button>
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}
      {dirty && <p className="hint">You have changes that are not saved yet.</p>}

      {scheme && (
        <div className="filters no-print">
          <label>Preview with
            <select value={classId} onChange={(e) => { setClassId(e.target.value); setStudentId(""); setStudents([]); if (e.target.value) getStudentsByClass(e.target.value).then(setStudents).catch((er) => setError(getErrorMessage(er))); }}>
              <option value="">A made-up student</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
            </select>
          </label>
          {classId && (
            <label>Student
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">Select student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName}</option>)}
              </select>
            </label>
          )}
          {classId && <TermSession term={term} session={session} onTerm={setTerm} onSession={setSession} />}
        </div>
      )}
      <p className="hint no-print">Click a cell or a text box on the card to change it. Orange outline = selected, dashed yellow = needs a field.</p>

      <div className="designer">
        <div className="lay-sheet designer__card">
          <LayoutRenderer layout={layout} data={data} edit={edit} />
        </div>

        <div className="designer__panel card pad no-print">
          {picked ? (
            isItemSrc(selected)
              ? <ItemEditor layout={layout} src={selected} apply={apply} onDeleted={() => setSelected(null)} />
              : <CellEditor layout={layout} src={selected} apply={apply} />
          ) : <p className="hint">Nothing selected.</p>}

          <hr />
          <strong>Needs a field ({unmapped.length})</strong>
          {unmapped.length === 0 ? <p className="hint">Every formula of the Excel card was matched.</p> : (
            <ul className="designer__list">
              {unmapped.map((u) => <li key={u.src}><button className="btn btn--outline btn--sm" onClick={() => setSelected(u.src)}>Excel cell {u.address}</button></li>)}
            </ul>
          )}

          <hr />
          <strong>Text boxes and pictures ({items.length})</strong>
          {items.length === 0 ? <p className="hint">None.</p> : (
            <ul className="designer__list">
              {items.map(({ src, item }) => (
                <li key={src}>
                  <button className={"btn btn--sm " + (selected === src ? "btn--primary" : "btn--outline")} onClick={() => setSelected(src)}>{itemSummary(item)}</button>
                </li>
              ))}
            </ul>
          )}

          <hr />
          <strong>Grading legend</strong>
          {legend ? (
            <>
              <p className="hint">The card has a legend typed in Excel (80-100% ...). Write it from the grading scheme instead, so the bands can never be out of date.</p>
              <button className="btn btn--outline btn--sm" onClick={() => { const r = applySchemeLegend(layout, "subject"); if (r) { apply(r.layout); setSelected(null); setMessage("The legend now follows the grading scheme."); } }}>Write the legend from the grading scheme</button>
            </>
          ) : <p className="hint">No typed legend found. To show the scheme's legend, select a cell and choose "Grading legend".</p>}
        </div>
      </div>
    </div>
  );
}
