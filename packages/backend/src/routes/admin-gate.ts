import { adminGateCodeSchema, adminGatePasswordSchema } from "@matr/types";
import { type Context, Hono } from "hono";
import type { ZodType } from "zod";
import { checkSecondFactor } from "../auth/admin-factor";
import {
  consumeGateTicket,
  deleteGateTickets,
  issueGateTicket,
  peekGateTicket,
} from "../auth/admin-gate";
import { adminKeys } from "../auth/admin-lock";
import { writeAudit } from "../auth/audit";
import { authError } from "../auth/guard";
import {
  adminMfaDelaySeconds,
  blockedFor,
  blockUntil,
  clear,
  hit,
  LIMITS,
  windowState,
} from "../auth/limits";
import { verifyPassword } from "../auth/password";
import { clientIp, describeDevice, emailRef } from "../auth/util";
import type { AppEnv, Bindings } from "../env";
import { enqueueAuthEmail } from "../queue/auth-email";
import { ADMIN_COLS, type AdminRow, dummyHash, ipRef, padded } from "./admin";

/**
 * Admin sign-in from the learner sign-in screen (matrstudio.com), which is NOT behind Cloudflare
 * Access. These routes only verify the password and the 2-step code and mint a 60 second, single-use
 * hand-off ticket. They never create an admin session: that happens in POST /api/admin/handoff, which
 * is behind Access. The learner site calls them only after the learner sign-in said "wrong email or
 * password", and every refusal here is the same generic answer, so the screen does not reveal who is
 * an admin. Same limits and lock-out counters as /api/admin/sign-in.
 */
export const adminGate = new Hono<AppEnv>();

type C = Context<AppEnv>;

const ADMIN_DEFAULT_ORIGIN = "https://admin.matrstudio.com";

async function parse<T>(c: C, schema: ZodType<T>): Promise<T | null> {
  const raw = await c.req.json().catch(() => null);
  const result = schema.safeParse(raw);
  return result.success ? result.data : null;
}

const invalidRequest = (c: C) =>
  c.json(authError("invalid_request", "Check the details you entered."), 400);

const paused = (c: C, retryAfterSeconds: number) => {
  c.header("Retry-After", String(retryAfterSeconds));
  return c.json(
    authError("too_many_attempts", "Too many attempts on this account. Try again later.", {
      retryAfterSeconds,
    }),
    429,
  );
};

// The same body the learner sign-in gives for a wrong email or password.
const wrongDetails = (c: C) =>
  c.json(
    authError("INVALID_EMAIL_OR_PASSWORD", "Check your email and password and try again."),
    401,
  );
const wrongChallenge = (c: C) =>
  c.json(authError("invalid_challenge", "That took too long. Sign in again."), 401);

const audit = (c: C, e: Parameters<typeof writeAudit>[1]) =>
  writeAudit(c.env.DB, { ip: clientIp(c.req.raw.headers), ua: c.req.header("user-agent"), ...e });

async function notifyPaused(c: C, a: Pick<AdminRow, "id" | "email">) {
  const once = await hit(c.env.DB, adminKeys.notice(a.id), LIMITS.adminPausedNotice);
  if (!once.allowed) return;
  await audit(c, { actor: a.id, action: "admin.signin.paused" });
  await enqueueAuthEmail(c.env, {
    type: "admin-signin-paused",
    to: a.email,
    when: new Date().toUTCString(),
    device: describeDevice(c.req.header("user-agent")),
  });
}

const eligible = (a: AdminRow) =>
  a.status === "active" &&
  a.totp_enrolled_at !== null &&
  (a.access_expires_at === null || a.access_expires_at > Math.floor(Date.now() / 1000));

