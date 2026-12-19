// A list of bands: "from this percentage up, show this label" (for example 80 -> CVWA).
// bands: [{ minPercent: "80", label: "CVWA" }] (text, so a field can be empty while typing)
export default function BandsEditor({ bands, onChange, name }) {
  const set = (i, patch) => onChange(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const remove = (i) => onChange(bands.filter((_, j) => j !== i));
  const add = () => onChange([...bands, { minPercent: "", label: "" }]);

  return (
    <div className="bands">
      {bands.map((b, i) => (
        <div className="bands__row" key={i}>
          <label>From (%)
            <input className="num" inputMode="decimal" value={b.minPercent} aria-label={`${name} band ${i + 1} from percent`}
              onChange={(e) => set(i, { minPercent: e.target.value })} />
          </label>
          <label>Label
            <input value={b.label} maxLength={30} aria-label={`${name} band ${i + 1} label`}
              onChange={(e) => set(i, { label: e.target.value })} />
          </label>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => remove(i)}
            disabled={bands.length <= 1} aria-label={`Remove ${name} band ${i + 1}`}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn btn--outline btn--sm" onClick={add}>Add band</button>
    </div>
  );
}

// ---- conversions between the API and the form ----------------------------------------

export const bandsToForm = (bands) =>
  [...(bands || [])]
    .sort((a, b) => b.minPercent - a.minPercent)
    .map((b) => ({ minPercent: String(b.minPercent), label: b.label }));

// -> { bands } or { problem }
export function bandsFromForm(rows, what) {
  const bands = [];
  for (const r of rows) {
    const text = String(r.minPercent).trim();
    const n = Number(text);
    if (text === "" || !Number.isFinite(n) || n < 0 || n > 100) return { problem: `${what}: every "From (%)" must be a number from 0 to 100.` };
    if (!r.label.trim()) return { problem: `${what}: every band needs a label.` };
    bands.push({ minPercent: n, label: r.label.trim() });
  }
  if (!bands.some((b) => b.minPercent === 0)) return { problem: `${what}: one band must start at 0 so every mark gets a label.` };
  if (new Set(bands.map((b) => b.minPercent)).size !== bands.length) return { problem: `${what}: two bands start at the same percentage.` };
  return { bands };
}
