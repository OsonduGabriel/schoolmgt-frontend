import { TERMS, isValidSession } from "../../api/resultApi";

// The term and session pickers used by every results screen.
export default function TermSession({ term, session, onTerm, onSession }) {
  const bad = session !== "" && !isValidSession(session);
  return (
    <>
      <label>Term
        <select value={term} onChange={(e) => onTerm(e.target.value)}>
          {TERMS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label>Session
        <input value={session} onChange={(e) => onSession(e.target.value.trim())} placeholder="2026/2027"
          aria-invalid={bad} className={bad ? "invalid" : ""} />
      </label>
      {bad && <p className="form-error filters__note" role="alert">Use the format 2026/2027.</p>}
    </>
  );
}
