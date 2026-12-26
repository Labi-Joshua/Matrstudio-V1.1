"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { homeFor } from "../../lib/nav/menu";
import { ADMIN_ROUTES } from "../../lib/nav/routes";
import { exchangeHandoff } from "../../lib/session/api";
import { Banner, StatusRegion } from "../ui/banner";
import { ButtonLink } from "../ui/button";
import { AuthCard, AuthHeader, InfoRow } from "./auth-frame";

/**
 * Landing page of the sign-in that started on the learner screen (matrstudio.com): the password and
 * 2-step code were already checked there, and the address carries a 60 second, single-use ticket.
 * This page (behind Cloudflare Access) swaps the ticket for the admin session and opens the portal.
 * The ticket is removed from the address bar before anything else happens.
 */

// React runs effects twice in development; a ticket works once, so read and spend it exactly once.
let started: Promise<Awaited<ReturnType<typeof exchangeHandoff>>> | null = null;

function startExchange() {
  if (!started) {
    const params = new URLSearchParams(window.location.search);
    const ticket = params.get("ticket") ?? "";
    window.history.replaceState(window.history.state, "", window.location.pathname);
    started = ticket
      ? exchangeHandoff(ticket)
      : Promise.resolve({
          ok: false as const,
          code: "invalid_ticket",
          message: "That sign-in link has expired.",
        });
  }
  return started;
}

export function HandoffScreen() {
  const router = useRouter();
  const [state, setState] = useState<"working" | "expired" | "offline" | "error">("working");

  useEffect(() => {
    let live = true;
    startExchange().then((result) => {
      if (!live) return;
      if (result.ok) {
        router.replace(homeFor(result.data.admin));
        return;
      }
      setState(
        result.code === "network_error"
          ? "offline"
          : result.code === "invalid_ticket"
            ? "expired"
            : "error",
      );
    });
    return () => {
      live = false;
    };
  }, [router]);

  if (state === "working") {
    return (
      <AuthCard>
        <AuthHeader focusTitle title="Signing you in" description="One moment." />
        <StatusRegion politeness="polite">
          <InfoRow>Opening the admin portal</InfoRow>
        </StatusRegion>
      </AuthCard>
    );
  }
  return (
    <AuthCard>
      <AuthHeader
        focusTitle
        title={state === "expired" ? "This sign-in link has expired" : "We couldn’t sign you in"}
        description={
          state === "expired"
            ? "It only works once, for a minute. Sign in again to get a new one."
            : "Something went wrong. Sign in again to try once more."
        }
      />
      <StatusRegion politeness="assertive">
        {state === "offline" ? (
          <Banner tone="error" title="We couldn’t reach the server">
            Check your connection, then sign in again.
          </Banner>
        ) : null}
      </StatusRegion>
      <ButtonLink href={ADMIN_ROUTES.signIn}>Back to sign in</ButtonLink>
    </AuthCard>
  );
}
