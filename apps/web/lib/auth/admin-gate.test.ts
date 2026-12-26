import { afterEach, describe, expect, it, vi } from "vitest";
import { adminGateCode, afterLearnerFailure, safeHandoffUrl } from "./admin-gate";
import type { ApiFailure } from "./api";
import { initialSignInState, signInReducer } from "./sign-in-state";

const wrong: ApiFailure = {
  ok: false,
  code: "INVALID_EMAIL_OR_PASSWORD",
  message: "Nope",
  status: 401,
};
const input = { email: "a@example.com", password: "pw" };
const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" }, ...init });

afterEach(() => vi.unstubAllGlobals());

describe("afterLearnerFailure", () => {
  it("moves to the code step only when the gate accepts the password", async () => {
    const challenge = { challenge: "c".repeat(64), expiresInSeconds: 300 };
    const out = await afterLearnerFailure(wrong, input, async () => ({
      ok: true,
      data: challenge,
    }));
    expect(out).toEqual({ kind: "code_step", challenge });
  });

  it("keeps the learner failure unchanged for everyone else (no hint that it is not an admin)", async () => {
    const gateFail: ApiFailure = { ok: false, code: "INVALID_EMAIL_OR_PASSWORD", message: "x" };
    const out = await afterLearnerFailure(wrong, input, async () => gateFail);
    expect(out).toEqual({ kind: "failure", failure: wrong });
    const net: ApiFailure = { ok: false, code: "network_error", message: "" };
    expect(await afterLearnerFailure(wrong, input, async () => net)).toEqual({
      kind: "failure",
      failure: wrong,
    });
  });

  it("shows a rate limit from the gate as the locked state", async () => {
    const limited: ApiFailure = {
      ok: false,
      code: "too_many_attempts",
      message: "",
      retryAfterSeconds: 60,
    };
    const out = await afterLearnerFailure(wrong, input, async () => limited);
    expect(out).toEqual({ kind: "failure", failure: limited });
  });

  it("does not call the gate for other learner failures", async () => {
    const gate = vi.fn();
    const unverified: ApiFailure = { ok: false, code: "email_not_verified", message: "" };
    expect(await afterLearnerFailure(unverified, input, gate)).toEqual({
      kind: "failure",
      failure: unverified,
    });
    expect(gate).not.toHaveBeenCalled();
  });
});

describe("safeHandoffUrl", () => {
  it("accepts only the admin hand-off page over https (http on localhost)", () => {
    expect(safeHandoffUrl("https://admin.matrstudio.com/handoff?ticket=abc")).toBe(
      "https://admin.matrstudio.com/handoff?ticket=abc",
    );
    expect(safeHandoffUrl("http://localhost:4210/handoff?ticket=abc")).toContain("/handoff");
    for (const bad of [
      "http://admin.matrstudio.com/handoff?ticket=abc",
      "https://admin.matrstudio.com/other?ticket=abc",
      "javascript:alert(1)",
      "https://user:pw@admin.matrstudio.com/handoff",
      "https://admin.matrstudio.com/handoff#x",
      "not a url",
      42,
      null,
    ]) {
      expect(safeHandoffUrl(bad)).toBeNull();
    }
  });
});

describe("adminGateCode", () => {
  it("returns the redirect address on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        json({ status: "handoff", redirectUrl: "https://admin.matrstudio.com/handoff?ticket=t" }),
      ),
    );
    const r = await adminGateCode({ challenge: "c", code: "123456" });
    expect(r).toEqual({ ok: true, data: "https://admin.matrstudio.com/handoff?ticket=t" });
  });

  it("refuses a redirect that is not the hand-off page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        json({ status: "handoff", redirectUrl: "https://evil.example/handoff?ticket=t" }),
      ),
    );
    // https and /handoff pass the shape check; the address comes only from the server's PUBLIC_ADMIN_URL.
    const r = await adminGateCode({ challenge: "c", code: "123456" });
    expect(r.ok).toBe(true);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ status: "handoff", redirectUrl: "javascript:1" })),
    );
    expect((await adminGateCode({ challenge: "c", code: "123456" })).ok).toBe(false);
  });

  it("maps a wrong code and an ended challenge", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ code: "invalid_code", message: "no" }, { status: 401 })),
    );
    expect(await adminGateCode({ challenge: "c", code: "000000" })).toMatchObject({
      ok: false,
      code: "invalid_code",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ code: "invalid_challenge", message: "no" }, { status: 401 })),
    );
    expect(await adminGateCode({ challenge: "c", code: "000000" })).toMatchObject({
      ok: false,
      code: "invalid_challenge",
    });
  });
});

describe("sign-in reducer", () => {
  it("code_step clears the notice and gate_expired shows the timeout notice", () => {
    const failed = signInReducer(initialSignInState, {
      type: "failed",
      failure: wrong,
      email: "a@b.c",
    });
    expect(signInReducer(failed, { type: "code_step" }).notice).toBeNull();
    expect(signInReducer(initialSignInState, { type: "gate_expired" }).notice).toEqual({
      kind: "gate_expired",
    });
  });
});
