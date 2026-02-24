import { useEffect, useState, useMemo } from "react";
import { useAPIContext } from "../contexts/APIContext";

interface UseStreamResult<T> {
  data: T[] | null;
  loading: boolean;
  error: Error | null;
}

export function useStream<T>(
  path: string | null,
  body?: unknown,
): UseStreamResult<T> {
  const api = useAPIContext();
  const [data, setData] = useState<T[] | null>([]);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(path !== null);

  // Stringify body to use as a dependency
  // Body is object and therefore would cause re-render loop
  const bodyKey = useMemo(() => JSON.stringify(body), [body]);

  useEffect(() => {
    if (!path) {
      setData(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setData([]);
    setError(null);
    setLoading(false);

    function parseLine(line: string): T | null {
      if (line.trim() === "") return null;
      try {
        return JSON.parse(line) as T;
      } catch (err) {
        console.error("Failed to parse line as JSON:", line, err);
        return null;
      }
    }

    async function readStream() {
      const res = await api.postRaw(path!, body, controller.signal);
      const reader = res.body?.getReader();
      if (!reader) throw new Error("Response has no body");

      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // Keep potential partial of the last line in the buffer for the next chunk
          buffer = lines.pop() ?? "";

          if (lines.length > 0) {
            const newItems = lines
              .map(parseLine)
              .filter((item): item is T => item !== null);

            setData((prev) => (prev ? [...prev, ...newItems] : newItems));
          }
        }
      } finally {
        reader.releaseLock();
        setLoading(false);
      }

      // Handle dangling line after stream ends
      lastLine = parseLine(buffer);
      if (lastLine) {
        setData((prev) => (prev ? [...prev, lastLine!] : [lastLine!]));
      }
    }

    if (body != null) {
      setLoading(true);
      readStream().catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setLoading(false);
      });
    }

    return () => controller.abort();
  }, [api, path, bodyKey]);

  return { data, loading, error };
}
