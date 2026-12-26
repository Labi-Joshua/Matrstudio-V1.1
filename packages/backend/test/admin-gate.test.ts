import { afterEach, describe, expect, it, vi } from "vitest";
import { resetAccessKeyCache } from "../src/auth/access";
import { issueAdminInvite } from "../src/auth/admin-invites";
import {
  ADMIN_ORIGIN,
  ADMIN_PASSWORD,
  type AdminApp,
  codeNow,
  createAdminApp,
} from "./admin-helpers";
import { ORIGIN } from "./helpers";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  resetAccessKeyCache();
});

const OWNER = "owner@example.com";
const rows = <T = Record<string, unknown>>(app: AdminApp, sql: string, ...args: unknown[]) =>
  app.sqlite.prepare(sql).all(...(args as never[])) as T[];

/** The learner screen is on the web origin and is not behind Access: no Access token. */
const gate = (app: AdminApp, path: string, body: unknown, extra: Record<string, string> = {}) =>
  app.call(`/api/auth/admin-gate/${path}`, { as: null, origin: ORIGIN, body, headers: extra });
const step1 = (app: AdminApp, email = OWNER, password = ADMIN_PASSWORD) =>
  gate(app, "password", { email, password });
const freshCode = (app: AdminApp, a: { secret: Uint8Array; email: string }) => {
  app.sqlite.prepare("UPDATE admin_users SET totp_last_step = 0 WHERE email = ?").run(a.email);
  return codeNow(a.secret);
};
const ticketFrom = (url: string) => new URL(url).searchParams.get("ticket") as string;
const exchange = (app: AdminApp, ticket: string, as: string | null = OWNER) =>
  app.call("/api/admin/handoff", { as, body: { ticket } });

async function setup() {
  const app = await createAdminApp();
  const a = await app.enrolAdmin(OWNER);
  return { app, a };
}

describe("admin gate: happy path", () => {
  it("password, code, then a single-use ticket becomes the admin session on an Access request", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    expect(p.status).toBe(200);
    expect(p.json.status).toBe("code_required");
    expect(p.setCookies).toHaveLength(0); // the gate never sets a cookie

    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    expect(c.status).toBe(200);
    expect(c.setCookies).toHaveLength(0);
    const url = c.json.redirectUrl as string;
    expect(url.startsWith(`${ADMIN_ORIGIN}/handoff?ticket=`)).toBe(true);

    const ex = await exchange(app, ticketFrom(url));
    expect(ex.status).toBe(200);
    expect(ex.adminCookie).toBeTruthy();
    expect(ex.adminSetCookie).toMatch(/HttpOnly/);
    expect(ex.json.admin).toMatchObject({ email: OWNER, fresh: true });
    const me = await app.call("/api/admin/me", { as: OWNER, cookie: ex.adminCookie });
    expect(me.status).toBe(200);
    // tickets are stored hashed, never in clear
    const stored = rows<{ token_hash: string }>(app, "SELECT token_hash FROM admin_gate_tickets");
    expect(stored.every((r) => !url.includes(r.token_hash))).toBe(true);
    expect(app.audit("admin.gate.handoff_issued")).toHaveLength(1);
    expect(app.audit("admin.signin.success").length).toBeGreaterThan(0);
  });

  it("a backup code works at the code step, once", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: a.backupCodes[0] });
    expect(c.status).toBe(200);
    const p2 = await step1(app);
    const again = await gate(app, "code", { challenge: p2.json.challenge, code: a.backupCodes[0] });
    expect(again.status).toBe(401);
  });
});

