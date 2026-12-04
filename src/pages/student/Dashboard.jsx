import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../../api/api";
import { getMyProfile, getMyAttendance, getMyTranscript } from "../../api/meApi";
import { COLORS, ui } from "../attendance/attendanceUi";
import { summarize } from "./attendanceSummary";
import StatCard from "./StatCard";

const TERM_ORDER = { "First Term": 1, "Second Term": 2, "Third Term": 3 };

// Pick the most recent session + term that has results
function latestResults(results) {
  if (!results.length) return { label: "", rows: [] };

  const key = (r) => `${r.session}|${TERM_ORDER[r.term] ?? 0}`;
  const latest = results.map(key).sort().pop();
  const rows = results.filter((r) => key(r) === latest);

  return { label: `${rows[0].term}, ${rows[0].session}`, rows };
}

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
        const [att, tr] = await Promise.allSettled([
          getMyAttendance(),
          getMyTranscript(me.id),
        ]);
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

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => summarize(attendance), [attendance]);
  const latest = useMemo(() => latestResults(results), [results]);

  if (loading) return <div style={ui.card}>Loading your dashboard...</div>;
  if (error) return <div style={ui.alert("error")}>{error}</div>;

  const className = profile.SchoolClass
    ? `${profile.SchoolClass.name}${profile.SchoolClass.arm ? ` ${profile.SchoolClass.arm}` : ""}`
    : "Not assigned";

  return (
    <div>
      <h2 style={{ margin: "0 0 16px", color: COLORS.navy }}>
        Welcome, {profile.firstName}
      </h2>

      {partial.map((p) => (
        <div key={p} style={ui.alert("error")}>{p}</div>
      ))}

      {/* Profile */}
      <div style={ui.card}>
        <h3 style={{ margin: "0 0 12px", color: COLORS.navy }}>My details</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          <Detail label="Name" value={`${profile.firstName} ${profile.lastName}`} />
          <Detail label="Admission number" value={profile.admissionNumber} />
          <Detail label="Class" value={className} />
          <Detail label="Gender" value={profile.gender} />
          <Detail label="Date of birth" value={profile.dateOfBirth} />
          <Detail label="Email" value={profile.email} />
        </div>
      </div>

      {/* Attendance */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 16 }}>
        <StatCard label="Attendance rate" value={stats.rate === null ? "-" : `${stats.rate}%`} />
        <StatCard label="Present" value={stats.Present} color={COLORS.Present} />
        <StatCard label="Absent" value={stats.Absent} color={COLORS.Absent} />
        <StatCard label="Late" value={stats.Late} color={COLORS.Late} />
      </div>

      <div style={ui.card}>
        <h3 style={{ margin: "0 0 12px", color: COLORS.navy }}>Recent attendance</h3>
        {attendance.length === 0 ? (
          <p style={{ margin: 0, color: COLORS.muted }}>No attendance has been recorded for you yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={ui.th}>Date</th>
                <th style={ui.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.slice(0, 5).map((r) => (
                <tr key={r.id}>
                  <td style={ui.td}>{r.date}</td>
                  <td style={{ ...ui.td, color: COLORS[r.status], fontWeight: 600 }}>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Results: totals, grades and remarks come straight from the API */}
      <div style={ui.card}>
        <h3 style={{ margin: "0 0 12px", color: COLORS.navy }}>
          Latest results{latest.label ? ` (${latest.label})` : ""}
        </h3>
        {latest.rows.length === 0 ? (
          <p style={{ margin: 0, color: COLORS.muted }}>No results have been published for you yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={ui.th}>Subject</th>
                  <th style={ui.th}>CA</th>
                  <th style={ui.th}>Exam</th>
                  <th style={ui.th}>Total</th>
                  <th style={ui.th}>Grade</th>
                  <th style={ui.th}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {latest.rows.map((r) => (
                  <tr key={r.id}>
                    <td style={ui.td}>{r.Subject?.name ?? "-"}</td>
                    <td style={ui.td}>{r.caScore}</td>
                    <td style={ui.td}>{r.examScore}</td>
                    <td style={ui.td}>{r.totalScore}</td>
                    <td style={{ ...ui.td, fontWeight: 700 }}>{r.grade}</td>
                    <td style={ui.td}>{r.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: COLORS.muted }}>{label}</div>
      <div style={{ fontSize: 15, color: COLORS.text }}>{value || "-"}</div>
    </div>
  );
}
