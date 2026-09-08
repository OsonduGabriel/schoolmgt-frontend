import { useState } from "react";
import { resultsApi, studentsApi, subjectsApi } from "../api/resources.js";
import { useResource } from "../hooks/useResource.js";

const EMPTY = { studentId: "", subjectId: "", term: "First Term", session: "", caScore: "", examScore: "" };

// Note: the API has no "list all results" endpoint — results are only
// ever fetched per student, via the transcript or report-card routes.
export default function Results() {
  const { items: students } = useResource(studentsApi);
  const { items: subjects } = useResource(subjectsApi);

  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const [transcriptStudentId, setTranscriptStudentId] = useState("");
  const [transcript, setTranscript] = useState(null);
  const [transcriptError, setTranscriptError] = useState("");
  const [loadingTranscript, setLoadingTranscript] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    try {
      await resultsApi.create({
        ...form,
        caScore: Number(form.caScore),
        examScore: Number(form.examScore),
      });
      setForm(EMPTY);
      setFormSuccess("Result recorded.");
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleLoadTranscript(e) {
    e.preventDefault();
    setTranscriptError("");
    setTranscript(null);
    setLoadingTranscript(true);
    try {
      const data = await resultsApi.transcript(transcriptStudentId);
      setTranscript(data);
    } catch (err) {
      setTranscriptError(err.message);
    } finally {
      setLoadingTranscript(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Results</h1>
      </div>

      <div className="panel">
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>Record a result</h2>
        {formError && <div className="alert alert-error">{formError}</div>}
        {formSuccess && <div className="alert alert-success">{formSuccess}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>Student</label>
            <select required value={form.studentId} onChange={update("studentId")}>
              <option value="">Select a student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Subject</label>
            <select required value={form.subjectId} onChange={update("subjectId")}>
              <option value="">Select a subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Term</label>
            <select value={form.term} onChange={update("term")}>
              <option value="First Term">First Term</option>
              <option value="Second Term">Second Term</option>
              <option value="Third Term">Third Term</option>
            </select>
          </div>
          <div className="field">
            <label>Session</label>
            <input required placeholder="e.g. 2025/2026" value={form.session} onChange={update("session")} />
          </div>
          <div className="field">
            <label>CA score</label>
            <input type="number" min="0" required value={form.caScore} onChange={update("caScore")} />
          </div>
          <div className="field">
            <label>Exam score</label>
            <input type="number" min="0" required value={form.examScore} onChange={update("examScore")} />
          </div>
          <div className="form-actions">
            <button className="btn" type="submit">Save result</button>
          </div>
        </form>
      </div>

      <div className="panel">
        <h2 style={{ fontSize: 16, marginBottom: 16 }}>Pull a transcript</h2>
        {transcriptError && <div className="alert alert-error">{transcriptError}</div>}
        <form style={{ display: "flex", gap: 10 }} onSubmit={handleLoadTranscript}>
          <select required style={{ flex: 1 }} value={transcriptStudentId} onChange={(e) => setTranscriptStudentId(e.target.value)}>
            <option value="">Select a student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
            ))}
          </select>
          <button className="btn btn-ghost" type="submit" disabled={loadingTranscript}>
            {loadingTranscript ? "Loading…" : "Load transcript"}
          </button>
        </form>

        {transcript && (
          <table className="ledger" style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Term</th>
                <th>Session</th>
                <th>Total</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(transcript) ? transcript : transcript.results || []).map((r) => (
                <tr key={r.id}>
                  <td>{r.subject?.name || r.subjectId}</td>
                  <td>{r.term}</td>
                  <td>{r.session}</td>
                  <td>{r.totalScore}</td>
                  <td><span className="badge">{r.grade}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {transcript && (Array.isArray(transcript) ? transcript : transcript.results || []).length === 0 && (
          <div className="empty-state">No results on file for this student yet.</div>
        )}
      </div>
    </div>
  );
}
