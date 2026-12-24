// Report-card layout engine (pure: no React, no network).
//
// A LAYOUT is JSON that describes how a card looks. expandLayout(layout, data) combines it with one
// student's report data (the field catalogue of the server's /report-data endpoint) and returns a
// plain MODEL (blocks, rows, cells with final text and CSS) that LayoutRenderer.jsx draws.
// Nothing is calculated here except layout arithmetic (column spans, legend ranges): marks, averages,
// ranks and verdicts are always the server's.
//
// Layout shape (version 1):
// {
//   version: 1, name,
//   page: { size: "A4", orientation: "portrait", marginMm: 10, fontFamily, fontSize (pt), scale, printScale },
//   blocks: [
//     { type: "grid", gap, cellStyle, cols: [{ w, eachAssessment? }], rows: [ROW | REPEAT] },
//     { type: "text", gap, text, style },
//     { type: "canvas", gap, height (pt), items: [ITEM] }   (shapes floating at fixed places: text boxes, lines, pictures; made by the Excel importer)
//     { type: "rule", gap, thickness }
//   ]
// }
// ROW    = { height?, style?, showIf?, cells: [CELL] }
// REPEAT = { repeat: "groups" | "subjects", showIf?, rows: [ROW | REPEAT] }   (subjects inside a group = that group's)
// CELL   = { text? | parts? (a part may carry showIf: a field, or !field) | image? | legend?, span?, rowSpan?, style?, tone?, eachAssessment? }
//   text/parts: templates with {{field | filter:arg | filter}}; "\n" is a line break.
//   span: a number, "rest" (to the end of the row), "all", or "2+A" (2 columns plus every assessment column).
//   eachAssessment: the cell is repeated once per assessment of the term (SEQ1, SEQ2 ...), in step with a column of the same kind.
//   tone: a field; true -> green "pass" class, false -> red "fail" class.
//   legend: "subject" | "overall": the school's remark bands, written out from scheme.* (never typed in).
// ITEM   = { kind: "text"|"box"|"line"|"image", x (% of width), y (pt), w (%), h (pt), rotate?, flipH?, valign?, fill?, line?: {color, width}, grayscale?, image?: field,
//            paragraphs?: [{ align, runs: [{ text, style?, showIf? }] }] }
// STYLE  = { bold, italic, size (pt), align, valign, fill, color, borders ("all"|"none"|{top,right,bottom,left}),
//            upper, nowrap, padding (px or css), minHeight (pt), marginTop (px) }; a part may also set inline: true; precedence: block.cellStyle < row.style < cell.style.

import { formatDate, ordinal } from "./format.js";

export const LAYOUT_VERSION = 1;

