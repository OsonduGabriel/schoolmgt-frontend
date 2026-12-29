import { useState } from "react";
import MarksEntry from "../results/MarksEntry";
import SchemeMarksEntry from "../results/SchemeMarksEntry";
import RemarksEntry from "../results/RemarksEntry";
import ConductEntry from "../results/ConductEntry";
import SubjectAnalysis from "../results/SubjectAnalysis";
import useScheme from "../../hooks/useScheme";

const TABS = [
  { id: "entry", label: "Enter marks" },
  { id: "remarks", label: "Remarks" },
  { id: "analysis", label: "Subject analysis" },
  { id: "conduct", label: "Discipline & attendance" },
];

// Teachers enter marks for the subjects and classes they are assigned to, and write the class
// teacher's remark that is printed on the report cards of the classes they teach.
export default function TeacherResults() {
  const [tab, setTab] = useState("entry");
  const { scheme, loading } = useScheme();

  return (
    <div className="card pad">
      <div className="page-head"><h2>Results</h2></div>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id}
            className={"tab" + (tab === t.id ? " is-active" : "")} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "entry" && (loading ? <p className="state">Loading...</p>
        : scheme ? <SchemeMarksEntry mode="teacher" /> : <MarksEntry mode="teacher" />)}
      {tab === "remarks" && <RemarksEntry mode="teacher" />}
      {tab === "conduct" && <ConductEntry />}
      {tab === "analysis" && <SubjectAnalysis />}
    </div>
  );
}
