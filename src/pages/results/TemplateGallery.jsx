import { useEffect, useState } from "react";
import LayoutRenderer from "../../layout/LayoutRenderer";
import { BUILT_IN_LAYOUTS, defaultLayoutId } from "../../layout";
import { sampleCard } from "../../layout/sampleData";
import { getSchool, saveSchool } from "../../api/schoolApi";
import { deactivateTemplates } from "../../api/templateApi";
import { getErrorMessage } from "../../api/api";
import useScheme from "../../hooks/useScheme";
import useCardImages from "../../hooks/useCardImages";

// Ready-made report card designs, previewed with a made-up student and the school's own name and logo.
// uploadedInUse: an uploaded Excel design is currently the school's card.
export default function TemplateGallery({ uploadedInUse, onChosen }) {
  const { scheme, loading } = useScheme();
  const images = useCardImages(null);
  const [school, setSchool] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { getSchool().then(setSchool).catch((e) => setError(getErrorMessage(e))); }, []);

  if (loading) return <p className="state">Loading...</p>;
  if (!school) return error ? <p className="form-error" role="alert">{error}</p> : <p className="state">Loading templates...</p>;

  const current = uploadedInUse ? null : school.cardDesign || defaultLayoutId(scheme);
  const data = sampleCard({ school: { ...school, contact: [school.address, school.phone && `Tel: ${school.phone}`].filter(Boolean).join(" - ") }, images });
  const shown = BUILT_IN_LAYOUTS.find((l) => l.id === preview);

  async function use(id) {
    setBusy(true);
    setError("");
    try {
      const saved = await saveSchool({ cardDesign: id });
      if (uploadedInUse) await deactivateTemplates();
      setSchool(saved);
      await onChosen();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const useButton = (id) => (id === current
    ? <span className="badge">In use</span>
    : <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => use(id)}>Use this template</button>);

  return (
    <div>
      <h3>Ready-made templates</h3>
      <p className="hint">No Excel card of your own? Choose one of these. The previews use a made-up student.</p>
      {!scheme && <p className="notice notice--warn">These templates apply once your school has a grading scheme.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {shown && (
        <div className="tpl-preview">
          <div className="toolbar">
            <strong>{shown.label}</strong>
            {useButton(shown.id)}
            <button className="btn btn--outline btn--sm" onClick={() => setPreview("")}>Close preview</button>
          </div>
          <LayoutRenderer layout={shown.layout} data={data} />
        </div>
      )}

      <div className="tpl-grid">
        {BUILT_IN_LAYOUTS.map((l) => (
          <div key={l.id} className={"tpl-card" + (l.id === current ? " is-current" : "")}>
            <button type="button" className="tpl-thumb" aria-label={`Preview ${l.label}`} onClick={() => setPreview(l.id)}>
              <span aria-hidden="true"><LayoutRenderer layout={l.layout} data={data} /></span>
            </button>
            <strong>{l.label}</strong>
            <p className="hint">{l.text}</p>
            <div className="toolbar">
              <button className="btn btn--outline btn--sm" onClick={() => setPreview(l.id)}>Preview</button>
              {useButton(l.id)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
