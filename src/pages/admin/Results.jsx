import { useState } from "react";
import { Link } from "react-router-dom";
import MarksEntry from "../results/MarksEntry";
import SchemeMarksEntry from "../results/SchemeMarksEntry";
import ClassSummary from "../results/ClassSummary";
import SchemeClassSummary from "../results/SchemeClassSummary";
import ReportCardLookup from "../results/ReportCardLookup";
import RemarksEntry from "../results/RemarksEntry";
import ConductEntry from "../results/ConductEntry";
import SubjectAnalysis from "../results/SubjectAnalysis";
import TermDetails from "../results/TermDetails";
import TranscriptLookup from "../results/TranscriptLookup";
import CardTemplates from "../results/CardTemplates";
import useScheme from "../../hooks/useScheme";

const TABS = [
  { id: "entry", label: "Enter marks" },
  { id: "class", label: "Class results" },
  { id: "analysis", label: "Subject analysis" },
  { id: "remarks", label: "Remarks" },
  { id: "conduct", label: "Discipline & attendance" },
  { id: "term", label: "Term details" },
  { id: "card", label: "Report cards" },
  { id: "designs", label: "Card designs" },
  { id: "transcript", label: "Transcripts" },
];

export default function Results() {
  const [tab, setTab] = useState("entry");
  // With a grading scheme, marks are entered per assessment (SEQ1, SEQ2 ...) and combined with coefficients.
  // Without one, the earlier CA /40 + Exam /60 screens are used.
  const { scheme, loading } = useScheme();

  const pick = (withScheme, without) => (loading ? <p className="state">Loading...</p> : scheme ? withScheme : without);

  return (
    <div className="card pad">
      <div className="page-head no-print"><h2>Results</h2></div>
      <div className="tabs no-print" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id}
            className={"tab" + (tab === t.id ? " is-active" : "")} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {!loading && !scheme && (tab === "entry" || tab === "class") && (
        <p className="notice no-print" role="status">
          Marks are entered as CA out of 40 and Exam out of 60. To use sequences and subject coefficients instead, set up a grading scheme under{" "}
          <Link to="/admin/grading">Grading</Link>.
        </p>
      )}
      {!loading && scheme && tab === "card" && (
        <p className="notice no-print" role="status">
          Report cards are drawn from the grading scheme ({scheme.name}): sequences, coefficients and the position come from the marks entered under Enter marks.
        </p>
      )}
      {!loading && scheme && tab === "transcript" && (
        <p className="notice no-print" role="status">
          Transcripts show the grading scheme marks for each term. Terms that only have earlier CA /40 + Exam /60 marks are shown in that form.
        </p>
      )}

      {tab === "entry" && pick(<SchemeMarksEntry mode="admin" />, <MarksEntry mode="admin" />)}
      {tab === "class" && pick(<SchemeClassSummary />, <ClassSummary />)}
      {tab === "analysis" && <SubjectAnalysis />}
      {tab === "remarks" && <RemarksEntry mode="admin" />}
      {tab === "conduct" && <ConductEntry />}
      {tab === "term" && <TermDetails />}
      {tab === "card" && <ReportCardLookup />}
      {tab === "designs" && <CardTemplates />}
      {tab === "transcript" && <TranscriptLookup />}
    </div>
  );
}
