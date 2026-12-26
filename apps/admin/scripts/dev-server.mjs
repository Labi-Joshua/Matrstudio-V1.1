// LOCAL ONLY. Serves the built admin app (out/) on http://localhost:4210 and forwards /api/* to the
// local API Worker on :8787, adding the dev Access identity header the Worker accepts only when
// ENVIRONMENT=development and ADMIN_DEV_BYPASS_ACCESS=true. Change the identity with
// http://localhost:4210/__dev/email?e=someone@example.test

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.ADMIN_DEV_PORT ?? 4210);
const API_PORT = Number(process.env.ADMIN_API_PORT ?? 8787);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../out");
let devEmail = "owner@example.test";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/__dev/email") {
      devEmail = url.searchParams.get("e") ?? devEmail;
      res.end(devEmail);
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      const headers = {
        ...req.headers,
        "x-dev-access-email": devEmail,
        host: `localhost:${API_PORT}`,
      };
      const up = http.request(
        { host: "127.0.0.1", port: API_PORT, path: req.url, method: req.method, headers },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      up.on("error", () => {
        res.writeHead(502);
        res.end("bad gateway");
      });
      req.pipe(up);
      return;
    }
    const p = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/index";
    const cands = [p, `${p}.html`, `${p}/index.html`];
    for (const c of cands) {
      const f = path.join(root, c);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) {
        res.writeHead(200, {
          "content-type": types[path.extname(f)] ?? "application/octet-stream",
        });
        fs.createReadStream(f).pipe(res);
        return;
      }
    }
    res.writeHead(404, { "content-type": "text/html" });
    const nf = path.join(root, "404.html");
    res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : "not found");
  })
  .listen(PORT, () => console.log(`proxy on ${PORT}`));
