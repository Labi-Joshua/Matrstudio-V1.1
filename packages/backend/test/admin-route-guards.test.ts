import { afterEach, describe, expect, it, vi } from "vitest";
import { resetAccessKeyCache } from "../src/auth/access";
import { createCustomRole } from "../src/auth/admin-perms";
import { admin } from "../src/routes/admin";
import { createAdminApp } from "./admin-helpers";

afterEach(() => {
  vi.unstubAllGlobals();
  resetAccessKeyCache();
});

/**
 * Every route registered under /api/admin is enumerated from the router itself, so a new route
 * cannot ship without the guards: this fails the moment one answers a request it should refuse.
 */
const registered = [
  ...new Map(
    admin.routes
      .filter((r) => r.method !== "ALL")
      .map((r) => [`${r.method} ${r.path}`, { method: r.method, path: r.path }]),
  ).values(),
];
const url = (p: string) => `/api/admin${p === "/" ? "" : p}`.replace(/:[A-Za-z]+/g, "x");

/** Routes that create or end a session (sign-in, hand-off from the learner sign-in), or serve the invite flow: Access applies, an admin session cannot. */
const SESSIONLESS = new Set([
  "POST /sign-in",
  "POST /sign-in/mfa",
  "POST /sign-out",
  "GET /invite/check",
  "POST /invite/accept",
  "POST /invite/enrol",
  "POST /handoff",
]);
/** Routes any signed-in admin may call whatever their role: they carry no area, only the session. */
const ANY_ROLE = new Set([
  "GET /me",
  "POST /reauth",
  "POST /password",
  "GET /notifications",
  "POST /notifications/read-all",
  "GET /search",
  "GET /topics",
]);
const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

describe("admin route guards (enumerated from the router)", () => {
  it("finds a sensible number of routes", () => {
    expect(registered.length).toBeGreaterThan(100);
  });

  it("every route refuses a request with no Cloudflare Access identity", async () => {
    const app = await createAdminApp();
    for (const r of registered) {
      const res = await app.call(url(r.path), {
        method: r.method,
        as: null,
        body: r.method === "GET" ? undefined : {},
      });
      expect(res.status, `${r.method} ${r.path}`).toBe(403);
    }
  });

  it("every route except the sign-in and invite flow refuses an Access identity with no admin session", async () => {
    const app = await createAdminApp();
    for (const r of registered) {
      if (SESSIONLESS.has(`${r.method} ${r.path}`)) continue;
      const res = await app.call(url(r.path), {
        method: r.method,
        body: r.method === "GET" ? undefined : {},
      });
      expect(res.status, `${r.method} ${r.path}`).toBe(401);
    }
  });

  it("every area route refuses a signed-in admin whose role has no permission at all", async () => {
    const app = await createAdminApp();
    const boss = await app.enrolAdmin("boss@example.com", "super_admin");
    const role = await createCustomRole(app.env, {
      name: "Nothing",
      permissions: {},
      createdBy: boss.adminId,
    });
    const nobody = await app.enrolAdmin("nobody@example.com", role.id);
    for (const r of registered) {
      const key = `${r.method} ${r.path}`;
      if (SESSIONLESS.has(key) || ANY_ROLE.has(key)) continue;
      const res = await app.call(url(r.path), {
        method: r.method,
        as: "nobody@example.com",
        cookie: nobody.cookie,
        body: r.method === "GET" ? undefined : {},
      });
      expect(res.status, key).toBe(403);
    }
  });

  it("every state-changing route refuses a foreign or missing Origin", async () => {
    const app = await createAdminApp();
    const boss = await app.enrolAdmin("boss@example.com", "super_admin");
    for (const r of registered) {
      if (!STATE_CHANGING.has(r.method)) continue;
      for (const origin of ["https://evil.example", null]) {
        const res = await app.call(url(r.path), {
          method: r.method,
          as: "boss@example.com",
          cookie: boss.cookie,
          origin,
          body: r.method === "GET" ? undefined : {},
        });
        expect(res.status, `${r.method} ${r.path} origin=${origin}`).toBe(403);
      }
    }
  });
});
