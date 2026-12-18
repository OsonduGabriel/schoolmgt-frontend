import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../api/api";
import { getMyAssignments } from "../../api/assignmentApi";
import { getClassStudents, classLabel } from "../../api/classApi";
import { getAttendance } from "../../api/attendanceApi";
import { todayLocal } from "../attendance/attendanceUi";
import { StatTile, PandaMark, greeting, pct, longToday } from "../../components/dash/DashKit";

export default function TeacherDashboard() {
  const { user, school } = useAuth();
  const [assignments, setAssignments] = useState(null);
  const [sizes, setSizes] = useState({}); // classId -> number of students (missing = could not load)
  const [attendance, setAttendance] = useState(null);
  const [problems, setProblems] = useState([]);
  const [fatal, setFatal] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let mine;
      try {
        mine = await getMyAssignments();
      } catch (e) {
        if (!cancelled) { setFatal(getErrorMessage(e)); setLoading(false); }
        return;
      }
      if (cancelled) return;
      setAssignments(mine);

      const classIds = [...new Set(mine.map((a) => a.classId))];
      // Independent panels: one failing request must not blank the others.
      const [att, ...stu] = await Promise.allSettled([
        getAttendance({ date: todayLocal() }),
        ...classIds.map((id) => getClassStudents(id)),
      ]);
      if (cancelled) return;

      const errs = [];
      if (att.status === "fulfilled") setAttendance(Array.isArray(att.value) ? att.value : []);
      else errs.push(`attendance: ${getErrorMessage(att.reason)}`);

      const nextSizes = {};
      stu.forEach((r, i) => {
        if (r.status === "fulfilled") nextSizes[classIds[i]] = Array.isArray(r.value) ? r.value.length : 0;
        else errs.push(`students: ${getErrorMessage(r.reason)}`);
      });
      setSizes(nextSizes);
      setProblems([...new Set(errs)]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // One row per class I teach, with the subjects I teach there.
  const myClasses = useMemo(() => {
    const map = new Map();
    (assignments || []).forEach((a) => {
      if (!map.has(a.classId)) map.set(a.classId, { id: a.classId, cls: a.class, subjects: [] });
      if (a.subject) map.get(a.classId).subjects.push(a.subject);
    });
    return [...map.values()]
      .map((c) => ({ ...c, label: classLabel(c.cls), subjects: c.subjects.sort((x, y) => x.name.localeCompare(y.name)) }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [assignments]);

  const subjectCount = useMemo(() => new Set((assignments || []).map((a) => a.subjectId)).size, [assignments]);
  const totalStudents = myClasses.reduce((n, c) => n + (sizes[c.id] || 0), 0);

  // Attendance marked today, only for my classes.
  const today = useMemo(() => {
    if (!attendance) return null;
    const mine = new Set(myClasses.map((c) => c.id));
    const c = { Present: 0, Late: 0, Absent: 0 };
    const markedByClass = {};
    attendance.forEach((a) => {
      const cid = a.Student?.classId;
      if (!mine.has(cid) || c[a.status] === undefined) return;
      c[a.status] += 1;
      markedByClass[cid] = (markedByClass[cid] || 0) + 1;
    });
    const marked = c.Present + c.Late + c.Absent;
    return { ...c, marked, rate: pct(c.Present + c.Late, marked), markedByClass };
  }, [attendance, myClasses]);

  const waiting = today ? myClasses.filter((c) => !today.markedByClass[c.id] && sizes[c.id] > 0) : [];
  const noAssignments = !loading && !fatal && myClasses.length === 0;

  return (
    <div className="dash">
      <section className="dash-hero">
        <div>
          <p className="dash-hero__date">{longToday()}</p>
          <h2>{greeting()}, {user.firstName}!</h2>
          <p className="dash-hero__sub">{school ? `${school.name}. ` : ""}Here is your teaching day at a glance.</p>
          <div className="dash-hero__actions">
            <Link to="/teacher/attendance" className="btn btn--primary btn--sm">Mark attendance</Link>
            <Link to="/teacher/results" className="btn btn--ghost btn--sm">Enter results</Link>
          </div>
        </div>
        <PandaMark />
      </section>

      {fatal && <p className="notice notice--warn" role="alert">Could not load your classes: {fatal}</p>}
      {problems.length > 0 && (
        <p className="notice notice--warn" role="alert">Some figures could not load ({problems.join("; ")}).</p>
      )}

      {noAssignments && (
        <div className="card pad dash-start">
          <h3>No classes assigned yet</h3>
          <p className="muted-line">Ask your school administrator to assign you a subject and class. They will appear here and in Results.</p>
        </div>
      )}

      {!fatal && (
        <section className="dash-stats">
          <StatTile label="My subjects" value={subjectCount} tone="amber" icon="subjects" loading={loading} />
          <StatTile label="My classes" value={myClasses.length} tone="green" icon="classes" loading={loading} />
          <StatTile label="My students" value={totalStudents} tone="navy" icon="students" loading={loading} />
          <StatTile to="/teacher/attendance" label="Marked today" value={today ? today.marked : undefined} tone="blue" icon="check" loading={loading} />
        </section>
      )}

      {waiting.length > 0 && (
        <p className="notice notice--warn">
          Attendance not yet marked today for: <b>{waiting.map((c) => c.label).join(", ")}</b>. <Link to="/teacher/attendance">Mark now</Link>
        </p>
      )}

      {!fatal && !noAssignments && (
        <div className="dash-grid">
          <section className="card pad">
            <div className="dash-head"><h3>Attendance today</h3><Link to="/teacher/attendance">Open</Link></div>
            {loading ? <p className="state">Loading...</p> : !today ? <p className="state state--error">Could not load attendance.</p> :
              today.marked === 0 ? (
                <div className="dash-empty">
                  <p>No attendance has been marked today in your classes.</p>
                  <Link to="/teacher/attendance" className="btn btn--primary btn--sm">Mark attendance</Link>
                </div>
              ) : (
                <>
                  <div className="dash-rate"><span className="dash-rate__n">{today.rate}%</span><span className="muted-line">attended ({today.marked} marked)</span></div>
                  <div className="dash-bar" role="img" aria-label={`${today.Present} present, ${today.Late} late, ${today.Absent} absent`}>
                    <span className="seg seg--present" style={{ width: `${pct(today.Present, today.marked)}%` }} />
                    <span className="seg seg--late" style={{ width: `${pct(today.Late, today.marked)}%` }} />
                    <span className="seg seg--absent" style={{ width: `${pct(today.Absent, today.marked)}%` }} />
                  </div>
                  <ul className="dash-legend">
                    <li><i className="dot dot--present" />Present <b>{today.Present}</b></li>
                    <li><i className="dot dot--late" />Late <b>{today.Late}</b></li>
                    <li><i className="dot dot--absent" />Absent <b>{today.Absent}</b></li>
                  </ul>
                </>
              )}
          </section>

          <section className="card pad">
            <div className="dash-head"><h3>Marked today by class</h3></div>
            {loading ? <p className="state">Loading...</p> : (
              <ul className="dash-bars">
                {myClasses.map((c) => {
                  const size = sizes[c.id];
                  const marked = today?.markedByClass[c.id] || 0;
                  return (
                    <li key={c.id}>
                      <span className="dash-bars__label">{c.label}</span>
                      <span className="dash-bars__track">
                        <span className="dash-bars__fill" style={{ width: `${size ? pct(marked, size) : 0}%` }} />
                      </span>
                      <span className="dash-bars__n">{today ? marked : "–"}{size !== undefined ? ` / ${size}` : ""}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card pad dash-wide">
            <div className="dash-head"><h3>My classes and subjects</h3><Link to="/teacher/results">Enter results</Link></div>
            {loading ? <p className="state">Loading...</p> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Class</th><th>Students</th><th>Subjects I teach</th></tr></thead>
                  <tbody>
                    {myClasses.map((c) => (
                      <tr key={c.id}>
                        <td><b>{c.label}</b></td>
                        <td>{sizes[c.id] ?? "–"}</td>
                        <td><span className="chips">{c.subjects.map((s) => <span className="chip" key={s.id}>{s.name}</span>)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
