// Pure editing operations for the card designer. A layout is plain JSON, so every operation takes a
// layout and returns a new one (the old one is never changed, which gives undo for free).
//
// Locations (what the renderer puts in data-src / data-at):
//   cell  "b2:3.1:4"  block 2, row path 3.1 (indexes through nested repeat rows), cell 4
//   item  "b0:i5"     block 0 (a canvas), item 5

import { legendLines } from "./layoutEngine.js";

const clone = (x) => JSON.parse(JSON.stringify(x));

export const isItemSrc = (src) => /^b\d+:i\d+$/.test(String(src));

export function parseSrc(src) {
  let m = /^b(\d+):i(\d+)$/.exec(String(src));
  if (m) return { block: Number(m[1]), item: Number(m[2]) };
  m = /^b(\d+):([\d.]+):(\d+)$/.exec(String(src));
  if (m) return { block: Number(m[1]), path: m[2].split(".").map(Number), cell: Number(m[3]) };
  return null;
}

const rowAt = (block, path) => {
  let list = block.rows;
  let row = null;
  for (const i of path) {
    row = list?.[i];
    if (!row) return null;
    list = row.rows;
  }
  return row;
};

export function getCell(layout, src) {
  const p = parseSrc(src);
  if (!p || p.path === undefined) return null;
  const block = layout.blocks?.[p.block];
  return block ? rowAt(block, p.path)?.cells?.[p.cell] || null : null;
}

export function getItem(layout, src) {
  const p = parseSrc(src);
  if (!p || p.item === undefined) return null;
  return layout.blocks?.[p.block]?.items?.[p.item] || null;
}

// patch: keys to set; a key set to undefined is removed
export function updateCell(layout, src, patch) {
  const next = clone(layout);
  const cell = getCell(next, src);
  if (!cell) return layout;
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) delete cell[k]; else cell[k] = v;
  }
  return next;
}

// What a cell holds, for the designer: typed text, one field, a legend, blank, or conditional text
export function describeCell(cell) {
  if (!cell) return null;
  if (cell.legend) return { mode: "legend", legend: cell.legend };
  if (cell.parts) return { mode: "parts", text: cell.parts.map((p) => p.text).join(" / ") };
  if (cell.image) return { mode: "image", image: cell.image };
  const text = cell.text ?? "";
  if (text === "") return { mode: "blank", text };
  const m = /^\{\{\s*([^{}|]+?)\s*((?:\|[^{}]*)?)\}\}$/.exec(text);
  if (m) return { mode: "field", path: m[1].trim(), filters: m[2] ? m[2].slice(1).split("|").map((f) => f.trim()).filter(Boolean) : [], text };
  return { mode: "text", text };
}

// Sets what a cell holds. content = { mode: "text"|"field"|"blank"|"legend", text?, path?, filter?, legend? }
export function setCellContent(layout, src, content) {
  const clear = { text: undefined, parts: undefined, legend: undefined, unmapped: undefined };
  switch (content.mode) {
    case "blank": return updateCell(layout, src, { ...clear, text: "" });
    case "text": return updateCell(layout, src, { ...clear, text: String(content.text ?? "").slice(0, 2000) });
    case "field": {
      const filters = (content.filters || []).filter(Boolean);
      return updateCell(layout, src, { ...clear, text: `{{${content.path}${filters.map((f) => `|${f}`).join("")}}}` });
    }
    case "legend": return updateCell(layout, src, { ...clear, legend: content.legend === "overall" ? "overall" : "subject" });
    default: return layout;
  }
}

export function setCellFlags(layout, src, flags) {
  const patch = {};
  if ("bold" in flags || "italic" in flags || "size" in flags || "align" in flags) {
    const cell = getCell(layout, src);
    patch.style = { ...(cell?.style || {}) };
    for (const k of ["bold", "italic", "size", "align"]) if (k in flags) { if (flags[k] === undefined || flags[k] === null || flags[k] === "") delete patch.style[k]; else patch.style[k] = flags[k]; }
  }
  return updateCell(layout, src, patch);
}

// ----- floating items -----
export function deleteItem(layout, src) {
  const p = parseSrc(src);
  if (!p || p.item === undefined) return layout;
  const next = clone(layout);
  const block = next.blocks[p.block];
  if (!block?.items) return layout;
  block.items.splice(p.item, 1);
  return next;
}

// Every run of a text item as { paragraph, run, text }
export function itemRuns(item) {
  const out = [];
  (item?.paragraphs || []).forEach((p, pi) => (p.runs || []).forEach((r, ri) => out.push({ paragraph: pi, run: ri, text: r.text, showIf: r.showIf })));
  return out;
}

export function setRunText(layout, src, paragraph, run, text) {
  const next = clone(layout);
  const r = getItem(next, src)?.paragraphs?.[paragraph]?.runs?.[run];
  if (!r) return layout;
  r.text = String(text ?? "").slice(0, 2000);
  return next;
}

export function itemSummary(item) {
  if (item.kind === "image") return `Picture (${item.image || "none"})`;
  if (item.kind === "line") return "Line";
  const text = itemRuns(item).map((r) => r.text).join(" ").trim();
  return text ? (text.length > 50 ? `${text.slice(0, 50)}...` : text) : "Empty box";
}

