import { useState } from "react";
import SchemeSettings from "../grading/SchemeSettings";
import ClassSubjects from "../grading/ClassSubjects";

const TABS = [
  { id: "scheme", label: "Grading scheme" },
  { id: "subjects", label: "Class subjects" },
];

// Admin: how marks are combined (scheme) and which subjects and coefficients each class has.
export default function Grading() {
  const [tab, setTab] = useState("scheme");

  return (
    <div className="card pad">
      <div className="page-head"><h2>Grading</h2></div>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id}
            className={"tab" + (tab === t.id ? " is-active" : "")} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "scheme" && <SchemeSettings />}
      {tab === "subjects" && <ClassSubjects />}
    </div>
  );
}
