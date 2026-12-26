import type { Bindings } from "../env";
import { hashSessionToken } from "./session-hash";
import { toHex } from "./util";

// Tickets for signing in to the admin portal from the learner sign-in screen. Both kinds are 256
// random bits, stored only as a SHA-256 hash, and spent with one conditional UPDATE so a ticket
// works exactly once even under parallel requests. See ADMIN-AUTH.md, "Sign in from the learner screen".
export const GATE_CHALLENGE_SECONDS = 5 * 60;
export const GATE_HANDOFF_SECONDS = 60;

export type GateKind = "challenge" | "handoff";

const nowSec = () => Math.floor(Date.now() / 1000);

export async function issueGateTicket(
  env: Pick<Bindings, "DB">,
  kind: GateKind,
  adminId: string,
): Promise<{ token: string; expiresInSeconds: number }> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const ttl = kind === "challenge" ? GATE_CHALLENGE_SECONDS : GATE_HANDOFF_SECONDS;
  const now = nowSec();
  // One live ticket of each kind per admin: a new password step replaces an earlier challenge.
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM admin_gate_tickets WHERE admin_id = ? AND kind = ? AND used_at IS NULL",
    ).bind(adminId, kind),
    env.DB.prepare(
      `INSERT INTO admin_gate_tickets (id, kind, token_hash, admin_id, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), kind, await hashSessionToken(token), adminId, now, now + ttl),
  ]);
  return { token, expiresInSeconds: ttl };
}

/** Admin id of a live, unused ticket of this kind, without spending it. */
export async function peekGateTicket(
  env: Pick<Bindings, "DB">,
  kind: GateKind,
  token: string,
): Promise<string | null> {
  if (!token || token.length > 200) return null;
  const row = await env.DB.prepare(
    `SELECT admin_id FROM admin_gate_tickets
      WHERE token_hash = ? AND kind = ? AND used_at IS NULL AND expires_at > ?`,
  )
    .bind(await hashSessionToken(token), kind, nowSec())
    .first<{ admin_id: string }>();
  return row?.admin_id ?? null;
}

/** Spends a ticket. Returns the admin id only for the one request that wins the conditional UPDATE. */
export async function consumeGateTicket(
  env: Pick<Bindings, "DB">,
  kind: GateKind,
  token: string,
): Promise<string | null> {
  if (!token || token.length > 200) return null;
  const now = nowSec();
  const row = await env.DB.prepare(
    `UPDATE admin_gate_tickets SET used_at = ?
      WHERE token_hash = ? AND kind = ? AND used_at IS NULL AND expires_at > ?
      RETURNING admin_id`,
  )
    .bind(now, await hashSessionToken(token), kind, now)
    .first<{ admin_id: string }>();
  return row?.admin_id ?? null;
}

export async function deleteGateTickets(
  env: Pick<Bindings, "DB">,
  kind: GateKind,
  adminId: string,
): Promise<void> {
  await env.DB.prepare("DELETE FROM admin_gate_tickets WHERE admin_id = ? AND kind = ?")
    .bind(adminId, kind)
    .run();
}