export function listItems(layout) {
  const out = [];
  (layout.blocks || []).forEach((b, bi) => (b.items || []).forEach((item, ii) => out.push({ src: `b${bi}:i${ii}`, item })));
  return out;
}

// Cells the importer could not place (formulas of unknown meaning)
export function listUnmapped(layout) {
  const out = [];
  const walk = (rows, bi, path) => (rows || []).forEach((row, i) => {
    if (row.repeat) walk(row.rows, bi, [...path, i]);
    else (row.cells || []).forEach((c, k) => { if (c.unmapped) out.push({ src: `b${bi}:${[...path, i].join(".")}:${k}`, address: c.unmapped }); });
  });
  (layout.blocks || []).forEach((b, bi) => { if (b.type === "grid") walk(b.rows, bi, []); });
  return out;
}

// ----- the scheme legend -----
const PERCENT = /^\s*(<\s*\d{1,3}|\d{1,3}\s*[-\u2013]\s*\d{1,3}|>\s*\d{1,3}|\d{1,3}\s*\+?)\s*%\s*$/;

// Column of every cell of a plain grid block (rowSpans are respected). -> rows[i].cells[k] = { col, span, rowSpan }
function placeCells(block) {
  const total = (block.cols || []).length;
  const carry = new Array(total).fill(0);
  return (block.rows || []).map((row) => {
    if (row.repeat) return null;
    let col = 0;
    const placed = [];
    for (const cell of row.cells || []) {
      while (col < total && carry[col] > 0) col++;
      const span = typeof cell.span === "number" ? cell.span : cell.span === "all" ? total : 1;
      placed.push({ col, span, rowSpan: Math.max(1, Number(cell.rowSpan) || 1) });
      col += span;
    }
    for (let c = 0; c < total; c++) if (carry[c] > 0) carry[c]--;
    for (const p of placed) if (p.rowSpan > 1) for (let c = p.col; c < Math.min(total, p.col + p.span); c++) carry[c] = p.rowSpan - 1;
    return placed;
  });
}

// The typed legend of an Excel card: a column of cells like "80-100%", "70-79%", "< 50%" with their labels on the left.
export function findTypedLegend(layout) {
  for (let bi = 0; bi < (layout.blocks || []).length; bi++) {
    const block = layout.blocks[bi];
    if (block.type !== "grid" || (block.cols || []).some((c) => c.eachAssessment) || (block.rows || []).some((r) => r.repeat)) continue;
    const placed = placeCells(block);
    const hits = [];
    block.rows.forEach((row, ri) => (row.cells || []).forEach((cell, ci) => {
      if (typeof cell.text === "string" && PERCENT.test(cell.text)) hits.push({ ri, ci, ...placed[ri][ci] });
    }));
    // at least three percentage cells in one column, in rows that follow each other
    const byCol = new Map();
    for (const h of hits) byCol.set(h.col, [...(byCol.get(h.col) || []), h]);
    for (const [col, list] of byCol) {
      if (list.length < 3) continue;
      const first = list[0].ri;
      const last = list[list.length - 1].ri + list[list.length - 1].rowSpan - 1;
      // label cells: those left of the percentage column in these rows, as far left as they continue
      let left = col;
      for (const h of list) {
        const neighbour = (placed[h.ri] || []).find((p) => p.col + p.span === col);
        if (neighbour) left = Math.min(left, neighbour.col);
      }
      // only cells that sit completely inside the region may be replaced
      const rowsFit = [];
      let fits = true;
      for (let ri = first; ri <= last && fits; ri++) {
        const inside = (placed[ri] || []).map((p, ci) => ({ ...p, ci })).filter((p) => p.col >= left && p.col + p.span <= col + list[0].span);
        if (inside.some((p) => p.rowSpan > 1 && ri + p.rowSpan - 1 > last)) fits = false;
        rowsFit.push(inside);
      }
      if (!fits) continue;
      return { block: bi, firstRow: first, lastRow: last, left, right: col + list[0].span - 1, rows: rowsFit };
    }
  }
  return null;
}

// Replaces the typed legend by one cell that writes the legend from the grading scheme
export function applySchemeLegend(layout, kind = "subject") {
  const found = findTypedLegend(layout);
  if (!found) return null;
  const next = clone(layout);
  const block = next.blocks[found.block];
  const firstInside = found.rows[0][0];
  const model = block.rows[found.firstRow].cells[firstInside.ci];
  const style = { ...(model.style || {}) };
  delete style.borders; // the cell gets a plain frame below
  const legendCell = { legend: kind === "overall" ? "overall" : "subject", span: found.right - found.left + 1, rowSpan: found.lastRow - found.firstRow + 1, style: { ...style, align: "left", valign: "top", borders: "all", size: Math.min(style.size || 8, 8) } };
  for (let ri = found.lastRow; ri >= found.firstRow; ri--) {
    const drop = new Set(found.rows[ri - found.firstRow].map((p) => p.ci));
    const cells = block.rows[ri].cells;
    const at = Math.min(...drop);
    block.rows[ri].cells = cells.filter((_, ci) => !drop.has(ci));
    if (ri === found.firstRow) block.rows[ri].cells.splice(at, 0, legendCell);
  }
  return { layout: next, rows: found.lastRow - found.firstRow + 1 };
}

export { legendLines };
