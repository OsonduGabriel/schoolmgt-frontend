import { useState } from "react";
import MarksEntry from "../results/MarksEntry";
import ClassSummary from "../results/ClassSummary";
import ReportCardLookup from "../results/ReportCardLookup";
import RemarksEntry from "../results/RemarksEntry";
import TranscriptLookup from "../results/TranscriptLookup";

const TABS = [
  { id: "entry", label: "Enter marks" },
  { id: "class", label: "Class results" },
  { id: "remarks", label: "Remarks" },
  { id: "card", label: "Report cards" },
  { id: "transcript", label: "Transcripts" },
];

export default function Results() {
  const [tab, setTab] = useState("entry");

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
      {tab === "entry" && <MarksEntry mode="admin" />}
      {tab === "class" && <ClassSummary />}
      {tab === "remarks" && <RemarksEntry mode="admin" />}
      {tab === "card" && <ReportCardLookup />}
      {tab === "transcript" && <TranscriptLookup />}
    </div>
  );
}
