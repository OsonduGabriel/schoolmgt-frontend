// Pure tests of the report-card layout engine (no browser, no network).
// Run: npm test   (node --test tests/layoutEngine.test.js)
import test from "node:test";
import assert from "node:assert/strict";
import { expandLayout, validateLayout, renderTemplate, legendLines, ruleNotes, fitScale } from "../src/layout/layoutEngine.js";
import { FRANKVIC_LAYOUT } from "../src/layout/layouts/frankvic.js";
import { LEGACY_LAYOUT, STANDARD_LAYOUT } from "../src/layout/layouts/classic.js";
import { legacyToCard } from "../src/layout/legacyAdapter.js";

const SCHEME = {
  name: "Frankvic", combineMethod: "average", overallMax: 20, passMark: 10, subjectPassMark: 10, honourRollMin: 13,
  subjectBands: [{ minPercent: 80, label: "CVWA" }, { minPercent: 70, label: "CWA" }, { minPercent: 60, label: "CA" }, { minPercent: 50, label: "CAA" }, { minPercent: 0, label: "CNA" }],
  subjectBandRules: [{ maxCoefficient: 3, bands: [{ minPercent: 90, label: "CVWA" }, { minPercent: 70, label: "CWA" }, { minPercent: 60, label: "CA" }, { minPercent: 50, label: "CAA" }, { minPercent: 0, label: "CNA" }] }],
  overallBands: [{ minPercent: 90, label: "EXCELLENT" }, { minPercent: 80, label: "VERY GOOD" }, { minPercent: 70, label: "GOOD" }, { minPercent: 60, label: "AVERAGE" }, { minPercent: 50, label: "FAIR" }, { minPercent: 30, label: "POOR" }, { minPercent: 0, label: "VERY POOR" }],
};

function subject(name, group, coef, scores, extra = {}) {
  const vals = Object.values(scores).filter((v) => v !== null);
  const average = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  return {
    subjectId: name, name, code: name.slice(0, 3), group, coefficient: coef, teachers: ["A. Teacher"], teacher: "A. Teacher",
    scores, hasMarks: vals.length > 0, average, total: average === null ? null : average * coef, rank: vals.length ? 2 : null,
    rankedStudents: 4, remark: vals.length ? "CA" : null, ...extra,
  };
}

function card(assessments = [{ key: "SEQ1", label: "SEQ1", maxScore: 20 }, { key: "SEQ2", label: "SEQ2", maxScore: 20 }]) {
  const [k1, k2] = assessments.map((a) => a.key);
  const eng = subject("ENGLISH", "ARTS", 5, { [k1]: 14, [k2]: 15 });
  const lit = subject("LITERATURE", "ARTS", 2, { [k1]: 12.5, [k2]: 11 });
  const phy = subject("PHYSICS", "SCIENCE", 4, { [k1]: 9, [k2]: null });
  const art = subject("DRAWING", "SCIENCE", 2, { [k1]: null, [k2]: null });
  return {
    school: { name: "FRANKVIC HIGH SCHOOL", address: "Mutengene", phone: "670000000", email: null, motto: null },
    term: { name: "First Term", session: "2026/2027", resumesOn: null, issuedOn: "2026-12-19", issuedAt: null },
    student: { fullName: "Ada Eze", dateOfBirth: "2012-03-04", gender: "Female", admissionNumber: "A001", className: "Form 1 A", rollNo: null, repeater: null },
    scheme: SCHEME, assessments,
    subjects: [eng, lit, phy, art],
    groups: [
      { name: "ARTS", listedCoef: 7, totalCoef: 7, totalMarks: 98.5, average: 14.07, subjects: [eng, lit] },
      { name: "SCIENCE", listedCoef: 6, totalCoef: 4, totalMarks: 36, average: 9, subjects: [phy, art] },
    ],
    summary: {
      hasResults: true, classSize: 4, subjectMax: 20, maxTotal: 260, classTotalCoef: 13, totalCoef: 11, grandTotal: 134.5,
      average: 12.23, position: 2, positionOrdinal: "2nd", subjectCount: 3, passedSubjects: 2, passed: true,
      appreciation: "AVERAGE", honourRoll: false, workHardIn: ["PHYSICS"],
    },
    profile: { average: 11.5, highest: 14.1, lowest: 8.2, percentPassed: 75 },
    remarks: { teacher: "Good work.", principal: null },
    discipline: { punishment: null, absences: null, lateness: null, suspension: null, dismissal: null },
  };
}

