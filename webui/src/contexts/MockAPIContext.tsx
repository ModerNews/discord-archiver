import { createContext, useContext, useMemo, type ReactNode } from "react";

const modules = import.meta.glob<{ default: unknown }>("../api/**/*.json", {
  eager: true,
});

const routes = new Map<string, unknown>();
for (const [path, mod] of Object.entries(modules)) {
  const key = path.replace("../api/", "").replace(".json", "");
  routes.set(key, mod.default);
}

export interface MockAPIContextValue {
  fetch: (path: string) => Promise<unknown>;
}

const MockAPIContext = createContext<MockAPIContextValue | null>(null);

const SIMULATED_DELAY_MS = 300;

export function MockAPIProvider({ children }: { children: ReactNode }) {
  const value = useMemo<MockAPIContextValue>(
    () => ({
      fetch: (path: string) =>
        new Promise((resolve, reject) => {
          setTimeout(() => {
            const data = routes.get(path);
            if (data !== undefined) {
              resolve(structuredClone(data));
            } else {
              reject(new Error(`Mock API: no route for "${path}"`));
            }
          }, SIMULATED_DELAY_MS);
        }),
    }),
    [],
  );

  return (
    <MockAPIContext.Provider value={value}>{children}</MockAPIContext.Provider>
  );
}

export function useMockAPI(): MockAPIContextValue {
  const ctx = useContext(MockAPIContext);
  if (!ctx) throw new Error("useMockAPI must be used within MockAPIProvider");
  return ctx;
}
