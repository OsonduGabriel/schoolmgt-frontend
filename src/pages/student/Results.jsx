import { useEffect, useMemo, useState } from "react";
import { getMyProfile, getMyTranscript } from "../../api/meApi";
import { getReportCard, TERM_ORDER } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import ReportCardView from "../results/ReportCardView";

// A student's own report cards: pick any term that has results.
export default function StudentResults() {
  const [options, setOptions] = useState(null); // [{ key, term, session }]
  const [studentId, setStudentId] = useState("");
  const [choice, setChoice] = useState("");
  const [card, setCard] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const profile = await getMyProfile();
        const transcript = await getMyTranscript(profile.id);
        const seen = new Map();
        transcript.results.forEach((r) => seen.set(`${r.session}|${r.term}`, { term: r.term, session: r.session }));
        // latest session first, then latest term
        const list = [...seen.entries()]
          .map(([key, v]) => ({ key, ...v }))
          .sort((a, b) => b.session.localeCompare(a.session) || (TERM_ORDER[b.term] ?? 0) - (TERM_ORDER[a.term] ?? 0));
        setStudentId(profile.id);
        setOptions(list);
        if (list.length) setChoice(list[0].key);
      } catch (e) {
        setError(getErrorMessage(e));
        setOptions([]);
      }
    })();
  }, []);

  const selected = useMemo(() => (options || []).find((o) => o.key === choice), [options, choice]);

  useEffect(() => {
    if (!selected || !studentId) return;
    let live = true;
    setLoading(true);
    setError("");
    getReportCard(studentId, selected.term, selected.session)
      .then((c) => live && setCard(c))
      .catch((e) => { if (live) { setCard(null); setError(getErrorMessage(e)); } })
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [selected, studentId]);

  return (
    <div className="card pad">
      <div className="page-head no-print"><h2>My results</h2></div>
      {options === null ? (
        <p className="state">Loading...</p>
      ) : options.length === 0 ? (
        <p className="state">{error || "No results have been published for you yet."}</p>
      ) : (
        <>
          <div className="filters no-print">
            <label>Term
              <select value={choice} onChange={(e) => setChoice(e.target.value)}>
                {options.map((o) => <option key={o.key} value={o.key}>{o.term}, {o.session}</option>)}
              </select>
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {loading ? <p className="state">Loading report card...</p> : card && <ReportCardView data={card} />}
        </>
      )}
    </div>
  );
}
