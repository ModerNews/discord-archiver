import { useMemo, type ReactNode } from "react";
import { APIContext, type APIContextValue } from "./APIContext";
import ndjsonRaw from "../api/archive.ndjson?raw";

const modules = import.meta.glob<{ default: unknown }>("../api/**/*.json", {
  eager: true,
});

const routes = new Map<string, unknown>();
for (const [path, mod] of Object.entries(modules)) {
  const key = path.replace("../api/", "").replace(".json", "");
  routes.set(key, mod.default);
}

const SIMULATED_DELAY_MS = 300;

const ndjsonLines = ndjsonRaw.split("\n").filter((l) => l.trim() !== "");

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
      postRaw: (_path: string, _body: unknown, signal?: AbortSignal) =>
        new Promise<Response>((resolve) => {
          const encoder = new TextEncoder();
          let index = 0;
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              const push = () => {
                if (signal?.aborted) {
                  controller.close();
                  return;
                }
                if (index >= ndjsonLines.length) {
                  controller.close();
                  return;
                }
                controller.enqueue(encoder.encode(ndjsonLines[index++] + "\n"));
                setTimeout(push, SIMULATED_DELAY_MS);
              };
              setTimeout(push, SIMULATED_DELAY_MS);
            },
          });

          signal?.addEventListener("abort", () => stream.cancel(), {
            once: true,
          });

          resolve(
            new Response(stream, {
              headers: { "Content-Type": "application/x-ndjson" },
            }),
          );
        }),
    }),
    [],
  );

  return <APIContext.Provider value={value}>{children}</APIContext.Provider>;
}
