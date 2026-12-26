// Frankvic-style card (after "Report Card F1 1st Term"): one column per sequence (SEQ1, SEQ2 ... of
// the term), AV (average of the sequences), coefficient and total per subject, subjects grouped
// (ARTS / SCIENCE / OTHER) with a total and average per group, a grand total, the result summary,
// the remark and appreciation keys, discipline, council decision and signatures.
// The sequence columns, the groups and both keys are generated from the school's own grading
// scheme and class subject list; nothing about SEQ1 or CVWA is typed in below.

const L = { align: "left" };
const LABEL = { fill: "#f2f2f2", bold: true, align: "left" };

export const FRANKVIC_LAYOUT = {
  version: 1,
  name: "Frankvic card (sequences, coefficients, groups)",
  page: { size: "A4", orientation: "portrait", marginMm: 8, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 8.5, scale: 1, printScale: 0.9, fit: { rowPx: 19.7, offsetPx: -63 } },
  blocks: [
    {
      type: "grid", gap: 0,
      cellStyle: { align: "center", valign: "middle", size: 8, bold: true, upper: true },
      cols: [{ w: 34 }, { w: 32 }, { w: 34 }],
      rows: [
        { height: 64, cells: [
          { text: "REPUBLIC OF CAMEROON\nMINISTRY OF SECONDARY EDUCATION\n{{school.name}}\n{{school.contact}}" },
          { image: "images.logo", imageHeight: 62 },
          { text: "REPUBLIQUE DU CAMEROUN\nMINISTERE DES ENSEIGNEMENTS SECONDAIRES\n{{school.name}}\n{{school.contact}}" },
        ] },
        { showIf: "school.motto", cells: [{ text: "Motto: {{school.motto}}", span: "all", style: { size: 8, upper: false } }] },
      ],
    },
    { type: "rule", gap: 4, thickness: 2 },
    {
      type: "grid", gap: 4,
      cellStyle: { borders: "all", align: "center", valign: "middle", size: 11, bold: true, fill: "#d9d9d9", padding: "3px 6px" },
      cols: [{ w: 1 }],
      rows: [
        { showIf: "!annual", cells: [{ text: "{{term.name|upper}} PROGRESS REPORT CARD" }] },
        { showIf: "annual", cells: [{ text: "ANNUAL REPORT CARD" }] },
      ],
    },
    {
      type: "grid", gap: 4,
      cellStyle: { borders: "all", align: "left", padding: "2px 5px" },
      cols: [{ w: 16 }, { w: 27 }, { w: 10 }, { w: 15 }, { w: 15 }, { w: 17 }],
      rows: [
        { cells: [
          { text: "FULL NAMES", style: LABEL }, { text: "{{student.fullName}}", span: 3, style: { bold: true, upper: true } },
          { text: "REG. NO", style: LABEL }, { text: "{{student.admissionNumber}}", style: { bold: true } },
        ] },
        { cells: [
          { text: "DATE OF BIRTH", style: LABEL }, { text: "{{student.dateOfBirth|date}}" },
          { text: "SEX", style: LABEL }, { text: "{{student.sex}}" },
          { text: "CLASS", style: LABEL }, { text: "{{student.className}}", style: { bold: true } },
        ] },
        { cells: [
          { text: "ACADEMIC YEAR", style: LABEL }, { text: "{{term.session}}" },
          { text: "TERM", style: LABEL }, { text: "{{term.name}}" },
          { text: "CLASS SIZE", style: LABEL }, { text: "{{summary.classSize}}" },
        ] },
        { cells: [
          { text: "ROLL NO", style: LABEL }, { text: "{{student.rollNo}}" },
          { text: "REPEATER", style: LABEL }, { text: "{{student.repeater|yesno}}" },
          { text: "CLASS MASTER", style: LABEL }, { text: "{{student.classMaster}}" },
        ] },
      ],
    },
    {
      type: "grid", gap: 6,
      cellStyle: { borders: "all", align: "center", valign: "middle", padding: "2px 4px" },
      cols: [{ w: 27 }, { w: 17 }, { w: 6, eachAssessment: true }, { w: 7 }, { w: 5 }, { w: 8 }, { w: 7 }, { w: 9 }],
      rows: [
        { style: { fill: "#a6a6a6", bold: true, size: 8 }, cells: [
          { text: "SUBJECTS", style: L }, { text: "TEACHER'S NAME" },
          { eachAssessment: true, parts: [{ text: "{{assessment.label}}" }, { text: "/{{assessment.maxScore}}", style: { bold: false, size: 7 } }] },
          { parts: [{ text: "AV" }, { text: "/{{scheme.overallMax}}", style: { bold: false, size: 7 } }] },
          { text: "COEF" }, { text: "TOTAL" }, { text: "SUBJECT RANK" }, { text: "REMARKS" },
        ] },
        { repeat: "groups", rows: [
          { style: { fill: "#d9d9d9", bold: true, align: "left" }, cells: [{ text: "{{group.title}}", span: "all" }] },
          { repeat: "subjects", rows: [{ cells: [
            { text: "{{subject.name|upper}}", style: L },
            { text: "{{subject.teacher}}", style: { size: 7.5, upper: true, align: "left" } },
            { eachAssessment: true, text: "{{score|trim:2}}" },
            { text: "{{subject.average|fixed:2}}" },
            { text: "{{subject.coefficient}}" },
            { text: "{{subject.total|fixed:2}}", style: { bold: true } },
            { text: "{{subject.rank|ordinal}}" },
            { text: "{{subject.remark}}", style: { bold: true } },
          ] }] },
          { style: { fill: "#eeeeee", bold: true }, cells: [
            { text: "TOTAL", span: "2+A", style: { align: "right" } },
            { text: "" },
            { text: "{{group.totalCoef}}" },
            { text: "{{group.totalMarks|fixed:2}}" },
            { text: "Average: {{group.average|fixed:2|dash}}", span: "rest" },
          ] },
        ] },
        { style: { fill: "#bfbfbf", bold: true }, cells: [
          { text: "GRAND TOTAL", span: "2+A", style: { align: "right" } },
          { text: "" },
          { text: "{{summary.totalCoef}}" },
          { text: "{{summary.grandTotal|fixed:2|dash}}" },
          { text: "Average: {{summary.average|fixed:2|dash}} / {{scheme.overallMax}}", span: "rest" },
        ] },
      ],
    },
    {
      type: "grid", gap: 6,
      cellStyle: { borders: "all", align: "center", valign: "middle", padding: "2px 5px" },
      cols: [{ w: 28 }, { w: 22 }, { w: 28 }, { w: 22 }],
      rows: [
        { showIf: "!annual", style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "TERM'S RESULT SUMMARY", span: "all" }] },
        { showIf: "!annual", style: { fill: "#d9d9d9", bold: true }, cells: [{ text: "STUDENT'S RESULTS", span: 2 }, { text: "CLASS PROFILE", span: 2 }] },
        { showIf: "!annual", cells: [
          { text: "Class size", style: L }, { text: "{{summary.classSize}}", style: { bold: true } },
          { text: "% Passed", style: L }, { text: "{{profile.percentPassed|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "!annual", cells: [
          { text: "Total marks", style: L }, { text: "{{summary.grandTotal|fixed:2|dash}} / {{summary.maxTotal}}", style: { bold: true } },
          { text: "Class average", style: L }, { text: "{{profile.average|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "!annual", cells: [
          { text: "Average", style: L }, { text: "{{summary.average|fixed:2|dash}} / {{scheme.overallMax}}", style: { bold: true } },
          { text: "Highest average", style: L }, { text: "{{profile.highest|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "!annual", cells: [
          { text: "Position", style: L },
          { parts: [{ text: "{{summary.positionOrdinal|dash}}", inline: true, style: { size: 10.5 } }, { text: " of {{summary.classSize}}", inline: true, style: { bold: false, size: 8 } }], style: { bold: true } },
          { text: "Lowest average", style: L }, { text: "{{profile.lowest|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "!annual", cells: [
          { text: "Appreciation", style: L }, { text: "{{summary.appreciation}}", style: { bold: true } },
          { text: "Honour roll", style: L }, { text: "{{summary.honourRoll|yesno}}", style: { bold: true } },
        ] },
        { showIf: "!annual", cells: [
          { parts: [{ text: "Passed in ", inline: true }, { text: "{{summary.passedSubjects}}/{{summary.subjectCount}}", inline: true, style: { bold: true } }, { text: " subjects", inline: true }], style: L },
          { text: "{{summary.passed|passfail}}", tone: "summary.passed", style: { bold: true, size: 11 } },
          { text: "Pass mark", style: L }, { text: "{{scheme.passMark}} / {{scheme.overallMax}}", style: { bold: true } },
        ] },
      ],
    },
    {
      type: "grid", gap: 0,
      cellStyle: { borders: "all", align: "center", valign: "middle", padding: "2px 5px" },
      cols: [{ w: 20 }, { w: 12 }, { w: 20 }, { w: 12 }, { w: 24 }, { w: 12 }],
      rows: [
        { showIf: "annual", style: { fill: "#a6a6a6", bold: true }, cells: [{ text: "TERM'S RESULT SUMMARY", span: "all" }] },
        { showIf: "annual", style: { fill: "#d9d9d9", bold: true }, cells: [{ text: "STUDENT'S RESULTS", span: 4 }, { text: "CLASS PROFILE", span: 2 }] },
        { showIf: "annual", cells: [
          { text: "Class size", style: L }, { text: "{{summary.classSize}}", style: { bold: true } }, { text: "", span: 2 },
          { text: "% Passed", style: L }, { text: "{{profile.percentPassed|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "annual", cells: [
          { text: "1st term average", style: L }, { text: "{{annual.term1Average|fixed:2|dash}}", style: { bold: true } },
          { text: "1st term position", style: L }, { text: "{{annual.term1Position|dash}}" },
          { text: "Class average", style: L }, { text: "{{profile.average|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "annual", cells: [
          { text: "2nd term average", style: L }, { text: "{{annual.term2Average|fixed:2|dash}}", style: { bold: true } },
          { text: "2nd term position", style: L }, { text: "{{annual.term2Position|dash}}" },
          { text: "Highest average", style: L }, { text: "{{profile.highest|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "annual", cells: [
          { text: "3rd term average", style: L }, { text: "{{annual.term3Average|fixed:2|dash}}", style: { bold: true } },
          { text: "3rd term position", style: L }, { text: "{{annual.term3Position|dash}}" },
          { text: "Lowest average", style: L }, { text: "{{profile.lowest|fixed:2|dash}}", style: { bold: true } },
        ] },
        { showIf: "annual", cells: [
          { text: "Annual average", style: { align: "left", bold: true } }, { text: "{{annual.average|fixed:2|dash}}", style: { bold: true, size: 12 } },
          { text: "Annual position", style: { align: "left", bold: true } }, { text: "{{annual.position|dash}}", style: { bold: true } },
          { text: "Pass mark", style: L }, { text: "{{scheme.passMark}} / {{scheme.overallMax}}", style: { bold: true } },
        ] },
        { showIf: "annual", cells: [
          { text: "Passed in {{summary.passedSubjects}}/{{summary.subjectCount}} subjects", style: L },
          { text: "{{annual.appreciation}}", style: { bold: true } },
          { text: "{{annual.decision}}", span: 2, tone: "annual.passed", style: { bold: true, size: 13 } },
          { text: "Honour roll", style: L }, { text: "{{summary.honourRoll|yesno}}", style: { bold: true } },
        ] },
        { showIf: "summary.workHardIn", cells: [{ text: "Work hard in: {{summary.workHardIn|join}}", span: "all", style: { align: "left", bold: true } }] },
      ],
    },
    {
      type: "grid", gap: 6,
      cellStyle: { borders: "all", align: "left", valign: "top", size: 8, padding: "3px 6px" },
      cols: [{ w: 1 }, { w: 1 }],
      rows: [
        { style: { fill: "#d9d9d9", bold: true, align: "center" }, cells: [{ text: "REMARKS KEY (PER SUBJECT)" }, { text: "APPRECIATION KEY (AVERAGE)" }] },
        { cells: [{ legend: "subject" }, { legend: "overall" }] },
      ],
    },
    {
      type: "grid", gap: 6,
      cellStyle: { borders: "all", align: "center", size: 8, padding: "2px 4px" },
      cols: [{ w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }, { w: 1 }],
      rows: [
        { style: { fill: "#d9d9d9", bold: true }, cells: [{ text: "DISCIPLINE", span: "all" }] },
        { style: { bold: true }, cells: [{ text: "Punishment" }, { text: "Total absences" }, { text: "Lateness (hours)" }, { text: "Suspension (days)" }, { text: "Dismissal" }] },
        { height: 14, cells: [
          { text: "{{discipline.punishment}}" }, { text: "{{discipline.absences}}" }, { text: "{{discipline.lateness}}" },
          { text: "{{discipline.suspension}}" }, { text: "{{discipline.dismissal}}" },
        ] },
      ],
    },
    {
      type: "grid", gap: 6,
      cellStyle: { borders: "all", align: "center", size: 8.5, padding: "3px 6px" },
      cols: [{ w: 1 }, { w: 1 }],
      rows: [
        { style: { fill: "#d9d9d9", bold: true }, cells: [{ text: "CLASS COUNCIL DECISION", span: "all" }] },
        { height: 84, cells: [
          { style: { align: "left", valign: "top", padding: "5px 8px" }, parts: [
            { text: "Class teacher's remark", style: { bold: true, upper: true, size: 7.5, color: "#333" } },
            { text: "{{remarks.teacher}}", style: { size: 9, minHeight: 34, marginTop: 3 } },
            { text: "Class teacher's signature", style: { size: 7.5, color: "#333", align: "center", borders: { top: true }, marginTop: 14 } },
          ] },
          { style: { align: "left", valign: "top", padding: "5px 8px" }, parts: [
            { text: "Principal's remark", style: { bold: true, upper: true, size: 7.5, color: "#333" } },
            { text: "{{remarks.principal}}", style: { size: 9, minHeight: 34, marginTop: 3 } },
            { text: "Principal's signature", style: { size: 7.5, color: "#333", align: "center", borders: { top: true }, marginTop: 14 } },
          ] },
        ] },
        { cells: [
          { text: "School resumes on: {{term.resumesOn|date}}", style: L },
          { style: L, parts: [
            { text: "Done in {{term.issuedAt}}, on {{term.issuedOn|date}}", showIf: "term.issuedAt" },
            { text: "Issued on {{term.issuedOn|date}}", showIf: "!term.issuedAt" },
          ] },
        ] },
      ],
    },
    { type: "text", gap: 4, text: "This report card is issued without cancellation.", style: { align: "center", italic: true, size: 7.5 } },
  ],
};
