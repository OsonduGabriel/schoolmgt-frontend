import MarksEntry from "../results/MarksEntry";

// Teachers enter marks for the subjects and classes they are assigned to.
export default function TeacherResults() {
  return (
    <div className="card pad">
      <div className="page-head"><h2>Enter marks</h2></div>
      <MarksEntry mode="teacher" />
    </div>
  );
}
