import { useCallback, useEffect, useRef, useState } from "react";
import {
  listTemplates, getTemplate, getTemplateSheets, uploadTemplate, reimportTemplate, renameTemplate,
  activateTemplate, deactivateTemplates, deleteTemplate, MAX_TEMPLATE_BYTES,
} from "../../api/templateApi";
import { listAssets, uploadAsset, deleteAsset, ASSET_KINDS, MAX_IMAGE_BYTES, fetchAssetUrl } from "../../api/assetApi";
import { getErrorMessage } from "../../api/api";
import ConfirmModal from "../../components/ConfirmModal";
import CardDesigner from "./CardDesigner";
import TemplateGallery from "./TemplateGallery";

function Pictures() {
  const [assets, setAssets] = useState([]);
  const [urls, setUrls] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const list = (await listAssets()).filter((a) => !a.templateId);
    setAssets(list);
    const next = {};
    for (const a of list) { try { next[a.id] = await fetchAssetUrl(a.id); } catch { /* blank */ } }
    setUrls((old) => { Object.values(old).forEach((u) => URL.revokeObjectURL(u)); return next; });
  }, []);
  useEffect(() => { load().catch((e) => setError(getErrorMessage(e))); }, [load]);
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), []); // eslint-disable-line

  async function pick(kind, file) {
    if (!file) return;
    setError("");
    if (file.size > MAX_IMAGE_BYTES) { setError("The picture is larger than 2 MB."); return; }
    setBusy(kind);
    try { await uploadAsset(file, kind); await load(); } catch (e) { setError(getErrorMessage(e)); } finally { setBusy(""); }
  }
  async function remove(id) {
    setError("");
    try { await deleteAsset(id); await load(); } catch (e) { setError(getErrorMessage(e)); }
  }

  return (
    <div className="card pad" style={{ marginTop: 16 }}>
      <h3>School pictures</h3>
      <p className="hint">Used by the built-in designs (the logo goes in the middle of the header). A card template that came from Excel brings its own pictures.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="stat-grid">
        {ASSET_KINDS.map((k) => {
          const a = assets.find((x) => x.kind === k.id);
          return (
            <div key={k.id} className="stack">
              <strong>{k.label}</strong>
              {a && urls[a.id] ? <img src={urls[a.id]} alt={k.label} style={{ maxHeight: 70, maxWidth: "100%", objectFit: "contain" }} /> : <span className="hint">None</span>}
              <label className="btn btn--outline btn--sm" style={{ cursor: "pointer" }}>
                {busy === k.id ? "Saving..." : a ? "Replace" : "Upload"}
                <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => { pick(k.id, e.target.files[0]); e.target.value = ""; }} />
              </label>
              {a && <button className="btn btn--danger btn--sm" onClick={() => remove(a.id)}>Remove</button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CardTemplates() {
  const [list, setList] = useState(null);
  const [detail, setDetail] = useState(null);
  const [sheets, setSheets] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [designing, setDesigning] = useState(null); // the template being edited
  const fileRef = useRef(null);

  const load = useCallback(async () => setList(await listTemplates()), []);
  useEffect(() => { load().catch((e) => setError(getErrorMessage(e))); }, [load]);

  async function run(fn, ok) {
    setError(""); setMessage(""); setBusy(true);
    try { const r = await fn(); if (ok) setMessage(ok); await load(); return r; } catch (e) { setError(getErrorMessage(e)); return null; } finally { setBusy(false); }
  }

  async function open(id) {
    setError("");
    try {
      const t = await getTemplate(id);
      setDetail(t);
      setSheets(await getTemplateSheets(id));
    } catch (e) { setError(getErrorMessage(e)); }
  }

  async function upload(file) {
    if (!file) return;
    if (!/\.(xlsx|xlsm)$/i.test(file.name)) { setError("Choose an Excel file (.xlsx or .xlsm)."); return; }
    if (file.size > MAX_TEMPLATE_BYTES) { setError("The Excel file is larger than 5 MB."); return; }
    const t = await run(() => uploadTemplate(file, { name }), "Template imported. Check the notes below, then use it from Report cards > Card design, or make it the active design.");
    if (t) { setName(""); setDetail(t); setSheets(await getTemplateSheets(t.id).catch(() => [])); }
    if (fileRef.current) fileRef.current.value = "";
  }

  if (designing) {
    return <CardDesigner template={designing} onClose={() => setDesigning(null)} onSaved={(t) => { setDesigning(t); setDetail(t); load(); }} />;
  }

  if (!list) return error ? <p className="form-error" role="alert">{error}</p> : <p className="state">Loading...</p>;

  return (
    <div>
      <TemplateGallery uploadedInUse={list.some((t) => t.isActive)} onChosen={load} />
      <h3>Your own Excel card</h3>
      <p className="hint">
        Upload your school's report card as an Excel file (.xlsx or .xlsm). PandaEdu copies its layout, texts, colours and pictures, then fills the cards with real marks. The Excel file itself is never filled in and macros are never run.
      </p>

      <div className="filters no-print">
        <label>Name (optional)
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} placeholder="Frankvic 1st term card" />
        </label>
        <label className="btn btn--primary btn--sm filters__btn" style={{ cursor: "pointer" }}>
          {busy ? "Importing..." : "Upload Excel card"}
          <input ref={fileRef} type="file" accept=".xlsx,.xlsm" hidden disabled={busy} onChange={(e) => upload(e.target.files[0])} />
        </label>
        {list.some((t) => t.isActive) && (
          <button className="btn btn--outline btn--sm filters__btn" disabled={busy} onClick={() => run(deactivateTemplates, "Report cards use the built-in design again.")}>Use the built-in design</button>
        )}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}

      {list.length === 0 ? <p className="state">No uploaded designs yet.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Name</th><th>Sheet</th><th>Status</th><th>Notes</th><th /></tr></thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.sheetName}</td>
                <td>{t.isActive ? <span className="badge">In use</span> : "-"}</td>
                <td>{t.warningCount ? `${t.warningCount} to check` : "OK"}</td>
                <td className="row-actions">
                  <button className="btn btn--outline btn--sm" onClick={() => open(t.id)}>Details</button>
                  {!t.isActive && <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => run(() => activateTemplate(t.id), "This design is now used for report cards.")}>Use</button>}
                  <button className="btn btn--danger btn--sm" onClick={() => setConfirmDelete(t)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      {detail && (
        <div className="card pad" style={{ marginTop: 16 }}>
          <h3>{detail.name}</h3>
          <p className="hint">Imported from sheet "{detail.sheetName}" of {detail.fileName || "the uploaded file"}. {detail.images.length} picture(s) copied.</p>
          {detail.report?.table ? (
            <p className="hint">Subject table found: {detail.report.table.groups} group heading(s), {detail.report.table.assessmentColumns} sequence column(s), grand total {detail.report.table.grandTotal ? "yes" : "no"}. Preview it with a real student under Report cards &gt; Card design.</p>
          ) : <p className="notice notice--warn">No subject table was found, so this card would show no marks.</p>}
          {detail.report?.edited && <p className="notice notice--warn">This design was edited. Choosing another sheet or importing again replaces your edits with the Excel version.</p>}
          {detail.warnings.length > 0 && (<><strong>To check</strong><ul>{detail.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></>)}
          {detail.notes.length > 0 && (<><strong>Good to know</strong><ul>{detail.notes.map((w, i) => <li key={i}>{w}</li>)}</ul></>)}
          {sheets.length > 1 && (
            <label>Use another sheet of the file
              <select value={detail.sheetName} disabled={busy} onChange={async (e) => { const t = await run(() => reimportTemplate(detail.id, e.target.value), "Sheet imported again."); if (t) setDetail(t); }}>
                {sheets.filter((s) => s.state === "visible").map((s) => <option key={s.name} value={s.name}>{s.name}{s.suggested ? " (suggested)" : ""}</option>)}
              </select>
            </label>
          )}
          <div className="actions">
            <button className="btn btn--primary btn--sm" onClick={() => setDesigning(detail)}>Edit the design</button>
            <button className="btn btn--outline btn--sm" onClick={async () => { const n = window.prompt("New name", detail.name); if (n && n.trim()) { const r = await run(() => renameTemplate(detail.id, n.trim())); if (r) setDetail({ ...detail, name: r.name }); } }}>Rename</button>
            <button className="btn btn--outline btn--sm" onClick={() => setDetail(null)}>Close</button>
          </div>
        </div>
      )}

      <Pictures />

      {confirmDelete && (
        <ConfirmModal
          title="Delete this design?"
          confirmLabel="Delete"
          danger
          onClose={() => setConfirmDelete(null)}
          onConfirm={async () => { const t = confirmDelete; setConfirmDelete(null); await run(() => deleteTemplate(t.id), "Design deleted."); if (detail?.id === t.id) setDetail(null); }}
        >
          <p>"{confirmDelete.name}" and its pictures will be removed. Report cards go back to the built-in design if it was in use.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
