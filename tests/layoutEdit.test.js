// node --test tests/layoutEdit.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { expandLayout, validateLayout } from "../src/layout/layoutEngine.js";
import * as E from "../src/layout/layoutEdit.js";
import { sampleCard } from "../src/layout/sampleData.js";

const cell = (text, extra = {}) => ({ text, ...extra });
const layout = () => ({
  version: 1, name: "t", page: { size: "A4", marginMm: 8 },
  blocks: [
    { type: "canvas", gap: 0, height: 40, items: [
      { kind: "text", x: 1, y: 1, w: 50, h: 10, paragraphs: [{ align: "left", runs: [{ text: "Vendor line" }] }] },
      { kind: "image", x: 60, y: 1, w: 10, h: 10, image: "images.img1" },
    ] },
    { type: "grid", gap: 0, cols: [{ w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }], rows: [
      { cells: [cell("Name:", { span: 2 }), cell("{{student.fullName|upper}}", { span: 3 })] },
      { cells: [cell("x", { unmapped: "S21", span: 5 })] },
      // a typed legend: label (cols 0-2) + percent (cols 3-4), 4 rows, the first label spans 2 rows
      { cells: [cell("Very well", { span: 3, rowSpan: 2, style: { size: 7, fill: "#eee" } }), cell("80-100%", { span: 2 })] },
      { cells: [cell("70-79%", { span: 2 })] },
      { cells: [cell("Acquired", { span: 3 }), cell("50-69%", { span: 2 })] },
      { cells: [cell("Not acquired", { span: 3 }), cell("< 50%", { span: 2 })] },
      { cells: [cell("After legend", { span: 5 })] },
    ] },
  ],
});

test("describeCell tells typed text, field, blank and legend apart", () => {
  assert.deepEqual(E.describeCell(cell("Name:")), { mode: "text", text: "Name:" });
  const f = E.describeCell(cell("{{student.fullName|upper|dash}}"));
  assert.equal(f.mode, "field"); assert.equal(f.path, "student.fullName"); assert.deepEqual(f.filters, ["upper", "dash"]);
  assert.equal(E.describeCell(cell("")).mode, "blank");
  assert.equal(E.describeCell({ legend: "subject" }).mode, "legend");
  assert.equal(E.describeCell({ parts: [{ text: "a" }] }).mode, "parts");
  assert.equal(E.describeCell(cell("Total {{summary.grandTotal}} marks")).mode, "text");
});

test("setCellContent changes only the chosen cell and never the original layout", () => {
  const l = layout();
  const before = JSON.stringify(l);
  const l2 = E.setCellContent(l, "b1:0:0", { mode: "field", path: "student.className", filters: ["upper"] });
  assert.equal(JSON.stringify(l), before);
  assert.equal(E.getCell(l2, "b1:0:0").text, "{{student.className|upper}}");
  assert.equal(E.getCell(l2, "b1:0:1").text, "{{student.fullName|upper}}");
  assert.equal(E.getCell(l2, "b1:0:0").span, 2); // spans and styles are kept
  const cleared = E.setCellContent(l2, "b1:1:0", { mode: "text", text: "Fixed" });
  assert.equal(E.getCell(cleared, "b1:1:0").unmapped, undefined);
  assert.equal(E.getCell(cleared, "b1:1:0").text, "Fixed");
});

test("unmapped cells are listed until they get content", () => {
  const l = layout();
  assert.deepEqual(E.listUnmapped(l), [{ src: "b1:1:0", address: "S21" }]);
  assert.deepEqual(E.listUnmapped(E.setCellContent(l, "b1:1:0", { mode: "blank" })), []);
});

test("text boxes: edit a run, delete an item, list them", () => {
  const l = layout();
  assert.equal(E.listItems(l).length, 2);
  assert.equal(E.itemSummary(E.getItem(l, "b0:i0")), "Vendor line");
  const l2 = E.setRunText(l, "b0:i0", 0, 0, "School of {{school.name}}");
  assert.equal(E.getItem(l2, "b0:i0").paragraphs[0].runs[0].text, "School of {{school.name}}");
  const l3 = E.deleteItem(l2, "b0:i0");
  assert.equal(E.listItems(l3).length, 1);
  assert.equal(E.getItem(l3, "b0:i0").kind, "image");
  assert.equal(E.listItems(l).length, 2);
});

test("cell flags change the style without losing the rest", () => {
  const l = E.setCellFlags(layout(), "b1:2:0", { bold: true, size: 9 });
  assert.deepEqual(E.getCell(l, "b1:2:0").style, { size: 9, fill: "#eee", bold: true });
  const l2 = E.setCellFlags(l, "b1:2:0", { bold: undefined });
  assert.equal(E.getCell(l2, "b1:2:0").style.bold, undefined);
});

test("the typed legend is found and replaced by one scheme legend cell", () => {
  const l = layout();
  const found = E.findTypedLegend(l);
  assert.deepEqual([found.block, found.firstRow, found.lastRow, found.left, found.right], [1, 2, 5, 0, 4]);
  const r = E.applySchemeLegend(l, "subject");
  assert.equal(r.rows, 4);
  const first = r.layout.blocks[1].rows[2].cells[0];
  assert.equal(first.legend, "subject"); assert.equal(first.span, 5); assert.equal(first.rowSpan, 4);
  assert.equal(r.layout.blocks[1].rows[3].cells.length, 0);
  assert.equal(r.layout.blocks[1].rows[6].cells[0].text, "After legend");
  assert.equal(E.findTypedLegend(r.layout), null);
  // the edited layout still draws every row at full width and prints the scheme's bands
  assert.deepEqual(validateLayout(r.layout), []);
  const m = expandLayout(r.layout, sampleCard());
  assert.deepEqual(m.warnings, []);
  const legendCell = m.blocks[1].rows.flatMap((x) => x.cells).find((c) => c.legend);
  assert.equal(legendCell.legend.lines.length, 4);
  assert.equal(legendCell.legend.lines[0].label, "CVWA");
});

test("a layout without a typed legend is left alone", () => {
  const l = layout();
  l.blocks[1].rows.splice(2, 4);
  assert.equal(E.findTypedLegend(l), null);
  assert.equal(E.applySchemeLegend(l), null);
});

test("expanded cells and items carry their location", () => {
  const m = expandLayout(layout(), sampleCard());
  assert.equal(m.blocks[0].items[1].at, "b0:i1");
  const srcs = m.blocks[1].rows.flatMap((r) => r.cells.map((c) => c.src));
  assert.equal(srcs[0], "b1:0:0");
  assert.ok(srcs.includes("b1:2:1"));
});

test("locations inside repeated rows point at the template cell", () => {
  const l = { version: 1, page: {}, blocks: [{ type: "grid", gap: 0, cols: [{ w: 1 }], rows: [
    { cells: [cell("head")] },
    { repeat: "subjects", rows: [{ cells: [cell("{{subject.name}}")] }] },
  ] }] };
  const m = expandLayout(l, sampleCard());
  const rows = m.blocks[0].rows;
  assert.equal(rows.length, 1 + sampleCard().subjects.length);
  assert.ok(rows.slice(1).every((r) => r.cells[0].src === "b0:1.0:0"));
  assert.equal(E.getCell(l, "b0:1.0:0").text, "{{subject.name}}");
  const edited = E.setCellContent(l, "b0:1.0:0", { mode: "field", path: "subject.teacher", filters: [] });
  assert.equal(expandLayout(edited, sampleCard()).blocks[0].rows[1].cells[0].parts[0].text, "MR ARREY");
});