describe("admin gate: tickets", () => {
  it("a handoff ticket works once", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    const t = ticketFrom(c.json.redirectUrl as string);
    expect((await exchange(app, t)).status).toBe(200);
    const second = await exchange(app, t);
    expect(second.status).toBe(401);
    expect(second.json.code).toBe("invalid_ticket");
    expect(second.adminCookie).toBeUndefined();
  });

  it("a handoff ticket expires after 60 seconds", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    const t = ticketFrom(c.json.redirectUrl as string);
    const row = rows<{ expires_at: number; created_at: number }>(
      app,
      "SELECT created_at, expires_at FROM admin_gate_tickets WHERE kind = 'handoff'",
    )[0];
    expect((row?.expires_at ?? 0) - (row?.created_at ?? 0)).toBe(60);
    app.sqlite.prepare("UPDATE admin_gate_tickets SET expires_at = unixepoch() - 1").run();
    expect((await exchange(app, t)).status).toBe(401);
  });

  it("two parallel exchanges: exactly one wins", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    const t = ticketFrom(c.json.redirectUrl as string);
    const [x, y] = await Promise.all([exchange(app, t), exchange(app, t)]);
    expect([x.status, y.status].sort()).toEqual([200, 401]);
  });

  it("a challenge is single use and expires after 5 minutes", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const good = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    expect(good.status).toBe(200);
    const replay = await gate(app, "code", {
      challenge: p.json.challenge,
      code: freshCode(app, a),
    });
    expect(replay.status).toBe(401);
    expect(replay.json.code).toBe("invalid_challenge");

    const p2 = await step1(app);
    const ch = rows<{ created_at: number; expires_at: number }>(
      app,
      "SELECT created_at, expires_at FROM admin_gate_tickets WHERE kind='challenge' AND used_at IS NULL",
    )[0];
    expect((ch?.expires_at ?? 0) - (ch?.created_at ?? 0)).toBe(300);
    app.sqlite.prepare("UPDATE admin_gate_tickets SET expires_at = unixepoch() - 1").run();
    const late = await gate(app, "code", { challenge: p2.json.challenge, code: freshCode(app, a) });
    expect(late.json.code).toBe("invalid_challenge");
  });

  it("the code step cannot be reached with an invented or handoff token", async () => {
    const { app, a } = await setup();
    const fake = await gate(app, "code", { challenge: "a".repeat(64), code: freshCode(app, a) });
    expect(fake.status).toBe(401);
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    // a handoff ticket is not a challenge, and a challenge is not a handoff ticket
    const p2 = await step1(app);
    expect((await exchange(app, p2.json.challenge as string)).status).toBe(401);
    expect(
      (
        await gate(app, "code", {
          challenge: ticketFrom(c.json.redirectUrl as string),
          code: freshCode(app, a),
        })
      ).status,
    ).toBe(401);
  });
});

describe("admin gate: generic errors", () => {
  it("unknown email, wrong password, non-admin and inactive admins all look the same", async () => {
    const { app } = await setup();
    await app.signUpConfirmed("learner@example.com");
    const suspended = await app.enrolAdmin("sus@example.com");
    app.sqlite
      .prepare("UPDATE admin_users SET status = 'suspended' WHERE email = ?")
      .run(suspended.email);
    await issueAdminInvite(app.env, {
      email: "invited@example.com",
      roleId: "super_admin",
      createdBy: null,
    });

    const cases = [
      await step1(app, "nobody@example.com"),
      await step1(app, OWNER, "not the password at all 1!"),
      await step1(app, "learner@example.com", ADMIN_PASSWORD),
      await step1(app, "sus@example.com"),
      await step1(app, "invited@example.com"),
    ];
    for (const r of cases) {
      expect(r.status).toBe(401);
      expect(r.json).toEqual(cases[0]?.json);
      expect(r.setCookies).toHaveLength(0);
    }
    expect(cases[0]?.json.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("timing: known and unknown accounts take the same padded time", async () => {
    const { app } = await setup();
    const time = async (email: string, pw: string) => {
      const t = Date.now();
      await step1(app, email, pw);
      return Date.now() - t;
    };
    const unknown = await time("nobody@example.com", "whatever 123456!");
    const wrong = await time(OWNER, "whatever 123456!");
    expect(Math.abs(unknown - wrong)).toBeLessThan(250);
  });

  it("an unknown or non-admin email is not told apart by a code attempt either", async () => {
    const { app } = await setup();
    const r = await gate(app, "code", { challenge: "x".repeat(40), code: "123456" });
    expect(r.status).toBe(401);
    expect(r.json.code).toBe("invalid_challenge");
  });

  it("an admin suspended between the two steps is refused at the code step", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    app.sqlite.prepare("UPDATE admin_users SET status = 'suspended'").run();
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    expect(c.status).toBe(401);
    expect(c.json.code).toBe("invalid_challenge");
  });

  it("an admin suspended after the ticket was issued gets no session", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    app.sqlite.prepare("UPDATE admin_users SET status = 'suspended'").run();
    expect((await exchange(app, ticketFrom(c.json.redirectUrl as string))).status).toBe(401);
  });
});

describe("admin gate: lockout and limits", () => {
  it("5 wrong passwords pause the email, even with the right password afterwards", async () => {
    const { app } = await setup();
    for (let i = 0; i < 4; i++)
      expect((await step1(app, OWNER, `wrong password ${i}!!`)).status).toBe(401);
    const fifth = await step1(app, OWNER, "wrong password 5!!");
    expect(fifth.status).toBe(429);
    expect(fifth.json.retryAfterSeconds).toBeGreaterThan(0);
    const right = await step1(app);
    expect(right.status).toBe(429);
    // the same lockout applies to the Access-protected admin sign-in
    const viaAdmin = await app.call("/api/admin/sign-in", {
      as: OWNER,
      body: { email: OWNER, password: ADMIN_PASSWORD },
    });
    expect(viaAdmin.status).toBe(429);
  });

  it("a non-admin email is paused the same way (no difference to observe)", async () => {
    const { app } = await setup();
    let last = 0;
    for (let i = 0; i < 5; i++)
      last = (await step1(app, "nobody@example.com", `wrong ${i} password!!`)).status;
    expect(last).toBe(429);
  });

  it("5 wrong codes pause the admin and end the challenge", async () => {
    const { app } = await setup();
    const p = await step1(app);
    let status = 0;
    for (let i = 0; i < 5; i++) {
      app.sqlite.prepare("DELETE FROM rate_limits WHERE key LIKE 'adm:mfa:wait:%'").run();
      status = (await gate(app, "code", { challenge: p.json.challenge, code: "000000" })).status;
    }
    expect(status).toBe(429);
    expect(
      (await gate(app, "code", { challenge: p.json.challenge, code: "000000" })).json.code,
    ).toBe("invalid_challenge");
  });

  it("the TOTP code used at the gate cannot be reused for another gate sign-in", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const code = freshCode(app, a);
    expect((await gate(app, "code", { challenge: p.json.challenge, code })).status).toBe(200);
    const p2 = await step1(app);
    expect((await gate(app, "code", { challenge: p2.json.challenge, code })).status).toBe(401);
  });
});

