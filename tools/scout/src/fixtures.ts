// Offline fixture mode: answer HTTP requests from local files, so a whole run (boards, freehire,
// watchlist, feeds) can be mock-tested without the network. Turned on with --fixtures <dir> or
// SCOUT_FIXTURES=<dir>. The directory holds routes.json:
//   [{ "match": "https://boards-api.greenhouse.io/v1/boards/acme/jobs", "file": "acme.json" },
//    { "match": "^https://freehire\\.me/api/", "regex": true, "file": "freehire.json", "status": 200 }]
// First match wins; unmatched URLs get 404 (robots.txt included, which means "allowed").

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface Route { match: string; regex?: boolean; file?: string; status?: number; body?: string; contentType?: string }

export function fixtureFetch(dir: string): typeof fetch {
  const routesPath = join(dir, "routes.json");
  if (!existsSync(routesPath)) throw new Error(`fixtures: no routes.json in ${dir}`);
  const routes = JSON.parse(readFileSync(routesPath, "utf8")) as Route[];
  const log: string[] = [];
  const f = (async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const r = routes.find((x) => (x.regex ? new RegExp(x.match).test(url) : url === x.match || url.startsWith(x.match + "?")));
    log.push(`${r ? r.status ?? 200 : 404} ${url}`);
    if (!r) return new Response("not found", { status: 404 });
    const body = r.body ?? (r.file ? readFileSync(join(dir, r.file), "utf8") : "");
    const type = r.contentType ?? (r.file?.endsWith(".json") ? "application/json" : r.file?.endsWith(".xml") ? "application/xml" : "text/html");
    return new Response(body, { status: r.status ?? 200, headers: { "content-type": type } });
  }) as typeof fetch;
  (f as unknown as { log: string[] }).log = log;
  return f;
}
