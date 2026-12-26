import { type ApiFailure, type ApiResult, isRecord, request } from "./api";

/**
 * Admin sign-in from the learner sign-in screen. The screen first runs the normal learner sign-in.
 * Only when that says "wrong email or password" does it ask the API whether the details are an
 * admin's (POST /api/auth/admin-gate/password). The answer is a challenge only for a correct admin
 * password; every other case is the SAME failure the learner sign-in gave, so the screen never tells
 * a visitor whether an email belongs to an admin. The code step then trades challenge + code for a
 * redirect to the admin portal (packages/backend/ADMIN-AUTH.md).
 */

export type GateChallenge = { challenge: string; expiresInSeconds: number };

export function adminGatePassword(
  input: { email: string; password: string },
  signal?: AbortSignal,
) {
  return request<GateChallenge>(
    "POST",
    "/api/auth/admin-gate/password",
    { body: input, signal },
    (json) =>
      isRecord(json) &&
      json.status === "code_required" &&
      typeof json.challenge === "string" &&
      typeof json.expiresInSeconds === "number"
        ? { challenge: json.challenge, expiresInSeconds: json.expiresInSeconds }
        : undefined,
  );
}

/** Only an https address (http on localhost for development) whose path is /handoff is ever followed. */
export function safeHandoffUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    if (url.pathname !== "/handoff" || url.username || url.password || url.hash) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function adminGateCode(input: { challenge: string; code: string }, signal?: AbortSignal) {
  return request<string>("POST", "/api/auth/admin-gate/code", { body: input, signal }, (json) =>
    isRecord(json) && json.status === "handoff"
      ? (safeHandoffUrl(json.redirectUrl) ?? undefined)
      : undefined,
  );
}

export type CredentialOutcome =
  | { kind: "code_step"; challenge: GateChallenge }
  | { kind: "failure"; failure: ApiFailure };

/**
 * What to do after the learner sign-in failed. Wrong email or password: ask the gate. A correct
 * admin password gives the code step; anything else keeps the learner failure unchanged. A rate-limit
 * answer from the gate is shown as the locked state (it applies to any email alike).
 */
export async function afterLearnerFailure(
  failure: ApiFailure,
  input: { email: string; password: string },
  gate: (i: {
    email: string;
    password: string;
  }) => Promise<ApiResult<GateChallenge>> = adminGatePassword,
): Promise<CredentialOutcome> {
  if (failure.code !== "INVALID_EMAIL_OR_PASSWORD") return { kind: "failure", failure };
  const result = await gate(input);
  if (result.ok) return { kind: "code_step", challenge: result.data };
  if (result.code === "too_many_attempts" || result.code === "rate_limited") {
    return { kind: "failure", failure: result };
  }
  return { kind: "failure", failure };
}