describe("admin gate: Access and separation", () => {
  it("the exchange needs Access: no token, no cookie", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    const t = ticketFrom(c.json.redirectUrl as string);
    const noAccess = await exchange(app, t, null);
    expect(noAccess.status).toBe(403);
    expect(noAccess.adminCookie).toBeUndefined();
    // the ticket was not spent by the refused request
    expect((await exchange(app, t)).status).toBe(200);
  });

  it("the exchange is refused from another Access identity, and the ticket is gone", async () => {
    const { app, a } = await setup();
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    const t = ticketFrom(c.json.redirectUrl as string);
    const other = await exchange(app, t, "intruder@example.com");
    expect(other.status).toBe(401);
    expect(other.adminCookie).toBeUndefined();
    expect((await exchange(app, t)).status).toBe(401);
    expect(app.audit("admin.signin.access_mismatch").length).toBeGreaterThan(0);
  });

  it("the exchange refuses the learner origin (CSRF)", async () => {
    const { app } = await setup();
    const r = await app.call("/api/admin/handoff", {
      as: OWNER,
      origin: ORIGIN,
      body: { ticket: "t".repeat(40) },
    });
    expect(r.status).toBe(403);
  });

  it("the gate refuses the admin origin and a missing origin", async () => {
    const { app } = await setup();
    const body = { email: OWNER, password: ADMIN_PASSWORD };
    expect(
      (await app.call("/api/auth/admin-gate/password", { as: null, origin: ADMIN_ORIGIN, body }))
        .status,
    ).toBe(403);
    expect(
      (await app.call("/api/auth/admin-gate/password", { as: null, origin: null, body })).status,
    ).toBe(403);
  });

  it("a learner cookie grants nothing here, and the gate sets no learner cookie", async () => {
    const { app, a } = await setup();
    const learner = await app.signUpConfirmed("learner@example.com");
    const p = await step1(app);
    const c = await gate(app, "code", { challenge: p.json.challenge, code: freshCode(app, a) });
    expect(c.cookie).toBeUndefined();
    const t = ticketFrom(c.json.redirectUrl as string);
    const ex = await app.call("/api/admin/handoff", {
      as: OWNER,
      cookie: learner.cookie,
      body: { ticket: t },
    });
    // a learner cookie is ignored; the admin cookie that comes back is admin-named and admin-only
    expect(ex.setCookies.every((x) => !x.startsWith("__Host-ms_session="))).toBe(true);
    expect((await app.call("/api/me", { as: null, cookie: ex.adminCookie })).status).toBe(401);
    expect((await app.call("/api/admin/me", { as: OWNER, cookie: learner.cookie })).status).toBe(
      401,
    );
  });

  it("the redirect is built from PUBLIC_ADMIN_URL, not from the request", async () => {
    const app = await createAdminApp();
    const a = await app.enrolAdmin(OWNER);
    (app.env as { PUBLIC_ADMIN_URL: string }).PUBLIC_ADMIN_URL = "https://admin.example.org";
    const p = await step1(app);
    const c = await gate(
      app,
      "code",
      {
        challenge: p.json.challenge,
        code: freshCode(app, a),
      },
      { host: "evil.test", "x-forwarded-host": "evil.test" },
    );
    expect(
      (c.json.redirectUrl as string).startsWith("https://admin.example.org/handoff?ticket="),
    ).toBe(true);
  });

  it("the old admin sign-in still works", async () => {
    const { app, a } = await setup();
    const r = await app.signIn(a);
    expect(r.step2?.status).toBe(200);
  });
});
