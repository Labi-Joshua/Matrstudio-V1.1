"use client";

import { type FormEvent, useRef, useState } from "react";
import { adminGateCode, type GateChallenge } from "../../lib/auth/admin-gate";
import { formatWait } from "../../lib/auth/messages";
import { Banner, ToastRegion } from "./banner";
import { Button, TextButton } from "./button";
import { TextField } from "./field";
import { AuthHeader, AuthScreen } from "./shell";

/**
 * Second step of an admin sign-in on the learner sign-in screen: the 6-digit authenticator code (or
 * a backup code). Reached only after the API accepted an admin password and returned a challenge.
 * A good code redirects to the admin portal, which finishes the sign-in behind Cloudflare Access.
 */
export function AdminCodeStep({
  email,
  gate,
  onBack,
}: {
  email: string;
  gate: GateChallenge;
  /** Back to email and password. `notice` says why when the step ended by itself. */
  onBack: (notice?: "expired") => void;
}) {
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    tone: "error" | "warning";
    title: string;
    text: string;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const value = code.trim();
    const valid = backup ? /^[a-z0-9]{5}-?[a-z0-9]{5}$/i.test(value) : /^\d{6}$/.test(value);
    if (!valid) {
      setError(backup ? "Enter one of your backup codes." : "Enter all 6 digits of the code.");
      input.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    setBanner(null);
    const result = await adminGateCode({ challenge: gate.challenge, code: value });
    if (result.ok) {
      window.location.assign(result.data); // stays "pending" while the browser navigates
      return;
    }
    setPending(false);
    setCode("");
    if (result.code === "invalid_code") {
      setError("That code didn’t work. Codes change every 30 seconds, so use the newest one.");
      input.current?.focus();
    } else if (result.code === "invalid_challenge") {
      onBack("expired");
    } else if (result.code === "too_many_attempts" || result.code === "rate_limited") {
      setBanner({
        tone: "warning",
        title: "Too many attempts",
        text: `Sign-in is paused for ${formatWait(result.retryAfterSeconds ?? 900)} to keep the account safe.`,
      });
    } else if (result.code === "network_error") {
      setBanner({
        tone: "error",
        title: "Something went wrong",
        text: "We couldn’t reach Matr Studio. Check your connection and try again.",
      });
    } else {
      setBanner({ tone: "error", title: "Something went wrong", text: "Try again in a moment." });
    }
  }

  return (
    <AuthScreen>
      <ToastRegion politeness="assertive">
        {banner ? (
          <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>
            {banner.text}
          </Banner>
        ) : null}
      </ToastRegion>
      <AuthHeader
        focusTitle
        title="Enter your 2-step code"
        description={
          backup
            ? "Enter one of the backup codes you saved when you joined. Each code works once."
            : `Open your authenticator app and enter the 6-digit code for ${email}.`
        }
      />
      <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-busy={pending}>
        <TextField
          ref={input}
          key={backup ? "backup" : "code"}
          label={backup ? "Backup code" : "6-digit code"}
          name="code"
          type="text"
          inputMode={backup ? "text" : "numeric"}
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={backup ? 11 : 6}
          placeholder={backup ? "xxxxx-xxxxx" : "123456"}
          value={code}
          onChange={(e) => {
            setCode(backup ? e.target.value : e.target.value.replace(/\D/g, ""));
            setError(null);
          }}
          error={error}
          disabled={pending}
          autoFocus
        />
        <Button type="submit" pending={pending} pendingLabel="Checking">
          Verify
        </Button>
      </form>
      <div className="flex flex-col items-center gap-3 text-[14px] leading-5">
        <TextButton
          onClick={() => {
            setBackup((b) => !b);
            setCode("");
            setError(null);
          }}
          disabled={pending}
        >
          {backup ? "Use the app code instead" : "Use a backup code"}
        </TextButton>
        <TextButton onClick={() => onBack()} disabled={pending}>
          Back to sign in
        </TextButton>
      </div>
    </AuthScreen>
  );
}
