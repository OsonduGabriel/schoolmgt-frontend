// Puts the earlier report-card response (GET /results/report-card, CA /40 + Exam /60) into the field
// catalogue the layouts read. Pure re-arrangement: no number is calculated here.
import { ordinal } from "./format.js";

// the fixed maxima of the earlier results table (the scheme-less screens use the same constants)
const LEGACY_ASSESSMENTS = [
  { key: "CA", label: "CA", maxScore: 40 },
  { key: "EXAM", label: "Exam", maxScore: 60 },
];

export function legacyToCard(old, fallbackSchool = null, today = new Date().toISOString().slice(0, 10)) {
  const subjects = [...(old.subjects || [])]
    .sort((a, b) => String(a.name).localeCompare(String(b.name)))
    .map((s) => ({
      name: s.name,
      code: s.code,
      teachers: s.teachers || [],
      teacher: (s.teachers || []).join(" / "),
      scores: { CA: s.caScore, EXAM: s.examScore },
      hasMarks: true,
      total: s.totalScore,
      rank: s.rank,
      rankedStudents: s.rankedStudents,
      grade: s.grade,
      remark: s.remark,
    }));
  const profile = old.classProfile || {};
  return {
    school: old.school || fallbackSchool,
    term: { name: old.term, session: old.session, issuedOn: today },
    student: {
      fullName: old.student.name,
      dateOfBirth: old.student.dateOfBirth,
      gender: old.student.gender,
      admissionNumber: old.student.admissionNumber,
      className: old.student.className,
      rollNo: old.student.rollNo,
      repeater: old.student.repeater,
      classMaster: old.student.classMaster,
    },
    discipline: old.discipline || {},
    scheme: {
      passMark: old.passMark,
      subjectBands: (old.gradingScale || []).map((g) => ({ minPercent: g.min, label: g.grade, remark: g.remark })),
      subjectBandRules: [],
    },
    assessments: LEGACY_ASSESSMENTS,
    subjects,
    groups: [],
    summary: {
      hasResults: true,
      subjectMax: 100,
      classSize: old.classSize,
      grandTotal: old.total,
      maxTotal: old.maxTotal,
      average: old.average,
      position: old.position,
      positionOrdinal: ordinal(old.position),
      subjectCount: old.subjectCount,
      passedSubjects: old.passedSubjects,
      passed: old.passed,
      appreciation: [old.averageGrade, old.averageRemark ? `(${old.averageRemark})` : null].filter(Boolean).join(" "),
    },
    profile: { average: profile.average, highest: profile.highestAverage, lowest: profile.lowestAverage, percentPassed: profile.percentPassed },
    remarks: { teacher: old.teacherRemark || "", principal: old.principalRemark || "" },
  };
}
