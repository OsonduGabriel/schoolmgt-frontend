import { useEffect, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getStudentsByClass } from "../../api/studentApi";
import { getReportCard, TERMS, currentSession, isValidSession } from "../../api/resultApi";
import { getReportData, getClassReportData } from "../../api/reportDataApi";
import { getErrorMessage } from "../../api/api";
import useScheme from "../../hooks/useScheme";
import TermSession from "./TermSession";
import ReportCardView from "./ReportCardView";
import SchemeReportCard from "./SchemeReportCard";
import LayoutRenderer from "../../layout/LayoutRenderer.jsx";
import { BUILT_IN_LAYOUTS, layoutById, defaultLayoutId } from "../../layout/index.js";
import { listTemplates, getTemplate } from "../../api/templateApi";
import useCardImages from "../../hooks/useCardImages";
import { getSchool } from "../../api/schoolApi";

// Admin: pick a class, a student, a term and a session, and view / print the report card.
// A school with a grading scheme gets cards drawn from the scheme (sequences, coefficients, groups)
// with a design to choose from, and can print the whole class in one go. A school without one
// keeps the earlier CA /40 + Exam /60 card.
export default function ReportCardLookup() {
  const { scheme, loading: schemeLoading } = useScheme();
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [term, setTerm] = useState(TERMS[0]);
  const [session, setSession] = useState(currentSession());
  const [design, setDesign] = useState("");
  const [card, setCard] = useState(null);
  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [templates, setTemplates] = useState([]);
  const [tpl, setTpl] = useState(null); // the chosen uploaded template, with its layout

  // uploaded Excel designs; the one in use is the default
  useEffect(() => { listTemplates().then(setTemplates).catch(() => {}); }, []);
  const [schoolDesign, setSchoolDesign] = useState(""); // the ready-made template the school chose
  useEffect(() => { getSchool().then((s) => setSchoolDesign(s.cardDesign || "")).catch(() => {}); }, []);
  const activeTpl = templates.find((t) => t.isActive);
  const designId = design || (activeTpl ? `tpl:${activeTpl.id}` : layoutById(schoolDesign) ? schoolDesign : defaultLayoutId(scheme));
  const tplId = designId.startsWith("tpl:") ? designId.slice(4) : null;
  useEffect(() => {
    let alive = true;
    if (!tplId) { setTpl(null); return undefined; }
    getTemplate(tplId).then((t) => alive && setTpl(t)).catch((e) => alive && setError(getErrorMessage(e)));
    return () => { alive = false; };
  }, [tplId]);
  const images = useCardImages(tplId ? tpl : null);
  const layout = tplId ? tpl?.layout || null : layoutById(designId);
  const withImages = (c) => ({ ...c, images: { ...(c.images || {}), ...images } });

  useEffect(() => { getClasses().then(setClasses).catch((e) => setError(getErrorMessage(e))); }, []);

  const clear = () => { setCard(null); setBatch(null); setError(""); };

  function chooseClass(id) {
    setClassId(id);
    setStudentId("");
    setStudents([]);
    clear();
    if (id) getStudentsByClass(id).then(setStudents).catch((e) => setError(getErrorMessage(e)));
  }

  async function run(action) {
    clear();
    setLoading(true);
    try {
      await action();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const view = () => run(async () => setCard(scheme ? await getReportData(studentId, term, session) : await getReportCard(studentId, term, session)));
  const viewClass = () => run(async () => setBatch(await getClassReportData({ classId, term, session })));

  if (schemeLoading) return <p className="state">Loading...</p>;

  const validSession = isValidSession(session);

  return (
    <div>
      <div className="filters no-print">
        <label>Class
          <select value={classId} onChange={(e) => chooseClass(e.target.value)}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </select>
        </label>
        <label>Student
          <select value={studentId} onChange={(e) => { setStudentId(e.target.value); clear(); }} disabled={!classId}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.admissionNumber})</option>)}
          </select>
        </label>
        <TermSession term={term} session={session} onTerm={(t) => { setTerm(t); clear(); }} onSession={(s) => { setSession(s); clear(); }} />
        {scheme && (
          <label>Card design
            <select value={designId} onChange={(e) => setDesign(e.target.value)}>
              {templates.map((t) => <option key={t.id} value={`tpl:${t.id}`}>{t.name} (uploaded){t.isActive ? " - in use" : ""}</option>)}
              {BUILT_IN_LAYOUTS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </label>
        )}
        <button className="btn btn--primary btn--sm filters__btn" onClick={view} disabled={!studentId || !validSession || loading}>
          {loading ? "Loading..." : "View report card"}
        </button>
        {scheme && (
          <button className="btn btn--outline btn--sm filters__btn" onClick={viewClass} disabled={!classId || !validSession || loading}>
            Whole class
          </button>
        )}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {batch ? (
        batch.cards.length === 0 ? <p className="state">This class has no students.</p> : (
          <div>
            <div className="rc-actions no-print">
              <span className="hint">{batch.cards.length} cards, one A4 page each, best position first.</span>
              <button className="btn btn--outline btn--sm" onClick={() => window.print()}>Print all</button>
            </div>
            {batch.cards.map((c) => (
              <div className="lay-sheet" key={c.student.id}>
                {layout ? <LayoutRenderer layout={layout} data={withImages(c)} /> : <p className="state">Loading design...</p>}
              </div>
            ))}
          </div>
        )
      ) : card ? (
        scheme ? (layout ? <SchemeReportCard card={withImages(card)} layout={layout} /> : <p className="state">Loading design...</p>) : <ReportCardView data={card} />
      ) : !error && <p className="state">Choose a student, term and session, then view the report card.</p>}
    </div>
  );
}
