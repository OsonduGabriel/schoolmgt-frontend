import { useCallback, useEffect, useState } from "react";
import { getScheme } from "../api/gradingApi";
import { getErrorMessage } from "../api/api";

// Loads the school's grading scheme once.
//   scheme === undefined: still loading, null: the school has no scheme yet.
export default function useScheme() {
  const [scheme, setScheme] = useState(undefined);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setError("");
      setScheme(await getScheme());
    } catch (e) {
      setError(getErrorMessage(e));
      setScheme(null);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { scheme, loading: scheme === undefined, error, reload };
}
