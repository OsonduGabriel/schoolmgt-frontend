// The classic card: heading, student details, one table of subjects, the term's result summary with
// the grading key and class profile, then the class council decision. This is the card the app has
// always printed (CA /40 + Exam /60), written as a layout.
//   withGrade = true : "Grade" and "Remarks" columns (the old results table has both)
//   withGrade = false: one "Remarks" column holding the scheme's band label (grading-scheme data)

const LABEL = { align: "left" };
const VALUE = { bold: true };

export function buildClassicLayout({ name, withGrade }) {
  const subjectCols = [{ w: 26 }, { w: 17 }, { w: 7, eachAssessment: true }, { w: 8 }, { w: 8 }];
  if (withGrade) subjectCols.push({ w: 7 }, { w: 14 });
  else subjectCols.push({ w: 16 });

  const subjectHead = [
    { text: "Subjects", style: LABEL },
    { text: "Teacher's name" },
    { eachAssessment: true, parts: [{ text: "{{assessment.label}}" }, { text: "/{{assessment.maxScore}}", style: { bold: false, size: 7.5 } }] },
    { parts: [{ text: "Total" }, { text: "/{{summary.subjectMax}}", style: { bold: false, size: 7.5 } }] },
    { text: "Subject rank" },
  ];
  if (withGrade) subjectHead.push({ text: "Grade" });
  subjectHead.push({ text: "Remarks" });

  const subjectRow = [
    { text: "{{subject.name|upper}}", style: LABEL },
    { text: "{{subject.teacher}}", style: { size: 8.25, upper: true } },
    { eachAssessment: true, text: "{{score|trim:2}}" },
    { text: "{{subject.total|trim:2}}", style: VALUE },
    { text: "{{subject.rank|ordinal|dash}}" },
  ];
  if (withGrade) subjectRow.push({ text: "{{subject.grade}}", style: VALUE });
  subjectRow.push({ text: "{{subject.remark}}" });

  return {
    version: 1,
    name,
    page: { size: "A4", orientation: "portrait", marginMm: 10, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 9.75, scale: 1, printScale: 0.88, fit: { rowPx: 22.6, offsetPx: -46 } },
    blocks: [
      {
        type: "grid", gap: 0,
        cellStyle: { align: "center", size: 8.25, bold: true, upper: true, valign: "top", padding: "0 8px" },
        cols: [{ w: 1 }, { w: 1 }],
        rows: [{
          cells: [
            { parts: [{ text: "REPUBLIC OF CAMEROON\nMINISTRY OF SECONDARY EDUCATION" }, { text: "{{school.name}}", style: { size: 10.5 } }, { text: "{{school.contact}}" }] },
            { parts: [{ text: "REPUBLIQUE DU CAMEROUN\nMINISTERE DES ENSEIGNEMENTS SECONDAIRES" }, { text: "{{school.name}}", style: { size: 10.5 } }, { text: "{{school.contact}}" }] },
          ],
        }],
      },
      { type: "rule", gap: 6, thickness: 3 },
      { type: "text", gap: 4, text: "{{term.name|upper}} PROGRESS REPORT CARD", style: { align: "center", bold: true, size: 13.5 } },
      {
        type: "grid", gap: 8,
        cellStyle: { size: 9, align: "left", padding: "1px 6px 1px 0", valign: "top" },
        cols: [{ w: 13 }, { w: 20 }, { w: 14 }, { w: 18 }, { w: 14 }, { w: 21 }],
        rows: [
          { cells: [
            { text: "Full names:", style: { color: "#333" } }, { text: "{{student.fullName}}", style: { bold: true, upper: true } },
            { text: "Date of birth:", style: { color: "#333" } }, { text: "{{student.dateOfBirth|date}}" },
            { text: "Reg. no:", style: { color: "#333" } }, { text: "{{student.admissionNumber}}", style: { bold: true, upper: true } },
          ] },
          { cells: [
            { text: "Class:", style: { color: "#333" } }, { text: "{{student.className|dash}}", style: { bold: true, upper: true } },
            { text: "Sex:", style: { color: "#333" } }, { text: "{{student.sex}}" },
            { text: "Academic year:", style: { color: "#333" } }, { text: "{{term.session}}" },
          ] },
          { cells: [
            { text: "Roll no:", style: { color: "#333" } }, { text: "{{student.rollNo}}" },
            { text: "Repeater:", style: { color: "#333" } }, { text: "{{student.repeater|yesno}}" },
            { text: "Class master:", style: { color: "#333" } }, { text: "{{student.classMaster}}" },
          ] },
        ],
      },
      {
        type: "grid", gap: 8,
        cellStyle: { borders: "all", align: "center", size: 9, padding: "3px 6px" },
        cols: subjectCols,
        rows: [
          { style: { fill: "#a6a6a6", bold: true }, cells: subjectHead },
          { repeat: "subjects", rows: [{ cells: subjectRow }] },
          { style: { fill: "#d0d0d0", bold: true }, cells: [
            { text: "TOTAL MARKS", span: "2+A", style: LABEL },
            { text: "{{summary.grandTotal|trim:2}}" },
            { text: "Average: {{summary.average|fixed:2|dash}} / {{summary.subjectMax}}", span: "rest", style: { align: "right" } },
          ] },
        ],
      },
      {
        type: "grid", gap: 8,
        cellStyle: { borders: "all", align: "center", size: 9, padding: "3px 6px" },
        cols: [{ w: 21 }, { w: 15 }, { w: 14 }, { w: 14 }, { w: 22 }, { w: 14 }],
        rows: [
          { style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "TERM'S RESULT SUMMARY", span: "all" }] },
          { style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "STUDENT'S RESULTS", span: 2 }, { text: "GRADING KEY", span: 2 }, { text: "CLASS PROFILE", span: 2 }] },
          { cells: [
            { text: "Class size", style: LABEL }, { text: "{{summary.classSize}}", style: VALUE },
            { legend: "subject", span: 2, rowSpan: 6, style: { align: "left", size: 8.25, valign: "top" } },
            { text: "% Passed", style: LABEL }, { text: "{{profile.percentPassed|fixed:2|dash}}", style: VALUE },
          ] },
          { cells: [
            { text: "Total marks", style: LABEL }, { text: "{{summary.grandTotal|trim:2}} / {{summary.maxTotal}}", style: VALUE },
            { text: "Class average", style: LABEL }, { text: "{{profile.average|fixed:2|dash}}", style: VALUE },
          ] },
          { cells: [
            { text: "Subjects taken", style: LABEL }, { text: "{{summary.subjectCount}}", style: VALUE },
            { text: "Highest average", style: LABEL }, { text: "{{profile.highest|fixed:2|dash}}", style: VALUE },
          ] },
          { cells: [
            { text: "Average", style: LABEL }, { text: "{{summary.average|fixed:2|dash}} / {{summary.subjectMax}}", style: VALUE },
            { text: "Lowest average", style: LABEL }, { text: "{{profile.lowest|fixed:2|dash}}", style: VALUE },
          ] },
          { cells: [
            { text: "Position", style: LABEL },
            { parts: [{ text: "{{summary.positionOrdinal}}", inline: true, style: { size: 10.5 } }, { text: " of {{summary.classSize}}", inline: true, style: { bold: false, size: 8.25 } }], style: VALUE },
            { text: withGrade ? "Pass mark: {{scheme.passMark}}%" : "Pass mark: {{scheme.passMark}} / {{scheme.overallMax}}", span: 2, rowSpan: 2, style: { size: 8.25, color: "#333" } },
          ] },
          { cells: [
            { text: withGrade ? "Grade" : "Appreciation", style: LABEL }, { text: "{{summary.appreciation}}", style: VALUE },
          ] },
        ],
      },
      {
        type: "grid", gap: 8,
        cellStyle: { borders: "all", align: "center", size: 8.25, padding: "2px 4px" },
        cols: [{ w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }],
        rows: [
          { showIf: "annual", style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "ANNUAL RESULTS", span: "all" }] },
          { showIf: "annual", cells: [{ text: "1st term average" }, { text: "{{annual.term1Average|fixed:2|dash}}", style: { bold: true } }, { text: "1st term position" }, { text: "{{annual.term1Position|dash}}", style: { bold: true } }] },
          { showIf: "annual", cells: [{ text: "2nd term average" }, { text: "{{annual.term2Average|fixed:2|dash}}", style: { bold: true } }, { text: "2nd term position" }, { text: "{{annual.term2Position|dash}}", style: { bold: true } }] },
          { showIf: "annual", cells: [{ text: "3rd term average" }, { text: "{{annual.term3Average|fixed:2|dash}}", style: { bold: true } }, { text: "3rd term position" }, { text: "{{annual.term3Position|dash}}", style: { bold: true } }] },
          { showIf: "annual", cells: [{ text: "Annual average" }, { text: "{{annual.average|fixed:2|dash}}", style: { bold: true, size: 11 } }, { text: "Annual position" }, { text: "{{annual.position|dash}}", style: { bold: true } }] },
          { showIf: "annual", cells: [{ text: "{{annual.decision}}", span: "all", tone: "annual.passed", style: { bold: true, size: 12 } }] },
        ],
      },
      {
        type: "grid", gap: 8,
        cellStyle: { borders: "all", align: "center", size: 8.25, padding: "2px 4px" },
        cols: [{ w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }],
        rows: [
          { style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "DISCIPLINE", span: "all" }] },
          { style: { bold: true }, cells: [{ text: "Punishment" }, { text: "Total absences" }, { text: "Lateness (hours)" }, { text: "Suspension (days)" }, { text: "Dismissal" }] },
          { height: 16, cells: [
            { text: "{{discipline.punishment}}" }, { text: "{{discipline.absences}}" }, { text: "{{discipline.lateness}}" },
            { text: "{{discipline.suspension}}" }, { text: "{{discipline.dismissal}}" },
          ] },
        ],
      },
      {
        type: "grid", gap: 8,
        cellStyle: { borders: "all", align: "center", size: 9, padding: "3px 6px" },
        cols: [{ w: 1 }, { w: 1 }],
        rows: [
          { style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "CLASS COUNCIL DECISION", span: "all" }] },
          { height: 100, cells: [
            { style: { align: "left", valign: "top", padding: "6px 8px" }, parts: [
              { text: "Class teacher's remark", style: { bold: true, upper: true, size: 8.25, color: "#333" } },
              { text: "{{remarks.teacher}}", style: { size: 9.75, minHeight: 42, marginTop: 4 } },
              { text: "Class teacher's signature", style: { size: 8.25, color: "#333", align: "center", borders: { top: true }, marginTop: 18 } },
            ] },
            { style: { align: "left", valign: "top", padding: "6px 8px" }, parts: [
              { text: "Principal's remark", style: { bold: true, upper: true, size: 8.25, color: "#333" } },
              { text: "{{remarks.principal}}", style: { size: 9.75, minHeight: 42, marginTop: 4 } },
              { text: "Principal's signature", style: { size: 8.25, color: "#333", align: "center", borders: { top: true }, marginTop: 18 } },
            ] },
          ] },
          { cells: [
            { style: { align: "left" }, parts: [
              { text: "Passed in ", inline: true },
              { text: "{{summary.passedSubjects}}/{{summary.subjectCount}}", inline: true, style: { bold: true } },
              { text: " subjects", inline: true },
            ] },
            { text: "{{summary.passed|passfail}}", tone: "summary.passed", style: { bold: true, size: 12 } },
          ] },
        ],
      },
      {
        type: "grid", gap: 6,
        cellStyle: { align: "center", italic: true, size: 8.25, borders: "none" },
        cols: [{ w: 1 }],
        rows: [{ cells: [{ parts: [
          { text: "Done in {{term.issuedAt}}, on {{term.issuedOn|date}}. ", showIf: "term.issuedAt", inline: true },
          { text: "Issued on {{term.issuedOn|date}}. ", showIf: "!term.issuedAt", inline: true },
          { text: "School resumes on {{term.resumesOn|date}}. ", showIf: "term.resumesOn", inline: true },
          { text: "This report card is issued without cancellation.", inline: true },
        ] }] }],
      },
    ],
  };
}

export const LEGACY_LAYOUT = buildClassicLayout({ name: "Classic card (CA + Exam, earlier results)", withGrade: true });
export const STANDARD_LAYOUT = buildClassicLayout({ name: "Standard card (grading scheme scores and total)", withGrade: false });
