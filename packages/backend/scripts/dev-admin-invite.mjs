// LOCAL ONLY. Turns the pending bootstrap invite in the LOCAL D1 into a link you can open.
// Run after the first scheduled tick created the invite (see docs/ADMIN-LOCAL.md). Never run
// against anything but `--local`; it reads BETTER_AUTH_SECRET from your untracked .dev.vars.
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vars = Object.fromEntries(
  fs
    .readFileSync(path.join(dir, ".dev.vars"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const wrangler = (sql) =>
  execFileSync(
    "npx",
    [
      "wrangler",
      "d1",
      "execute",
      "matr-d1",
      "--local",
      ...(process.env.WRANGLER_PERSIST_TO ? ["--persist-to", process.env.WRANGLER_PERSIST_TO] : []),
      "--json",
      "--command",
      `"${sql}"`,
    ],
    {
      cwd: dir,
      shell: true,
      encoding: "utf8",
    },
  );
const rows = JSON.parse(
  wrangler(
    "SELECT id FROM admin_invites WHERE used_at IS NULL AND cancelled_at IS NULL ORDER BY created_at DESC LIMIT 1",
  ),
)[0].results;
if (!rows.length) {
  console.error("No pending invite. Run the scheduled tick first (see docs/ADMIN-LOCAL.md).");
  process.exit(1);
}
const id = rows[0].id;
const enc = new TextEncoder();
const hex = (b) => Buffer.from(b).toString("hex");
const rand = hex(crypto.getRandomValues(new Uint8Array(32)));
const key = await crypto.subtle.importKey(
  "raw",
  enc.encode(vars.BETTER_AUTH_SECRET),
  { name: "HMAC", hash: "SHA-256" },
  false,
  ["sign"],
);
const sig = Buffer.from(
  await crypto.subtle.sign("HMAC", key, enc.encode(`admin-invite:${id}.${rand}`)),
).toString("base64url");
const token = `${id}.${rand}.${sig}`;
const hash = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(token))));
wrangler(`UPDATE admin_invites SET token_hash='${hash}' WHERE id='${id}'`);
console.log(`${vars.PUBLIC_ADMIN_URL ?? "http://localhost:4210"}/accept-invite?token=${token}`);
