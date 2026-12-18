import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../api/api";
import { getStudents } from "../../api/studentApi";
import { getTeachers } from "../../api/teacherApi";
import { getClasses, classLabel } from "../../api/classApi";
import { getSubjects } from "../../api/subjectApi";
import { getAttendance } from "../../api/attendanceApi";
import { todayLocal } from "../attendance/attendanceUi";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

const ICONS = {
  students: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 5v1h14v-1c0-3-3-5-7-5Z",
  teachers: "M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8l-6 3.3-6-3.3Z",
  classes: "M3 5h8v6H3V5Zm10 0h8v6h-8V5ZM3 13h8v6H3v-6Zm10 0h8v6h-8v-6Z",
  subjects: "M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3V3Zm3 2v11h9V6a1 1 0 0 0-1-1H8Zm0 13a1 1 0 0 0 0 2h9v-2H8Z",
};

function StatTile({ to, label, value, tone, icon, loading }) {
  return (
    <Link to={to} className={`dash-stat dash-stat--${tone}`}>
      <span className="dash-stat__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26"><path d={ICONS[icon]} fill="currentColor" /></svg>
      </span>
      <span className="dash-stat__body">
        <span className="dash-stat__n">{loading ? "…" : value ?? "–"}</span>
        <span className="dash-stat__l">{label}</span>
      </span>
    </Link>
  );
}

function PandaMark() {
  return (
    <svg viewBox="0 0 64 64" width="84" height="84" aria-hidden="true" className="dash-hero__panda">
      <circle cx="16" cy="14" r="8" fill="#111" /><circle cx="48" cy="14" r="8" fill="#111" />
      <circle cx="32" cy="29" r="19" fill="#fff" />
      <ellipse cx="23.5" cy="27" rx="5.2" ry="6.8" fill="#111" transform="rotate(20 23.5 27)" />
      <ellipse cx="40.5" cy="27" rx="5.2" ry="6.8" fill="#111" transform="rotate(-20 40.5 27)" />
      <circle cx="24" cy="27" r="1.9" fill="#fff" /><circle cx="40" cy="27" r="1.9" fill="#fff" />
      <ellipse cx="32" cy="35" rx="3" ry="2.1" fill="#111" />
      <path d="M10 44 Q21 40 32 44 Q43 40 54 44 V59 Q43 55 32 59 Q21 55 10 59 Z" fill="#f5a524" />
      <path d="M12 46 Q21.5 42.7 31 46 V56.5 Q21.5 53.7 12 56.5 Z" fill="#fffaf0" />
      <path d="M33 46 Q42.5 42.7 52 46 V56.5 Q42.5 53.7 33 56.5 Z" fill="#fffaf0" />
      <path d="M32 44 V59" stroke="#d98e12" strokeWidth="1.4" />
      <circle cx="12.5" cy="46.5" r="4" fill="#111" /><circle cx="51.5" cy="46.5" r="4" fill="#111" />
    </svg>
  );
}

