// A made-up student card, so a design can be edited and checked without real marks.
// Same shape as the report data the API returns (see layoutEngine.js for the field list).

const subject = (name, coefficient, a, b, teacher, rank) => {
  const average = (a + b) / 2;
  return {
    name, code: name.slice(0, 3).toUpperCase(), coefficient, teacher, teachers: [teacher],
    scores: { SEQ1: a, SEQ2: b }, hasMarks: true, average, total: average * coefficient, maxTotal: 20 * coefficient,
    remark: average >= 14 ? "CVWA" : average >= 10 ? "CA" : "CNA", rank, rankedStudents: 16, passed: average >= 10,
  };
};

export function sampleCard(overrides = {}) {
  const groupsRaw = [
    ["ARTS", [subject("English Language", 5, 14, 14, "MR ARREY", 3), subject("Literature", 3, 10, 15, "MRS BREANDA", 9), subject("French", 5, 10, 13, "MR DONGMO", 6)]],
    ["SCIENCE", [subject("Mathematics", 5, 3, 11, "MR EKANE", 13), subject("Biology", 3, 11, 12, "MR BATEY", 6), subject("Physics", 3, 12, 15, "MR LIONEL", 10)]],
    ["OTHER", [subject("Citizenship", 3, 14, 11, "MR JANEVIL", 11), subject("Manual Labour", 2, 17, 17, "MR AKAT", 1)]],
  ];
  const groups = groupsRaw.map(([name, subjects]) => {
    const totalCoef = subjects.reduce((a, s) => a + s.coefficient, 0);
    const totalMarks = subjects.reduce((a, s) => a + s.total, 0);
    return { name, subjects, totalCoef, totalMarks, average: totalMarks / totalCoef };
  });
  return {
    school: { name: "Your School Name", address: "Your address", phone: "670 000 000", email: "school@example.com" },
    term: { name: "First Term", session: "2026/2027", issuedOn: "2026-12-15", issuedAt: "Your town", resumesOn: "2027-01-04" },
    student: { id: "sample", fullName: "Sample Student Name", gender: "Female", dateOfBirth: "2012-03-04", admissionNumber: "S26F1012", className: "FORM 1", rollNo: "12", repeater: false, classMaster: "Sample Class Master" },
    assessments: [{ key: "SEQ1", label: "SEQ1", maxScore: 20 }, { key: "SEQ2", label: "SEQ2", maxScore: 20 }],
    scheme: {
      overallMax: 20, passMark: 10, name: "Sample",
      subjectBands: [{ label: "CVWA", minPercent: 80, remark: "Competences Very Well Acquired" }, { label: "CWA", minPercent: 70, remark: "Competences Well Acquired" }, { label: "CA", minPercent: 50, remark: "Competences Acquired" }, { label: "CNA", minPercent: 0, remark: "Competences Not Acquired" }],
      overallBands: [{ label: "EXCELLENT", minPercent: 18 }, { label: "GOOD", minPercent: 14 }, { label: "AVERAGE", minPercent: 10 }, { label: "POOR", minPercent: 0 }],
    },
    groups, subjects: groups.flatMap((g) => g.subjects),
    summary: { hasResults: true, classSize: 16, grandTotal: 273.5, maxTotal: 560, totalCoef: 29, average: 12.28, positionOrdinal: "9th", position: 9, passedSubjects: 6, subjectCount: 8, passed: true, appreciation: "AVERAGE", honourRoll: false, workHardIn: ["Mathematics"] },
    profile: { percentPassed: 75, average: 12.11, highest: 16.68, lowest: 8.02 },
    remarks: { teacher: "", principal: "" }, discipline: { absences: 2, lateness: 1 },
    images: {},
    ...overrides,
  };
}
