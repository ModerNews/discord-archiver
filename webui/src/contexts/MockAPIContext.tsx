import { useMemo, type ReactNode } from "react";
import { APIContext, type APIContextValue } from "./APIContext";

const modules = import.meta.glob<{ default: unknown }>("../api/**/*.json", {
  eager: true,
});

const routes = new Map<string, unknown>();
for (const [path, mod] of Object.entries(modules)) {
  const key = path.replace("../api/", "").replace(".json", "");
  routes.set(key, mod.default);
}

const SIMULATED_DELAY_MS = 300;

export function MockAPIProvider({ children }: { children: ReactNode }) {
  const value = useMemo<APIContextValue>(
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
      post: (path: string, body: unknown) =>
        new Promise((resolve) => {
          setTimeout(() => {
            console.log(`Mock POST ${path}`, body);
            resolve({ status: "started" });
          }, SIMULATED_DELAY_MS);
        }),
    }),
    [],
  );

  return (
    <APIContext.Provider value={value}>{children}</APIContext.Provider>
  );
}
