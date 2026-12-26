"use client";

import { useCallback } from "react";
import { useToast as useShellToast } from "../ui/toast";

export type Toast = { tone: "success" | "error" | "info"; title: string; body?: string };

/** The portal shell owns the one toast region; this keeps the People screens' call shape. */
export function useToast(): (toast: Toast) => void {
  const { show } = useShellToast();
  return useCallback(
    (toast: Toast) => show({ tone: toast.tone, title: toast.title, message: toast.body }),
    [show],
  );
}

/** A toast for a failed request: the API's own message when it has one. */
export function failureToast(title: string, message?: string): Toast {
  return { tone: "error", title, body: message };
}
