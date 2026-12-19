import { useMemo } from "react";
import { expandLayout } from "./layoutEngine.js";

function Parts({ parts }) {
  return parts.map((p, i) => {
    const Tag = p.inline ? "span" : "div";
    return <Tag key={i} className="lay-part" style={p.css}>{p.text}</Tag>;
  });
}

function Legend({ legend }) {
  return (
    <div className="lay-legend" style={legend.columns > 1 ? { columnCount: legend.columns } : undefined}>
      {legend.lines.map((l) => (
        <div key={l.label + l.range}><strong>{l.label}</strong> {l.range}{l.remark ? <span> {l.remark}</span> : null}</div>
      ))}
      {legend.notes.map((n) => <div key={n} className="lay-legend__note">{n}</div>)}
    </div>
  );
}

function Cell({ cell }) {
  const className = cell.tone ? `lay-${cell.tone}` : undefined;
  return (
    <td colSpan={cell.colSpan} rowSpan={cell.rowSpan} className={className} style={cell.css}>
      {cell.image && (cell.image.src
        ? <img className="lay-img" src={cell.image.src} alt="" style={{ height: `calc(${cell.image.height}pt * var(--lay-scale, 1))` }} />
        : <span className="lay-img lay-img--empty" style={{ height: `calc(${cell.image.height}pt * var(--lay-scale, 1))` }} />)}
      <Parts parts={cell.parts} />
      {cell.legend && <Legend legend={cell.legend} />}
    </td>
  );
}

// Draws one report card from a layout (see layoutEngine.js) and one student's report data.
// All text and numbers are already final in the model; this only turns it into HTML.
export default function LayoutRenderer({ layout, data }) {
  const model = useMemo(() => expandLayout(layout, data), [layout, data]);
  const { page } = model;
  const vars = {
    fontFamily: page.fontFamily,
    fontSize: `calc(${page.fontSize}pt * var(--lay-scale, 1))`,
    "--lay-scale": page.scale,
    "--lay-print-scale": page.printScale,
  };

  return (
    <div className="lay" style={vars}>
      <style>{`@page { size: ${page.size} ${page.orientation}; margin: ${page.marginMm}mm; }`}</style>
      {model.blocks.map((b, i) => {
        const gap = { marginTop: `${b.gap}px` };
        if (b.kind === "rule") return <hr key={i} className="lay-rule" style={{ ...gap, borderTopWidth: `${b.thickness}px` }} />;
        if (b.kind === "text") return <div key={i} className="lay-text" style={{ ...gap, ...b.css }}>{b.text}</div>;
        return (
          <table key={i} className="lay-grid" style={gap}>
            <colgroup>{b.widths.map((w, j) => <col key={j} style={{ width: `${w}%` }} />)}</colgroup>
            <tbody>
              {b.rows.map((r, j) => (
                <tr key={j} style={r.heightPt ? { height: `calc(${r.heightPt}pt * var(--lay-scale, 1))` } : undefined}>
                  {r.cells.map((c, k) => <Cell key={k} cell={c} />)}
                </tr>
              ))}
            </tbody>
          </table>
        );
      })}
    </div>
  );
}
