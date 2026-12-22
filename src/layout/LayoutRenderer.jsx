import { useMemo, useEffect, useRef, useState } from "react";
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

const editProps = (edit, src, flagged) => {
  if (!edit) return {};
  return {
    "data-src": src,
    onClick: (e) => { e.stopPropagation(); edit.onPick(src); },
    className: ["lay-pick", edit.selected === src ? "is-selected" : "", flagged ? "is-flagged" : ""].filter(Boolean).join(" "),
  };
};

function Cell({ cell, edit }) {
  const ep = editProps(edit, cell.src, !!cell.unmapped);
  const className = [cell.tone ? `lay-${cell.tone}` : "", ep.className || ""].filter(Boolean).join(" ") || undefined;
  return (
    <td colSpan={cell.colSpan} rowSpan={cell.rowSpan} data-src={ep["data-src"]} onClick={ep.onClick} className={className} style={cell.css}>
      {cell.image && (cell.image.src
        ? <img className="lay-img" src={cell.image.src} alt="" style={{ height: `calc(${cell.image.height}pt * var(--lay-scale, 1))` }} />
        : <span className="lay-img lay-img--empty" style={{ height: `calc(${cell.image.height}pt * var(--lay-scale, 1))` }} />)}
      <Parts parts={cell.parts} />
      {cell.legend && <Legend legend={cell.legend} />}
    </td>
  );
}

const sc = (pt) => `calc(${pt}pt * var(--lay-scale, 1))`;

function CanvasItem({ item, edit }) {
  const base = { position: "absolute", left: `${item.x}%`, top: sc(item.y), width: `${item.w}%` };
  const ep = editProps(edit && item.kind !== "line" ? edit : null, item.at, false);
  const pick = { "data-src": ep["data-src"], onClick: ep.onClick, className: ep.className };
  const transform = [item.rotate ? `rotate(${item.rotate}deg)` : "", item.flipH ? "scaleX(-1)" : ""].filter(Boolean).join(" ");
  if (transform) base.transform = transform;
  if (item.kind === "line") {
    const horizontal = item.h <= item.w * 4;
    const border = `${sc(item.line.width)} solid ${item.line.color}`;
    return <div style={horizontal ? { ...base, height: 0, borderTop: border } : { ...base, width: 0, height: sc(item.h), borderLeft: border }} />;
  }
  if (item.kind === "image") {
    return item.src
      ? <img {...pick} src={item.src} alt="" style={{ ...base, height: sc(item.h), objectFit: "contain", filter: item.grayscale ? "grayscale(1)" : undefined }} />
      : null;
  }
  const style = { ...base, height: sc(item.h), lineHeight: 1.2, display: "flex", flexDirection: "column", boxSizing: "border-box",
    justifyContent: item.valign === "middle" ? "center" : item.valign === "bottom" ? "flex-end" : "flex-start", padding: `${sc(3.6)} ${sc(7.2)}` };
  if (item.fill) style.background = item.fill;
  if (item.line) style.border = `${sc(item.line.width)} solid ${item.line.color}`;
  return (
    <div {...pick} style={style}>
      {(item.paragraphs || []).map((p, i) => (
        <div key={i} className="lay-part" style={{ textAlign: p.align }}>
          {p.runs.map((r, k) => <span key={k} style={r.css}>{r.text}</span>)}
        </div>
      ))}
    </div>
  );
}

function Canvas({ block, gap, edit }) {
  return (
    <div className="lay-canvas" style={{ ...gap, position: "relative", height: sc(block.heightPt) }}>
      {block.items.map((item, i) => <CanvasItem key={i} item={item} edit={edit} />)}
    </div>
  );
}

// Draws one report card from a layout (see layoutEngine.js) and one student's report data.
// All text and numbers are already final in the model; this only turns it into HTML.
// `edit` (designer only) = { selected, onPick(src) }: cells and floating items become clickable.
export default function LayoutRenderer({ layout, data, edit = null }) {
  const model = useMemo(() => expandLayout(layout, data), [layout, data]);
  const { page } = model;
  // On narrow screens the whole card is scaled down to fit (screen only; printing is unchanged).
  const box = useRef(null);
  const [fit, setFit] = useState(1);
  useEffect(() => {
    if (edit || !box.current || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setFit(Math.min(1, e.contentRect.width / 760)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [!edit]);
  const vars = {
    fontFamily: page.fontFamily,
    fontSize: `calc(${page.fontSize}pt * var(--lay-scale, 1))`,
    "--lay-scale": page.scale,
    "--lay-print-scale": page.printScale,
    "--fit": fit,
  };

  return (
    <div className="lay-fit" ref={box}>
    <div className={"lay" + (!edit && fit < 1 ? " is-fitted" : "")} style={vars}>
      <style>{`@page { size: ${page.size} ${page.orientation}; margin: ${page.marginMm}mm; }`}</style>
      {model.blocks.map((b, i) => {
        const gap = { marginTop: `${b.gap}px` };
        if (b.kind === "rule") return <hr key={i} className="lay-rule" style={{ ...gap, borderTopWidth: `${b.thickness}px` }} />;
        if (b.kind === "text") return <div key={i} className="lay-text" style={{ ...gap, ...b.css }}>{b.text}</div>;
        if (b.kind === "canvas") return <Canvas key={i} block={b} gap={gap} edit={edit} />;
        return (
          <table key={i} className="lay-grid" style={gap}>
            <colgroup>{b.widths.map((w, j) => <col key={j} style={{ width: `${w}%` }} />)}</colgroup>
            <tbody>
              {b.rows.map((r, j) => (
                <tr key={j} style={r.heightPt ? { height: `calc(${r.heightPt}pt * var(--lay-scale, 1))` } : undefined}>
                  {r.cells.map((c, k) => <Cell key={k} cell={c} edit={edit} />)}
                </tr>
              ))}
            </tbody>
          </table>
        );
      })}
    </div>
    </div>
  );
}
