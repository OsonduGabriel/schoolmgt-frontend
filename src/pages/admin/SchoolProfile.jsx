import { useEffect, useState } from "react";
import { getSchool, saveSchool } from "../../api/schoolApi";
import { listAssets, uploadAsset, fetchAssetUrl, MAX_IMAGE_BYTES } from "../../api/assetApi";
import { getErrorMessage } from "../../api/api";
import CardTemplates from "../results/CardTemplates";

const FIELDS = [
  { key: "motto", label: "Motto", max: 150 },
  { key: "address", label: "Address", max: 200 },
  { key: "phone", label: "Telephone", max: 50 },
  { key: "email", label: "Email", max: 150, type: "email" },
];

const TABS = [
  { id: "details", label: "Details" },
  { id: "designs", label: "Card designs" },
];

// What the top of the report card says about the school, and how the card is designed.
export default function SchoolProfile() {
  const [tab, setTab] = useState("details");
  const [school, setSchool] = useState(null);
  const [form, setForm] = useState({});
  const [logo, setLogo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fill = (data) => {
    setSchool(data);
    setForm(Object.fromEntries(FIELDS.map((f) => [f.key, data[f.key] || ""])));
  };

  async function loadLogo() {
    const found = (await listAssets()).find((a) => a.kind === "logo" && !a.templateId);
    if (found) setLogo(await fetchAssetUrl(found.id));
  }

  useEffect(() => {
    getSchool().then(fill).catch((e) => setError(getErrorMessage(e)));
  }, []);

  // read again on returning to Details: the logo can also be changed under Card designs
  useEffect(() => {
    if (tab === "details") loadLogo().catch((e) => setError(getErrorMessage(e)));
  }, [tab]);

  async function run(work, done) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
      setNotice(done);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const submit = (e) => {
    e.preventDefault();
    run(async () => fill(await saveSchool(form)), "School details saved.");
  };

  function chooseLogo(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The picture is larger than 2 MB.");
      return;
    }
    run(async () => { await uploadAsset(file, "logo"); await loadLogo(); }, "Logo saved.");
  }

  return (
    <div className="card pad">
      <div className="page-head no-print"><h2>School profile</h2></div>
      <div className="tabs no-print" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id}
            className={"tab" + (tab === t.id ? " is-active" : "")} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "designs" ? <CardTemplates /> : (
      <>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {!school ? (!error && <p className="state">Loading...</p>) : (
        <>
          <p className="hint"><strong>{school.name}</strong> ({school.code}). Ask the platform owner to change the name.</p>
          <form className="form-grid" onSubmit={submit}>
            {FIELDS.map((f) => (
              <label className="span2" key={f.key}>{f.label}
                <input type={f.type || "text"} maxLength={f.max} value={form[f.key] || ""}
                  onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))} />
              </label>
            ))}
            <div className="span2 toolbar">
              <button className="btn btn--primary" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
            </div>
          </form>
          <h3>Logo</h3>
          {logo ? <img src={logo} alt="School logo" style={{ maxWidth: 140, maxHeight: 140 }} /> : <p className="hint">No logo yet.</p>}
          <p><label className="hint">PNG or JPEG, up to 2 MB
            <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={chooseLogo} disabled={busy} />
          </label></p>
        </>
      )}
      </>
      )}
    </div>
  );
}
