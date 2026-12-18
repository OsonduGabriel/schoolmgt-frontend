import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/api";
import { getMyProfile, getMyAttendance, getMyTranscript } from "../../api/meApi";
import { TERM_ORDER } from "../../api/resultApi";
import { classLabel } from "../../api/classApi";
import { summarize } from "./attendanceSummary";
import { StatTile, PandaMark, greeting, pct, longToday } from "../../components/dash/DashKit";

// Pick the most recent session + term that has results
function latestResults(results) {
  if (!results.length) return { label: "", rows: [] };
  const key = (r) => `${r.session}|${TERM_ORDER[r.term] ?? 0}`;
  const latest = results.map(key).sort().pop();
  const rows = results.filter((r) => key(r) === latest);
  return { label: `${rows[0].term}, ${rows[0].session}`, rows };
}

const gradeTone = (g) => (g === "A" || g === "B" ? "good" : g === "C" || g === "D" ? "mid" : "low");

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // profile failed: nothing else can load
  const [partial, setPartial] = useState([]); // attendance or results failed

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await getMyProfile();
        if (cancelled) return;
        setProfile(me);

        // The two panels are independent: one failing should not hide the other
        const [att, tr] = await Promise.allSettled([getMyAttendance(), getMyTranscript(me.id)]);
        if (cancelled) return;

        const problems = [];
        if (att.status === "fulfilled") setAttendance(att.value);
        else problems.push(`Attendance: ${getErrorMessage(att.reason)}`);
        if (tr.status === "fulfilled") setResults(tr.value.results || []);
        else problems.push(`Results: ${getErrorMessage(tr.reason)}`);
        setPartial(problems);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const stats = useMemo(() => summarize(attendance), [attendance]);
  const latest = useMemo(() => latestResults(results), [results]);

  if (loading) return <div className="card pad"><p className="state">Loading your dashboard...</p></div>;
  if (error) return <p className="notice notice--warn" role="alert">{error}</p>;

  const className = profile.SchoolClass ? classLabel(profile.SchoolClass) : "Not assigned to a class";

  return (
    <div className="dash">
      <section className="dash-hero">
        <div>
          <p className="dash-hero__date">{longToday()}</p>
          <h2>{greeting()}, {profile.firstName}!</h2>
          <p className="dash-hero__sub">{className} · Admission no. {profile.admissionNumber}</p>
          <div className="dash-hero__actions">
            <Link to="/student/results" className="btn btn--primary btn--sm">My results</Link>
            <Link to="/student/attendance" className="btn btn--ghost btn--sm">My attendance</Link>
          </div>
        </div>
        <PandaMark />
      </section>

      {partial.map((p) => (
        <p key={p} className="notice notice--warn" role="alert">{p}</p>
      ))}

      <section className="dash-stats">
        <StatTile to="/student/attendance" label="Attendance rate" value={stats.rate === null ? "–" : `${stats.rate}%`} tone="navy" icon="chart" />
        <StatTile to="/student/attendance" label="Days present" value={stats.Present} tone="green" icon="check" />
        <StatTile to="/student/attendance" label="Days late" value={stats.Late} tone="amber" icon="clock" />
        <StatTile to="/student/attendance" label="Days absent" value={stats.Absent} tone="red" icon="cross" />
      </section>

      <div className="dash-grid">
        <section className="card pad">
          <div className="dash-head"><h3>My attendance</h3><Link to="/student/attendance">View all</Link></div>
          {stats.total === 0 ? (
            <p className="muted-line">No attendance has been recorded for you yet.</p>
          ) : (
            <>
              <div className="dash-rate"><span className="dash-rate__n">{stats.rate}%</span><span className="muted-line">attended ({stats.total} days recorded)</span></div>
              <div className="dash-bar" role="img" aria-label={`${stats.Present} present, ${stats.Late} late, ${stats.Absent} absent`}>
                <span className="seg seg--present" style={{ width: `${pct(stats.Present, stats.total)}%` }} />
                <span className="seg seg--late" style={{ width: `${pct(stats.Late, stats.total)}%` }} />
                <span className="seg seg--absent" style={{ width: `${pct(stats.Absent, stats.total)}%` }} />
              </div>
              <ul className="dash-legend">
                <li><i className="dot dot--present" />Present <b>{stats.Present}</b></li>
                <li><i className="dot dot--late" />Late <b>{stats.Late}</b></li>
                <li><i className="dot dot--absent" />Absent <b>{stats.Absent}</b></li>
              </ul>
            </>
          )}
        </section>

        <section className="card pad">
          <div className="dash-head"><h3>Recent days</h3></div>
          {attendance.length === 0 ? (
            <p className="muted-line">Nothing to show yet.</p>
          ) : (
            <ul className="dash-days">
              {attendance.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <span>{r.date}</span>
                  <span className={`pill pill--${String(r.status).toLowerCase()}`}>{r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card pad dash-wide">
          <div className="dash-head">
            <h3>Latest results{latest.label ? ` · ${latest.label}` : ""}</h3>
            <Link to="/student/results">Report card</Link>
          </div>
          {latest.rows.length === 0 ? (
            <p className="muted-line">No results have been published for you yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Subject</th><th>CA</th><th>Exam</th><th>Total</th><th>Grade</th><th>Remark</th></tr></thead>
                <tbody>
                  {latest.rows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.Subject?.name ?? "–"}</td>
                      <td>{r.caScore}</td>
                      <td>{r.examScore}</td>
                      <td><b>{r.totalScore}</b></td>
                      <td><span className={`dash-grade dash-grade--${gradeTone(r.grade)}`}>{r.grade}</span></td>
                      <td>{r.remark}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card pad dash-wide">
          <div className="dash-head"><h3>My details</h3></div>
          <dl className="dash-details">
            <div><dt>Name</dt><dd>{profile.firstName} {profile.lastName}</dd></div>
            <div><dt>Admission number</dt><dd>{profile.admissionNumber || "–"}</dd></div>
            <div><dt>Class</dt><dd>{className}</dd></div>
            <div><dt>Gender</dt><dd>{profile.gender || "–"}</dd></div>
            <div><dt>Date of birth</dt><dd>{profile.dateOfBirth || "–"}</dd></div>
            <div><dt>Email</dt><dd>{profile.email || "–"}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}
