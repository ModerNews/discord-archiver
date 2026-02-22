import { useCallback, useEffect, useState } from "react";
import { useAPIContext } from "../contexts/APIContext";

interface UseAPIResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAPI<T>(path: string | null): UseAPIResult<T> {
  const api = useAPIContext();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [prevPath, setPrevPath] = useState(path);

  // Synchronously reset state when path changes so there's no
  // stale frame between the prop change and the effect firing.
  if (prevPath !== path) {
    setPrevPath(path);
    setData(null);
    setLoading(path !== null);
    setError(null);
  }

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (path === null) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .fetch(path)
      .then((result) => {
        if (!cancelled) {
          setData(result as T);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [api, path, tick]);

  return { data, loading, error, refetch };
}