const textOf = (model) => model.blocks.flatMap((b) => (b.kind === "grid" ? b.rows.flatMap((r) => r.cells.map((c) => c.parts.map((p) => p.text).join(""))) : b.text ? [b.text] : []));
const gridRows = (model, i) => model.blocks.filter((b) => b.kind === "grid")[i].rows.map((r) => r.cells.map((c) => c.parts.map((p) => p.text).join("")));

test("templates and filters", () => {
  const scope = { a: 14.5, b: null, c: "2012-03-04", d: 3, e: ["x", "y"], f: true, g: 13.8333 };
  assert.equal(renderTemplate("{{a|trim:2}}", scope), "14.5");
  assert.equal(renderTemplate("{{g|trim:2}} {{g|fixed:1}}", scope), "13.83 13.8");
  assert.equal(renderTemplate("[{{b}}]", scope), "[]");
  assert.equal(renderTemplate("{{b|fixed:2|dash}}", scope), "-");
  assert.equal(renderTemplate("{{c|date}} {{d|ordinal}} {{e|join}}", scope), "04/03/2012 3rd x, y");
  assert.equal(renderTemplate("{{f|passfail}}", scope), "PASSED");
  assert.equal(renderTemplate("{{nothing.here}}", scope), "");
  assert.equal(renderTemplate("{{b|default:0}}", scope), "0");
});

test("legends are written from the scheme's bands", () => {
  const subj = legendLines(SCHEME.subjectBands).map((l) => `${l.label} ${l.range}`);
  assert.deepEqual(subj, ["CVWA 80-100%", "CWA 70-79%", "CA 60-69%", "CAA 50-59%", "CNA 0-49%"]);
  const overall = legendLines(SCHEME.overallBands, { max: 20, percent: false }).map((l) => `${l.label} ${l.range}`);
  assert.equal(overall[0], "EXCELLENT 18-20");
  assert.equal(overall[1], "VERY GOOD 16-17.99");
  assert.equal(overall[6], "VERY POOR 0-5.99");
  assert.deepEqual(ruleNotes(SCHEME), ["Coefficient 3 and below: CVWA from 90%"]);
  assert.deepEqual(ruleNotes({ ...SCHEME, subjectBandRules: [] }), []);
});

