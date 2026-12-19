import { useEffect, useState } from "react";
import { getMyProfile } from "../../api/meApi";
import { getTranscript } from "../../api/resultApi";
import { getErrorMessage } from "../../api/api";
import TranscriptView from "../results/TranscriptView";

// A student's own transcript.
export default function StudentTranscript() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const profile = await getMyProfile();
        setData(await getTranscript(profile.id));
      } catch (e) {
        setError(getErrorMessage(e));
      }
    })();
  }, []);

  return (
    <div className="card pad">
      <div className="page-head no-print"><h2>My transcript</h2></div>
      {error ? <p className="form-error" role="alert">{error}</p>
        : data ? <TranscriptView data={data} /> : <p className="state">Loading...</p>}
    </div>
  );
}
