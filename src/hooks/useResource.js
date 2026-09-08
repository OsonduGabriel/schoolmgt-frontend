import { useCallback, useEffect, useState } from "react";

// Wraps a resource API (list/create/update/remove) with the loading,
// error, and refresh plumbing every list-and-form page needs.
export function useResource(resourceApi, { query = "" } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await resourceApi.list(query);
      setItems(Array.isArray(data) ? data : data.rows || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [resourceApi, query]);

  useEffect(() => {
    load();
  }, [load]);

  async function create(payload) {
    const created = await resourceApi.create(payload);
    await load();
    return created;
  }

  async function update(id, payload) {
    const updated = await resourceApi.update(id, payload);
    await load();
    return updated;
  }

  async function remove(id) {
    await resourceApi.remove(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return { items, loading, error, reload: load, create, update, remove };
}