export default function AdminDashboard() {
  const { user, school } = useAuth();
  const [data, setData] = useState({ students: null, teachers: null, classes: null, subjects: null, attendance: null });
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Independent panels: one failing request must not blank the others.
      const jobs = {
        students: getStudents(),
        teachers: getTeachers(),
        classes: getClasses(),
        subjects: getSubjects(),
        attendance: getAttendance({ date: todayLocal() }),
      };
      const keys = Object.keys(jobs);
      const settled = await Promise.allSettled(Object.values(jobs));
      if (cancelled) return;

      const next = {};
      const errs = [];
      settled.forEach((r, i) => {
        if (r.status === "fulfilled") next[keys[i]] = Array.isArray(r.value) ? r.value : [];
        else {
          next[keys[i]] = null;
          errs.push(`${keys[i]}: ${getErrorMessage(r.reason)}`);
        }
      });
      setData(next);
      setProblems(errs);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const { students, teachers, classes, subjects, attendance } = data;

  const att = useMemo(() => {
    if (!attendance) return null;
    const c = { Present: 0, Late: 0, Absent: 0 };
    attendance.forEach((a) => { if (c[a.status] !== undefined) c[a.status] += 1; });
    const marked = c.Present + c.Late + c.Absent;
    return { ...c, marked, rate: pct(c.Present + c.Late, marked) };
  }, [attendance]);

  const perClass = useMemo(() => {
    if (!students || !classes) return [];
    const counts = new Map();
    students.forEach((s) => counts.set(s.classId, (counts.get(s.classId) || 0) + 1));
    const rows = classes.map((c) => ({ id: c.id, label: classLabel(c), count: counts.get(c.id) || 0, capacity: c.capacity }));
    const unassigned = counts.get(null) || counts.get(undefined) || 0;
    if (unassigned) rows.push({ id: "none", label: "Unassigned", count: unassigned });
    return rows.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [students, classes]);

  const maxCount = Math.max(1, ...perClass.map((r) => Math.max(r.count, r.capacity || 0)));

  const gender = useMemo(() => {
    if (!students) return null;
    const male = students.filter((s) => /^m/i.test(s.gender || "")).length;
    const female = students.filter((s) => /^f/i.test(s.gender || "")).length;
    return { male, female, total: male + female };
  }, [students]);

  const recent = useMemo(() => {
    if (!students) return [];
    const classById = new Map((classes || []).map((c) => [c.id, c]));
    return students.slice(0, 5).map((s) => ({ ...s, className: classLabel(classById.get(s.classId)) }));
  }, [students, classes]);

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const emptySchool = !loading && students && classes && students.length === 0 && classes.length === 0;

  return (
    <div className="dash">
      <section className="dash-hero">
        <div>
          <p className="dash-hero__date">{today}</p>
          <h2>{greeting()}, {user.firstName}!</h2>
          <p className="dash-hero__sub">{school ? `${school.name} at a glance.` : "Your school at a glance."}</p>
          <div className="dash-hero__actions">
            <Link to="/admin/attendance" className="btn btn--primary btn--sm">Mark attendance</Link>
            <Link to="/admin/students" className="btn btn--ghost btn--sm">Add student</Link>
            <Link to="/admin/results" className="btn btn--ghost btn--sm">Enter results</Link>
          </div>
        </div>
        <PandaMark />
      </section>

      {problems.length > 0 && (
        <p className="notice notice--warn" role="alert">Some figures could not load ({problems.join("; ")}).</p>
      )}

      {emptySchool && (
        <div className="card pad dash-start">
          <h3>Let&apos;s set up your school</h3>
          <ol>
            <li><Link to="/admin/classes">Create your classes</Link></li>
            <li><Link to="/admin/subjects">Add subjects</Link></li>
            <li><Link to="/admin/teachers">Add teachers and assign them to classes</Link></li>
            <li><Link to="/admin/students">Enrol students</Link></li>
          </ol>
        </div>
      )}

      <section className="dash-stats">
        <StatTile to="/admin/students" label="Students" value={students?.length} tone="navy" icon="students" loading={loading} />
        <StatTile to="/admin/teachers" label="Teachers" value={teachers?.length} tone="amber" icon="teachers" loading={loading} />
        <StatTile to="/admin/classes" label="Classes" value={classes?.length} tone="green" icon="classes" loading={loading} />
        <StatTile to="/admin/subjects" label="Subjects" value={subjects?.length} tone="blue" icon="subjects" loading={loading} />
      </section>

      <div className="dash-grid">
        <section className="card pad">
          <div className="dash-head"><h3>Attendance today</h3><Link to="/admin/attendance">Open</Link></div>
          {loading ? <p className="state">Loading...</p> : !att ? <p className="state state--error">Could not load attendance.</p> :
            att.marked === 0 ? (
              <div className="dash-empty">
                <p>No attendance has been marked today.</p>
                <Link to="/admin/attendance" className="btn btn--primary btn--sm">Mark attendance</Link>
              </div>
            ) : (
              <>
                <div className="dash-rate"><span className="dash-rate__n">{att.rate}%</span><span className="muted-line">attended ({att.marked} marked)</span></div>
                <div className="dash-bar" role="img" aria-label={`${att.Present} present, ${att.Late} late, ${att.Absent} absent`}>
                  <span className="seg seg--present" style={{ width: `${pct(att.Present, att.marked)}%` }} />
                  <span className="seg seg--late" style={{ width: `${pct(att.Late, att.marked)}%` }} />
                  <span className="seg seg--absent" style={{ width: `${pct(att.Absent, att.marked)}%` }} />
                </div>
                <ul className="dash-legend">
                  <li><i className="dot dot--present" />Present <b>{att.Present}</b></li>
                  <li><i className="dot dot--late" />Late <b>{att.Late}</b></li>
                  <li><i className="dot dot--absent" />Absent <b>{att.Absent}</b></li>
                </ul>
              </>
            )}
        </section>

        <section className="card pad">
          <div className="dash-head"><h3>Students by gender</h3></div>
          {loading ? <p className="state">Loading...</p> : !gender || gender.total === 0 ? <p className="muted-line">No students yet.</p> : (
            <>
              <div className="dash-bar">
                <span className="seg seg--navy" style={{ width: `${pct(gender.male, gender.total)}%` }} />
                <span className="seg seg--amber" style={{ width: `${pct(gender.female, gender.total)}%` }} />
              </div>
              <ul className="dash-legend">
                <li><i className="dot dot--navy" />Male <b>{gender.male}</b> ({pct(gender.male, gender.total)}%)</li>
                <li><i className="dot dot--amber" />Female <b>{gender.female}</b> ({pct(gender.female, gender.total)}%)</li>
              </ul>
            </>
          )}
        </section>

        <section className="card pad dash-wide">
          <div className="dash-head"><h3>Students per class</h3><Link to="/admin/classes">Manage classes</Link></div>
          {loading ? <p className="state">Loading...</p> : perClass.length === 0 ? <p className="muted-line">No classes yet.</p> : (
            <ul className="dash-bars">
              {perClass.map((r) => (
                <li key={r.id}>
                  <span className="dash-bars__label">{r.label}</span>
                  <span className="dash-bars__track">
                    <span className="dash-bars__fill" style={{ width: `${pct(r.count, maxCount)}%` }} />
                    {r.capacity ? <span className="dash-bars__cap" style={{ left: `${pct(r.capacity, maxCount)}%` }} title={`Capacity ${r.capacity}`} /> : null}
                  </span>
                  <span className="dash-bars__n">{r.count}{r.capacity ? ` / ${r.capacity}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card pad dash-wide">
          <div className="dash-head"><h3>Recently added students</h3><Link to="/admin/students">View all</Link></div>
          {loading ? <p className="state">Loading...</p> : recent.length === 0 ? <p className="muted-line">No students yet.</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Admission no.</th><th>Class</th></tr></thead>
                <tbody>
                  {recent.map((s) => (
                    <tr key={s.id}><td>{s.firstName} {s.lastName}</td><td>{s.admissionNumber}</td><td>{s.className}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