test("Frankvic card: SEQ columns, groups, totals, legend", () => {
  const model = expandLayout(FRANKVIC_LAYOUT, card());
  assert.deepEqual(model.warnings, []);
  const main = model.blocks.filter((b) => b.kind === "grid")[3];
  assert.equal(main.widths.length, 9, "2 fixed + 2 SEQ + AV, coef, total, rank, remarks");
  const rows = gridRows(model, 3);
  assert.deepEqual(rows[0], ["SUBJECTS", "TEACHER'S NAME", "SEQ1/20", "SEQ2/20", "AV/20", "COEF", "TOTAL", "SUBJECT RANK", "REMARKS"]);
  assert.equal(rows[1][0], "ARTS SUBJECTS");
  assert.deepEqual(rows[2].slice(0, 7), ["ENGLISH", "A. Teacher", "14", "15", "14.50", "5", "72.50"]);
  assert.equal(rows[3][2], "12.5");
  assert.deepEqual(rows[4], ["TOTAL", "", "7", "98.50", "Average: 14.07"]);
  assert.equal(rows[5][0], "SCIENCE SUBJECTS");
  assert.equal(rows[6][3], "", "a missing mark is blank, not 0");
  assert.equal(rows[7][4], "", "no marks, no average");
  assert.ok(rows.at(-1)[0] === "GRAND TOTAL" && rows.at(-1).includes("Average: 12.23 / 20"));

  const all = textOf(model).join("\n");
  assert.match(all, /FIRST TERM PROGRESS REPORT CARD/);
  assert.match(all, /Work hard in: PHYSICS/);
  assert.match(all, /134\.50 \/ 260/);
  assert.doesNotMatch(all, /undefined|NaN|\{\{/);

  const legends = model.blocks.flatMap((b) => (b.kind === "grid" ? b.rows.flatMap((r) => r.cells.filter((c) => c.legend)) : []));
  assert.equal(legends.length, 2);
  assert.equal(legends[0].legend.lines[0].range, "80-100%");
  assert.equal(legends[0].legend.notes[0], "Coefficient 3 and below: CVWA from 90%");
});

test("a term with three assessments still lines up", () => {
  const three = [{ key: "A", label: "SEQ3", maxScore: 20 }, { key: "B", label: "SEQ4", maxScore: 20 }, { key: "C", label: "SEQ5", maxScore: 20 }];
  const model = expandLayout(FRANKVIC_LAYOUT, card(three));
  assert.deepEqual(model.warnings, []);
  assert.equal(model.blocks.filter((b) => b.kind === "grid")[3].widths.length, 10);
});

test("rows that are not wanted are left out", () => {
  const data = card();
  data.summary.workHardIn = [];
  assert.doesNotMatch(textOf(expandLayout(FRANKVIC_LAYOUT, data)).join("\n"), /Work hard in/);
});

test("a student with no marks prints dashes and blanks", () => {
  const data = card();
  data.summary = { ...data.summary, hasResults: false, grandTotal: null, average: null, position: null, positionOrdinal: null, passed: null, appreciation: null, honourRoll: null, workHardIn: [], subjectCount: 0, passedSubjects: 0, totalCoef: 0 };
  const model = expandLayout(FRANKVIC_LAYOUT, data);
  assert.deepEqual(model.warnings, []);
  assert.doesNotMatch(textOf(model).join("\n"), /undefined|NaN|null/);
});

test("the earlier card, re-expressed as a layout, shows the earlier numbers", () => {
  const old = {
    student: { name: "Ada Eze", admissionNumber: "A001", className: "Form 1 A", gender: "Female", dateOfBirth: "2012-03-04" },
    school: { name: "S", address: "Town", phone: "1" }, term: "First Term", session: "2026/2027",
    subjects: [
      { name: "Maths", code: "MTH", teachers: ["T One", "T Two"], caScore: 30, examScore: 39.5, totalScore: 69.5, grade: "B", remark: "Very Good", rank: 1, rankedStudents: 3 },
      { name: "English", code: "ENG", teachers: [], caScore: 20, examScore: 30, totalScore: 50, grade: "C", remark: "Good", rank: 3, rankedStudents: 3 },
    ],
    total: 119.5, maxTotal: 200, average: 59.75, averageGrade: "C", averageRemark: "Good", subjectCount: 2, passMark: 40, passed: true, passedSubjects: 2,
    gradingScale: [{ min: 70, max: 100, grade: "A", remark: "Excellent" }, { min: 60, max: 69, grade: "B", remark: "Very Good" }, { min: 0, max: 59, grade: "F", remark: "Fail" }],
    classSize: 12, position: 2, classProfile: { average: 55.5, highestAverage: 70, lowestAverage: 40, percentPassed: 80 },
    teacherRemark: "Keep it up", principalRemark: "",
  };
  const model = expandLayout(LEGACY_LAYOUT, legacyToCard(old, null, "2026-12-19"));
  assert.deepEqual(model.warnings, []);
  const rows = gridRows(model, 2);
  assert.deepEqual(rows[0], ["Subjects", "Teacher's name", "CA/40", "Exam/60", "Total/100", "Subject rank", "Grade", "Remarks"]);
  assert.deepEqual(rows[1], ["ENGLISH", "", "20", "30", "50", "3rd", "C", "Good"], "sorted by name");
  assert.deepEqual(rows[2], ["MATHS", "T One / T Two", "30", "39.5", "69.5", "1st", "B", "Very Good"]);
  assert.deepEqual(rows[3], ["TOTAL MARKS", "119.5", "Average: 59.75 / 100"]);
  const summary = gridRows(model, 3);
  assert.equal(summary[5][1], "59.75 / 100");
  assert.equal(summary[6][1], "2nd of 12");
  const key = model.blocks.filter((b) => b.kind === "grid")[3].rows[2].cells[2];
  assert.equal(key.rowSpan, 6);
  assert.deepEqual(key.legend.lines.map((l) => `${l.label} ${l.range} ${l.remark}`), ["A 70-100% Excellent", "B 60-69% Very Good", "F 0-59% Fail"]);
  const all = textOf(model).join("\n");
  assert.match(all, /PASSED/);
  assert.match(all, /Passed in 2\/2 subjects/);
  assert.match(all, /Issued on 19\/12\/2026/);
});

test("every built-in layout is valid", () => {
  for (const l of [FRANKVIC_LAYOUT, STANDARD_LAYOUT, LEGACY_LAYOUT]) {
    assert.deepEqual(validateLayout(l, { assessments: [{ key: "A" }, { key: "B" }] }), [], l.name);
    assert.deepEqual(validateLayout(l, { assessments: [{ key: "A" }, { key: "B" }, { key: "C" }, { key: "D" }] }), [], l.name);
  }
});

test("validation finds mistakes", () => {
  const bad = {
    version: 1,
    blocks: [{ type: "grid", cols: [{ w: 1 }, { w: 1 }], rows: [
      { cells: [{ text: "{{student.nope}}" }, { text: "{{subject.name}}" }] },
      { cells: [{ text: "{{school.name|shout}}" }] },
    ] }],
  };
  const problems = validateLayout(bad).join("\n");
  assert.match(problems, /student\.nope/);
  assert.match(problems, /subject\.name/);
  assert.match(problems, /shout/);
  const short = { version: 1, blocks: [{ type: "grid", cols: [{ w: 1 }, { w: 1 }, { w: 1 }], rows: [{ cells: [{ text: "a" }, { text: "b" }] }] }] };
  assert.match(validateLayout(short).join("\n"), /cover 2 of 3 columns/);
  assert.match(validateLayout({ version: 2, blocks: [] }).join("\n"), /version/);
});

test("the standard card reads grading-scheme data", () => {
  const data = card([{ key: "CA", label: "CA", maxScore: 40 }, { key: "EXAM", label: "EXAM", maxScore: 60 }]);
  data.summary.subjectMax = 100;
  const model = expandLayout(STANDARD_LAYOUT, data);
  assert.deepEqual(model.warnings, []);
  assert.deepEqual(gridRows(model, 2)[0], ["Subjects", "Teacher's name", "CA/40", "EXAM/60", "Total/100", "Subject rank", "Remarks"]);
});

test("a card with many subjects is shrunk for printing, a short one is not", () => {
  const many = (n) => {
    const data = card();
    const extra = Array.from({ length: n }, (_, i) => subject(`EXTRA ${i}`, "ARTS", 2, { SEQ1: 10, SEQ2: 12 }));
    data.subjects = [...data.subjects, ...extra];
    data.groups[0] = { ...data.groups[0], subjects: [...data.groups[0].subjects, ...extra] };
    return data;
  };
  const few = expandLayout(FRANKVIC_LAYOUT, card()).page.printScale;
  const lots = expandLayout(FRANKVIC_LAYOUT, many(14)).page.printScale;
  assert.equal(few, 0.9, "keeps the layout's own print scale");
  assert.ok(lots < few && lots >= 0.5, `shrunk to ${lots}`);
  assert.equal(fitScale({ printScale: 0.8, marginMm: 10, size: "A4" }, 500), 0.8, "no fit data, no change");
  assert.equal(fitScale({ printScale: 1, marginMm: 10, size: "A4", fit: { rowPx: 20, offsetPx: 0 } }, 1000), 0.5, "never below 0.5");
});

test("place and resumption date entered by the admin appear on the cards; without them the footer falls back", () => {
  const withDetail = card();
  withDetail.term = { ...withDetail.term, issuedAt: "Mutengene", resumesOn: "2027-01-05" };
  for (const layout of [FRANKVIC_LAYOUT, STANDARD_LAYOUT]) {
    const model = expandLayout(layout, withDetail);
    assert.deepEqual(model.warnings, [], layout.name);
    const all = textOf(model).join("\n");
    assert.match(all, /Done in Mutengene, on 19\/12\/2026/, layout.name);
    assert.doesNotMatch(all, /Issued on 19/, layout.name);
  }
  assert.match(textOf(expandLayout(FRANKVIC_LAYOUT, withDetail)).join("\n"), /School resumes on: 05\/01\/2027/);
  assert.match(textOf(expandLayout(STANDARD_LAYOUT, withDetail)).join("\n"), /School resumes on 05\/01\/2027\./);

  const without = textOf(expandLayout(FRANKVIC_LAYOUT, card())).join("\n");
  assert.match(without, /Issued on 19\/12\/2026/);
  assert.doesNotMatch(without, /Done in/);
  assert.match(without, /School resumes on: $/m, "label stays, value blank");
  assert.deepEqual(validateLayout({ version: 1, blocks: [{ type: "grid", cols: [{ w: 1 }], rows: [{ cells: [{ parts: [{ text: "x", showIf: "term.nope" }] }] }] }] }).length, 1);
});

test("canvas blocks: floating text, line and picture are expanded and validated", () => {
  const layout = {
    version: 1, name: "c", page: { size: "A4", marginMm: 8 },
    blocks: [
      { type: "canvas", gap: 0, height: 60, items: [
        { kind: "text", x: 5, y: 4, w: 50, h: 20, valign: "top", paragraphs: [{ align: "center", runs: [{ text: "{{term.name|upper}} CARD", style: { size: 14, bold: true, font: "Cambria" } }, { text: "Done in {{term.issuedAt}}", showIf: "term.issuedAt" }] }] },
        { kind: "line", x: 0, y: 30, w: 100, h: 1, line: { color: "#000", width: 2 } },
        { kind: "image", x: 60, y: 2, w: 20, h: 40, image: "images.img1", rotate: 20, flipH: true },
      ] },
      { type: "grid", gap: 0, cols: [{ w: 1 }], rows: [{ cells: [{ text: "x" }] }] },
    ],
  };
  assert.deepEqual(validateLayout(layout), []);
  const m = expandLayout(layout, { term: { name: "First Term" }, images: { img1: "data:image/png;base64,AA" } });
  const canvas = m.blocks[0];
  assert.equal(canvas.kind, "canvas");
  assert.equal(canvas.items[0].paragraphs[0].runs.length, 1); // the showIf run is hidden without issuedAt
  assert.equal(canvas.items[0].paragraphs[0].runs[0].text, "FIRST TERM CARD");
  assert.match(canvas.items[0].paragraphs[0].runs[0].css.fontFamily, /Cambria/);
  assert.equal(canvas.items[2].src, "data:image/png;base64,AA");
  assert.equal(canvas.items[2].flipH, true);
  assert.ok(m.weight > 5);
  const none = expandLayout(layout, { term: { name: "First" }, images: {} });
  assert.equal(none.blocks[0].items[2].src, null);
});