// ---------- field catalogue (the names a layout may use) ----------
export const FIELD_CATALOGUE = [
  // card
  ["school.name", "School name"], ["school.address", "School address"], ["school.phone", "School phone"],
  ["school.email", "School email"], ["school.motto", "School motto"], ["school.contact", "Address and telephone on one line"],
  ["term.name", "Term"], ["term.session", "Academic year"], ["term.resumesOn", "School resumes on"],
  ["term.issuedOn", "Date issued"], ["term.issuedAt", "Place issued"],
  ["student.fullName", "Full names"], ["student.firstName", "First name"], ["student.lastName", "Last name"],
  ["student.dateOfBirth", "Date of birth"], ["student.gender", "Gender"], ["student.sex", "Sex (first letter)"],
  ["student.admissionNumber", "Registration number"], ["student.className", "Class"], ["student.rollNo", "Roll number"],
  ["student.repeater", "Repeater"], ["student.classMaster", "Class master"],
  ["scheme.name", "Grading scheme"], ["scheme.overallMax", "Maximum of the average"], ["scheme.passMark", "Pass mark"],
  ["scheme.subjectPassMark", "Subject pass mark"], ["scheme.honourRollMin", "Honour roll average"],
  ["summary.classSize", "Class size"], ["summary.subjectMax", "Maximum of one subject (before coefficient)"],
  ["summary.maxTotal", "Maximum total of the class's subjects"], ["summary.totalCoef", "Sum of coefficients (subjects with marks)"],
  ["summary.classTotalCoef", "Sum of coefficients (all subjects)"], ["summary.grandTotal", "Grand total"],
  ["summary.average", "Average"], ["summary.percent", "Average as a percentage"], ["summary.position", "Position"],
  ["summary.positionOrdinal", "Position (1st, 2nd ...)"], ["summary.subjectCount", "Subjects with marks"],
  ["summary.passedSubjects", "Subjects passed"], ["summary.passed", "Passed (yes/no)"],
  ["summary.appreciation", "Appreciation"], ["summary.honourRoll", "On the honour roll"],
  ["summary.workHardIn", "Subjects to work harder in"], ["summary.hasResults", "Has any marks"],
  ["profile.average", "Class average"], ["profile.highest", "Highest average"], ["profile.lowest", "Lowest average"],
  ["profile.percentPassed", "% passed"],
  ["annual", "Annual results (third term card)"],
  ["annual.term1Average", "1st term average"], ["annual.term1Position", "1st term position"],
  ["annual.term2Average", "2nd term average"], ["annual.term2Position", "2nd term position"],
  ["annual.term3Average", "3rd term average"], ["annual.term3Position", "3rd term position"],
  ["annual.average", "Annual average"], ["annual.position", "Annual position"],
  ["annual.appreciation", "Annual appreciation"], ["annual.decision", "PASSED / FAILED"],
  ["annual.passed", "Moves up (yes/no)"],
  ["remarks.teacher", "Class teacher's remark"], ["remarks.principal", "Principal's remark"],
  ["discipline.punishment", "Punishment"], ["discipline.absences", "Total absences"], ["discipline.lateness", "Lateness (hours)"],
  ["discipline.suspension", "Suspension (days)"], ["discipline.dismissal", "Dismissal"],
  ["images.logo", "School logo"], ["images.crest", "School crest"], ["images.signature", "Signature"], ["images.stamp", "Stamp"],
].map(([path, label]) => ({ path, label, scope: "card" }))
  .concat([
    ["group.name", "Group name"], ["group.title", "Group heading"], ["group.totalCoef", "Group coefficients"],
    ["group.totalMarks", "Group total"], ["group.average", "Group average"], ["group.listedCoef", "Coefficients of the group's subjects"],
  ].map(([path, label]) => ({ path, label, scope: "group" })))
  .concat([
    ["subject.name", "Subject"], ["subject.code", "Code"], ["subject.teacher", "Teacher(s)"], ["subject.group", "Group"],
    ["subject.coefficient", "Coefficient"], ["subject.average", "Subject average"], ["subject.total", "Subject total"],
    ["subject.maxTotal", "Subject maximum"], ["subject.percent", "Subject percentage"], ["subject.remark", "Subject remark"],
    ["subject.rank", "Subject rank"], ["subject.rankedStudents", "Students ranked"], ["subject.grade", "Grade"],
    ["subject.hasMarks", "Has marks"],
  ].map(([path, label]) => ({ path, label, scope: "subject" })))
  .concat([
    ["assessment.key", "Assessment key"], ["assessment.label", "Assessment name"], ["assessment.maxScore", "Assessment maximum"],
    ["score", "This subject's score in the assessment"],
  ].map(([path, label]) => ({ path, label, scope: "assessment" })));

const CARD_PATHS = new Set(FIELD_CATALOGUE.filter((f) => f.scope === "card").map((f) => f.path));
const SCOPED_PATHS = {
  group: new Set(FIELD_CATALOGUE.filter((f) => f.scope === "group").map((f) => f.path)),
  subject: new Set(FIELD_CATALOGUE.filter((f) => f.scope === "subject").map((f) => f.path)),
  assessment: new Set(FIELD_CATALOGUE.filter((f) => f.scope === "assessment").map((f) => f.path)),
};

// ---------- values ----------
const isBlank = (v) => v === null || v === undefined || v === "";