// Step 1: email and password. Wrong email, wrong password, a non-admin, a suspended, invited or
// expired admin all answer the same 401 after one scrypt run and at least the same time.
adminGate.post("/password", async (c) => {
  const started = Date.now();
  const body = await parse(c, adminGatePasswordSchema);
  if (!body) return invalidRequest(c);
  const { email, password } = body;
  const h = c.req.raw.headers;
  const eref = await emailRef(c.env.BETTER_AUTH_SECRET, email);

  const byEmail = await hit(c.env.DB, adminKeys.signinEmail(eref), LIMITS.adminSigninEmail);
  const byIp = await hit(c.env.DB, adminKeys.signinIp(await ipRef(c.env, h)), LIMITS.adminSigninIp);
  const row = await c.env.DB.prepare(`SELECT ${ADMIN_COLS} FROM admin_users WHERE email = ?`)
    .bind(email)
    .first<AdminRow>();
  if (!byEmail.allowed || !byIp.allowed) {
    await audit(c, {
      action: "rate_limit.hit",
      meta: { scope: byEmail.allowed ? "admin_signin_ip" : "admin_signin_email" },
    });
    if (!byEmail.allowed && row && row.status === "active") await notifyPaused(c, row);
    return padded(c.env, started, paused(c, Math.max(byEmail.retryAfterSec, byIp.retryAfterSec)));
  }

  const passwordOk = await verifyPassword(row?.password_hash ?? (await dummyHash(c.env)), password);
  if (!row || !passwordOk || !eligible(row)) {
    await audit(c, {
      actor: row?.id ?? null,
      action: "admin.signin.failure",
      target: row ? row.id : `email:${eref}`,
      meta: { where: "gate" },
    });
    if (byEmail.count >= LIMITS.adminSigninEmail.limit) {
      if (row && row.status === "active") await notifyPaused(c, row);
      return padded(c.env, started, paused(c, byEmail.retryAfterSec));
    }
    return padded(c.env, started, wrongDetails(c));
  }

  const challenge = await issueGateTicket(c.env, "challenge", row.id);
  await audit(c, { actor: row.id, action: "admin.gate.password_ok" });
  return padded(
    c.env,
    started,
    c.json({
      status: "code_required" as const,
      challenge: challenge.token,
      expiresInSeconds: challenge.expiresInSeconds,
    }),
  );
});

// Step 2: the challenge from step 1 plus an authenticator or backup code.
adminGate.post("/code", async (c) => {
  const body = await parse(c, adminGateCodeSchema);
  if (!body) return invalidRequest(c);
  const h = c.req.raw.headers;
  const ipHit = await hit(c.env.DB, adminKeys.gateCodeIp(await ipRef(c.env, h)), {
    limit: 60,
    windowSec: 900,
  });
  if (!ipHit.allowed) return paused(c, ipHit.retryAfterSec);

  const adminId = await peekGateTicket(c.env, "challenge", body.challenge);
  if (!adminId) return wrongChallenge(c);
  const a = await c.env.DB.prepare(`SELECT ${ADMIN_COLS} FROM admin_users WHERE id = ?`)
    .bind(adminId)
    .first<AdminRow>();
  if (!a || !eligible(a)) return wrongChallenge(c);

  const state = await windowState(c.env.DB, adminKeys.mfa(a.id), LIMITS.adminMfa);
  if (state.count >= LIMITS.adminMfa.limit) return paused(c, state.retryAfterSec);
  const wait = await blockedFor(c.env.DB, adminKeys.mfaWait(a.id));
  if (wait > 0) return paused(c, wait);

  const result = await checkSecondFactor(c.env as Bindings, a, body.code);
  if (!result.ok) {
    await audit(c, { actor: a.id, action: "admin.mfa.failure", meta: { where: "gate" } });
    const r = await hit(c.env.DB, adminKeys.mfa(a.id), LIMITS.adminMfa);
    const delay = adminMfaDelaySeconds(r.count);
    if (delay > 0)
      await blockUntil(c.env.DB, adminKeys.mfaWait(a.id), Math.floor(Date.now() / 1000) + delay);
    if (r.count >= LIMITS.adminMfa.limit) {
      await audit(c, { actor: a.id, action: "rate_limit.hit", meta: { scope: "admin_mfa" } });
      await notifyPaused(c, a);
      await deleteGateTickets(c.env, "challenge", a.id); // back to the password step
      return paused(c, r.retryAfterSec);
    }
    return c.json(
      authError("invalid_code", "That code didn’t work. Check the app and try again."),
      401,
    );
  }

  // Spend the challenge: only one request can win, whatever the timing.
  if ((await consumeGateTicket(c.env, "challenge", body.challenge)) !== a.id) {
    return wrongChallenge(c);
  }
  const ticket = await issueGateTicket(c.env, "handoff", a.id);
  await clear(c.env.DB, adminKeys.mfa(a.id));
  await clear(c.env.DB, adminKeys.mfaWait(a.id));
  await clear(c.env.DB, adminKeys.signinEmail(await emailRef(c.env.BETTER_AUTH_SECRET, a.email)));
  await audit(c, {
    actor: a.id,
    action: "admin.mfa.success",
    meta: { via: result.via, where: "gate" },
  });
  if (result.via === "backup") await audit(c, { actor: a.id, action: "admin.backup_code.used" });
  await audit(c, { actor: a.id, action: "admin.gate.handoff_issued" });

  // The target is built from PUBLIC_ADMIN_URL only, never from anything the browser sent.
  const origin = new URL(c.env.PUBLIC_ADMIN_URL || ADMIN_DEFAULT_ORIGIN).origin;
  return c.json({
    status: "handoff" as const,
    redirectUrl: `${origin}/handoff?ticket=${ticket.token}`,
  });
});
