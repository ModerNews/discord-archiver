import { createContext, useContext, useMemo, type ReactNode } from "react";

export interface APIContextValue {
  fetch: (path: string) => Promise<unknown>;
  post: (path: string, body: unknown) => Promise<unknown>;
}

export const APIContext = createContext<APIContextValue | null>(null);

export function useAPIContext(): APIContextValue {
  const ctx = useContext(APIContext);
  if (!ctx) throw new Error("useAPIContext must be used within an API provider");
  return ctx;
}

const API_PREFIX = import.meta.env.VITE_API_PREFIX as string ?? "api/v1";

export function APIProvider({ baseUrl, children }: { baseUrl: string; children: ReactNode }) {
  const value = useMemo<APIContextValue>(
    () => ({
      fetch: async (path: string) => {
        const url = new URL(`${API_PREFIX}/${path}`, baseUrl);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      },
      post: async (path: string, body: unknown) => {
        const url = new URL(`${API_PREFIX}/${path}`, baseUrl);
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      },
    }),
    [baseUrl],
  );

  return (
    <APIContext.Provider value={value}>{children}</APIContext.Provider>
  );
}