export function resolvePath(path, scope) {
  const parts = String(path).split(".");
  let cur = scope;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

const round = (n, d) => {
  const f = 10 ** d;
  return Math.round((n + Number.EPSILON) * f) / f;
};

const FILTERS = {
  upper: (v) => (isBlank(v) ? v : String(v).toUpperCase()),
  lower: (v) => (isBlank(v) ? v : String(v).toLowerCase()),
  date: (v) => (isBlank(v) ? v : formatDate(v)),
  ordinal: (v) => (isBlank(v) ? v : ordinal(Number(v))),
  fixed: (v, a) => (isBlank(v) || Number.isNaN(Number(v)) ? null : Number(v).toFixed(a === undefined ? 2 : Number(a))),
  // at most N decimals, no trailing zeros: 14.5 -> 14.5, 15 -> 15, 13.8333 -> 13.83
  trim: (v, a) => (isBlank(v) || Number.isNaN(Number(v)) ? null : String(round(Number(v), a === undefined ? 2 : Number(a)))),
  join: (v, a) => (Array.isArray(v) ? v.join(a === undefined ? ", " : a) : v),
  dash: (v) => (isBlank(v) ? "-" : v),
  default: (v, a) => (isBlank(v) ? a : v),
  passfail: (v) => (v === true ? "PASSED" : v === false ? "FAILED" : null),
  yesno: (v) => (v === true ? "Yes" : v === false ? "No" : null),
};
export const FILTER_NAMES = Object.keys(FILTERS);

const TOKEN = /\{\{\s*([^{}]+?)\s*\}\}/g;

function evalToken(expr, scope) {
  const [pathPart, ...filterParts] = expr.split("|").map((s) => s.trim());
  let value = resolvePath(pathPart, scope);
  for (const f of filterParts) {
    const idx = f.indexOf(":");
    const name = idx === -1 ? f : f.slice(0, idx).trim();
    const arg = idx === -1 ? undefined : f.slice(idx + 1);
    const fn = FILTERS[name];
    if (fn) value = fn(value, arg);
  }
  if (Array.isArray(value)) value = value.join(", ");
  if (typeof value === "number" && !Number.isFinite(value)) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return isBlank(value) ? "" : String(value);
}

export const renderTemplate = (template, scope) => String(template ?? "").replace(TOKEN, (_, expr) => evalToken(expr, scope));

function truthy(path, scope) {
  const negate = String(path).startsWith("!");
  const v = resolvePath(negate ? path.slice(1) : path, scope);
  const ok = Array.isArray(v) ? v.length > 0 : !(v === null || v === undefined || v === false || v === "");
  return negate ? !ok : ok;
}

// ---------- styles ----------
const BORDER = "1px solid #000";

// "3px 6px" -> "calc(3px * var(--lay-scale, 1)) calc(6px * var(--lay-scale, 1))" so spacing shrinks with the text
const scalePx = (value) => String(value).replace(/(-?\d+(?:\.\d+)?)px/g, "calc($1px * var(--lay-scale, 1))");

export function cssOf(style = {}) {
  const css = {};
  if (style.bold === true) css.fontWeight = 800;
  else if (style.bold === false) css.fontWeight = 400;
  if (style.italic) css.fontStyle = "italic";
  if (style.size) css.fontSize = `calc(${Number(style.size)}pt * var(--lay-scale, 1))`;
  if (style.align) css.textAlign = style.align;
  if (style.valign) css.verticalAlign = style.valign;
  if (style.fill) css.background = style.fill;
  if (style.color) css.color = style.color;
  if (style.upper) css.textTransform = "uppercase";
  if (style.font) css.fontFamily = `"${String(style.font).replace(/["\\]/g, "")}", Calibri, Carlito, Arial, sans-serif`;
  if (style.nowrap) css.whiteSpace = "nowrap";
  if (style.padding !== undefined) css.padding = scalePx(typeof style.padding === "number" ? `${style.padding}px` : style.padding);
  if (style.minHeight) css.minHeight = `calc(${style.minHeight}pt * var(--lay-scale, 1))`;
  if (style.marginTop !== undefined) css.marginTop = scalePx(`${style.marginTop}px`);
  const b = style.borders;
  if (b === "all") css.border = BORDER;
  else if (b === "none") css.border = "none";
  else if (b && typeof b === "object") {
    for (const side of ["top", "right", "bottom", "left"]) {
      if (b[side]) css[`border${side[0].toUpperCase()}${side.slice(1)}`] = b[side] === true ? BORDER : b[side];
    }
  }
  return css;
}

const mergeStyle = (...styles) => Object.assign({}, ...styles.filter(Boolean));

// ---------- legends (written from the scheme's bands) ----------
const fmt = (n) => String(round(n, 2));

export function legendLines(bands, { max = 100, percent = true } = {}) {
  const sorted = [...(bands || [])].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.map((band, i) => {
    const lowPct = band.minPercent;
    const low = percent ? lowPct : (lowPct / 100) * max;
    const prev = i === 0 ? null : sorted[i - 1].minPercent;
    const high = percent ? (prev === null ? 100 : prev - 1) : prev === null ? max : (prev / 100) * max - 0.01;
    let range;
    if (percent && (!Number.isInteger(lowPct) || (prev !== null && !Number.isInteger(prev)))) {
      range = prev === null ? `${fmt(low)}% and above` : `${fmt(low)}% to under ${fmt(prev)}%`;
    } else {
      range = `${fmt(low)}-${fmt(high)}${percent ? "%" : ""}`;
    }
    return { range, label: band.label, remark: band.remark || null };
  });
}

function ruleScopeText(rule) {
  const { minCoefficient: lo, maxCoefficient: hi } = rule;
  if (lo !== undefined && lo !== null && hi !== undefined && hi !== null) return lo === hi ? `Coefficient ${lo}` : `Coefficients ${lo} to ${hi}`;
  if (hi !== undefined && hi !== null) return `Coefficient ${hi} and below`;
  return `Coefficient ${lo} and above`;
}

// Lines such as "Coefficient 3 and below: CVWA from 90%" for every band that differs from the base bands
export function ruleNotes(scheme) {
  const base = new Map((scheme.subjectBands || []).map((b) => [b.label, b.minPercent]));
  const notes = [];
  for (const rule of scheme.subjectBandRules || []) {
    const diffs = (rule.bands || []).filter((b) => base.has(b.label) && base.get(b.label) !== b.minPercent);
    if (diffs.length) notes.push(`${ruleScopeText(rule)}: ${diffs.map((b) => `${b.label} from ${fmt(b.minPercent)}%`).join(", ")}`);
  }
  return notes;
}

function legendOf(kind, scheme = {}) {
  if (kind === "overall") return { lines: legendLines(scheme.overallBands, { max: scheme.overallMax || 100, percent: false }), notes: [] };
  return { lines: legendLines(scheme.subjectBands), notes: ruleNotes(scheme) };
}

// ---------- scope ----------
export function withDerived(data) {
  const school = data.school || {};
  const contact = [school.address, school.phone ? `Tel: ${school.phone}` : null].filter(Boolean).join(" - ");
  const student = data.student || {};
  const groups = (data.groups || []).map((g) => ({
    ...g,
    title: g.name ? (/subject/i.test(g.name) ? g.name : `${g.name} SUBJECTS`) : "SUBJECTS",
  }));
  return {
    ...data,
    school: { ...school, contact },
    student: { ...student, sex: student.gender ? String(student.gender).charAt(0).toUpperCase() : "" },
    groups,
  };
}

// ---------- expansion ----------
function colsOf(cols, assessmentCount) {
  const out = [];
  for (const c of cols) {
    const n = c.eachAssessment ? assessmentCount : 1;
    for (let i = 0; i < n; i++) out.push(Number(c.w) || 1);
  }
  const total = out.reduce((a, b) => a + b, 0) || 1;
  return out.map((w) => round((w / total) * 100, 3));
}

function spanOf(span, { total, free, assessmentCount }) {
  if (span === undefined || span === null) return 1;
  if (typeof span === "number") return Math.max(1, span);
  if (span === "all") return total;
  if (span === "rest") return Math.max(1, free);
  const m = /^(\d+)\+A$/.exec(String(span));
  return m ? Number(m[1]) + assessmentCount : 1;
}

function listFor(name, scope) {
  if (name === "groups") return (scope.groups || []).filter((g) => (g.subjects || []).length > 0);
  if (name === "subjects") return scope.group ? scope.group.subjects || [] : scope.subjects || [];
  return [];
}

function cellContent(cell, scope, style) {
  const base = cell.parts
    ? cell.parts.filter((p) => !p.showIf || truthy(p.showIf, scope)).map((p) => ({ text: renderTemplate(p.text, scope), css: cssOf(p.style), inline: !!p.inline }))
    : cell.text !== undefined ? [{ text: renderTemplate(cell.text, scope), css: {}, inline: false }] : [];
  const out = { parts: base };
  if (cell.image) {
    const src = resolvePath(cell.image, scope);
    out.image = { src: isBlank(src) ? null : String(src), height: cell.imageHeight || 48 };
  }
  if (cell.legend) out.legend = { ...legendOf(cell.legend, scope.scheme), columns: cell.legendColumns || 1 };
  if (cell.tone) {
    const v = resolvePath(cell.tone, scope);
    out.tone = v === true ? "pass" : v === false ? "fail" : null;
  }
  out.css = cssOf(style);
  return out;
}

function expandCanvas(block, data, blockIndex = 0) {
  const items = (block.items || []).map((item, itemIndex) => {
    const out = { at: `b${blockIndex}:i${itemIndex}`, kind: item.kind, x: item.x, y: item.y, w: item.w, h: item.h, rotate: item.rotate || 0, flipH: !!item.flipH, valign: item.valign || "top", fill: item.fill || null, grayscale: !!item.grayscale };
    if (item.line) out.line = { color: item.line.color || "#000", width: Number(item.line.width) || 0.75 };
    if (item.image) {
      const src = resolvePath(item.image, data);
      out.src = isBlank(src) ? null : String(src);
    }
    if (item.paragraphs) {
      out.paragraphs = item.paragraphs.map((p) => ({
        align: p.align || "left",
        runs: (p.runs || []).filter((r) => !r.showIf || truthy(r.showIf, data)).map((r) => ({ text: renderTemplate(r.text, data), css: cssOf(r.style) })),
      }));
    }
    return out;
  });
  return { kind: "canvas", gap: block.gap ?? 0, heightPt: Number(block.height) || 0, items };
}

function expandBlock(block, blockIndex, data, warnings) {
  if (block.type === "rule") return { kind: "rule", gap: block.gap ?? 4, thickness: block.thickness || 2 };
  if (block.type === "text") {
    return { kind: "text", gap: block.gap ?? 4, text: renderTemplate(block.text, data), css: cssOf(block.style) };
  }
  if (block.type === "canvas") return expandCanvas(block, data, blockIndex);
  if (block.type !== "grid") {
    warnings.push(`Block ${blockIndex + 1}: unknown type "${block.type}".`);
    return null;
  }

  const assessments = data.assessments || [];
  const assessmentCount = assessments.length;
  const widths = colsOf(block.cols || [], assessmentCount);
  const total = widths.length;
  const rows = [];
  const carry = new Array(total).fill(0); // columns still taken by a cell with rowSpan from an earlier row

  // src says where a cell sits in the layout JSON (block : row path : cell), so a designer can edit it
  const emitRow = (row, scope, path) => {
    const style = mergeStyle(block.cellStyle, row.style);
    // cells first, so spans can be resolved against what the row really holds
    const raw = [];
    (row.cells || []).forEach((cell, cellIndex) => {
      if (cell.eachAssessment) {
        for (const a of assessments) {
          const s2 = { ...scope, assessment: a, score: scope.subject?.scores ? scope.subject.scores[a.key] : undefined };
          raw.push({ cell, cellIndex, scope: s2, each: true });
        }
      } else raw.push({ cell, cellIndex, scope, each: false });
    });
    const taken = carry.filter((n) => n > 0).length;
    const fixed = raw.reduce((sum, r) => sum + (r.each || r.cell.span === "rest" ? (r.each ? 1 : 0) : spanOf(r.cell.span, { total, free: 0, assessmentCount })), 0);
    const free = total - taken - fixed;

    const out = [];
    let col = 0;
    let used = 0;
    const placed = [];
    for (const r of raw) {
      while (col < total && carry[col] > 0) col++;
      const colSpan = r.each ? 1 : spanOf(r.cell.span, { total, free, assessmentCount });
      const rowSpan = Math.max(1, Number(r.cell.rowSpan) || 1);
      const content = cellContent(r.cell, r.scope, mergeStyle(style, r.cell.style));
      out.push({ colSpan, rowSpan, src: `b${blockIndex}:${path.join(".")}:${r.cellIndex}`, unmapped: r.cell.unmapped || null, ...content });
      placed.push({ col, colSpan, rowSpan });
      col += colSpan;
      used += colSpan;
    }
    if (used + taken !== total) {
      warnings.push(`Block ${blockIndex + 1}, row ${rows.length + 1}: the cells cover ${used + taken} of ${total} columns.`);
    }
    for (let c = 0; c < total; c++) if (carry[c] > 0) carry[c]--;
    for (const p of placed) {
      if (p.rowSpan > 1) for (let c = p.col; c < Math.min(total, p.col + p.colSpan); c++) carry[c] = p.rowSpan - 1;
    }
    rows.push({ heightPt: row.height || null, cells: out });
  };

  const walk = (items, scope, path) => {
    (items || []).forEach((item, index) => {
      if (item.showIf && !truthy(item.showIf, scope)) return;
      if (item.repeat) {
        const key = item.repeat === "groups" ? "group" : "subject";
        for (const el of listFor(item.repeat, scope)) walk(item.rows, { ...scope, [key]: el }, [...path, index]);
      } else emitRow(item, scope, [...path, index]);
    });
  };
  walk(block.rows, data, []);

  return { kind: "grid", gap: block.gap ?? 6, widths, rows };
}

// Rough height of a card in "table rows" (used to shrink a card that would not fit one page when printed).
export function estimateWeight(blocks) {
  let w = 0;
  for (const b of blocks) {
    w += (b.gap || 0) / 20;
    if (b.kind === "rule") w += 0.2;
    else if (b.kind === "canvas") w += b.heightPt / 11;
    else if (b.kind === "text") w += 1.3;
    else {
      for (const r of b.rows) {
        let rowW = 1;
        if (r.heightPt) rowW = Math.max(rowW, r.heightPt / 11);
        for (const c of r.cells) if (c.legend) rowW = Math.max(rowW, (c.legend.lines.length + c.legend.notes.length) / (c.rowSpan || 1));
        w += rowW;
      }
    }
  }
  return w;
}

// A card with many subjects is shrunk when printed so that it stays on one A4 page.
// page.fit = { rowPx, offsetPx } says how tall this layout is at scale 1 (height = weight * rowPx + offsetPx),
// measured in a browser per layout. Without it the layout's own printScale is used.
const PAGE_MM = { A4: [210, 297] };
export function fitScale(page, weight) {
  if (!page.fit) return page.printScale;
  const [w, h] = PAGE_MM[page.size] || PAGE_MM.A4;
  const heightMm = (page.orientation === "landscape" ? w : h) - 2 * page.marginMm;
  const capacityPx = ((heightMm * 96) / 25.4) * 0.97;
  const natural = Math.max(1, weight * page.fit.rowPx + page.fit.offsetPx);
  return round(Math.max(0.5, Math.min(page.printScale, capacityPx / natural)), 3);
}

export function expandLayout(layout, rawData) {
  const data = withDerived(rawData || {});
  data.images = data.images || {};
  const warnings = [];
  const blocks = (layout.blocks || []).map((b, i) => expandBlock(b, i, data, warnings)).filter(Boolean);
  const page = { size: "A4", orientation: "portrait", marginMm: 10, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 9, scale: 1, printScale: 0.9, ...(layout.page || {}) };
  const weight = estimateWeight(blocks);
  return { page: { ...page, printScale: fitScale(page, weight) }, blocks, warnings, weight };
}

// ---------- validation (used by tests now; by the template review screen later) ----------
export function validateLayout(layout, { assessments = [{ key: "A" }] } = {}) {
  const problems = [];
  if (!layout || typeof layout !== "object") return ["The layout is not an object."];
  if (layout.version !== LAYOUT_VERSION) problems.push(`Unsupported layout version ${layout.version}.`);
  if (!Array.isArray(layout.blocks) || layout.blocks.length === 0) problems.push("The layout has no blocks.");

  const checkText = (text, scopeNames, where) => {
    for (const m of String(text ?? "").matchAll(TOKEN)) {
      const path = m[1].split("|")[0].trim();
      const known = CARD_PATHS.has(path)
        || (path.startsWith("subject.scores.") && scopeNames.has("subject"))
        || [...scopeNames].some((s) => SCOPED_PATHS[s]?.has(path));
      if (!known) problems.push(`${where}: unknown or out-of-place field "${path}".`);
      for (const f of m[1].split("|").slice(1)) {
        const name = f.split(":")[0].trim();
        if (!FILTERS[name]) problems.push(`${where}: unknown filter "${name}".`);
      }
    }
  };

  const walkRows = (items, scopeNames, where) => {
    (items || []).forEach((item, i) => {
      const here = `${where}, row ${i + 1}`;
      if (item.repeat) {
        if (!["groups", "subjects"].includes(item.repeat)) problems.push(`${here}: unknown repeat "${item.repeat}".`);
        const next = new Set(scopeNames);
        next.add(item.repeat === "groups" ? "group" : "subject");
        walkRows(item.rows, next, here);
        return;
      }
      if (!Array.isArray(item.cells)) problems.push(`${here}: a row needs "cells".`);
      for (const [j, cell] of (item.cells || []).entries()) {
        const cellScope = new Set(scopeNames);
        if (cell.eachAssessment) cellScope.add("assessment");
        const w = `${here}, cell ${j + 1}`;
        if (cell.text !== undefined) checkText(cell.text, cellScope, w);
        for (const p of cell.parts || []) {
          checkText(p.text, cellScope, w);
          if (p.showIf) checkText(`{{${String(p.showIf).replace(/^!/, "")}}}`, cellScope, `${w} (showIf)`);
        }
        if (cell.image && !CARD_PATHS.has(cell.image) && !/^images\.[A-Za-z0-9_]+$/.test(cell.image)) problems.push(`${w}: unknown image field "${cell.image}".`);
        if (cell.legend && !["subject", "overall"].includes(cell.legend)) problems.push(`${w}: unknown legend "${cell.legend}".`);
        if (cell.tone && !CARD_PATHS.has(cell.tone)) problems.push(`${w}: unknown tone field "${cell.tone}".`);
      }
    });
  };

  (layout.blocks || []).forEach((b, i) => {
    const where = `Block ${i + 1}`;
    if (b.type === "grid") {
      if (!Array.isArray(b.cols) || !b.cols.length) problems.push(`${where}: a grid needs "cols".`);
      else if (b.cols.some((c) => !(Number(c.w) > 0))) problems.push(`${where}: every column needs a width above 0.`);
      walkRows(b.rows, new Set(), where);
    } else if (b.type === "canvas") {
      for (const [k, item] of (b.items || []).entries()) {
        const w = `${where}, item ${k + 1}`;
        if (!["text", "box", "line", "image"].includes(item.kind)) problems.push(`${w}: unknown kind "${item.kind}".`);
        if (item.image && !CARD_PATHS.has(item.image) && !/^images\.[A-Za-z0-9_]+$/.test(item.image)) problems.push(`${w}: unknown image field "${item.image}".`);
        for (const p of item.paragraphs || []) for (const r of p.runs || []) checkText(r.text, new Set(), w);
      }
    } else if (b.type === "text") checkText(b.text, new Set(), where);
    else if (b.type !== "rule") problems.push(`${where}: unknown type "${b.type}".`);
  });

  // layout arithmetic with a sample of assessments
  if (!problems.length) {
    const subject = { name: "S", scores: {}, teachers: [] };
    const sample = { assessments, groups: [{ name: "G", subjects: [subject] }], subjects: [subject], scheme: {}, summary: {} };
    const result = expandLayout(layout, sample);
    problems.push(...result.warnings);
  }
  return problems;
}
