"use client";

import { useCallback, useEffect, useRef } from "react";
import { useToast as useShellToast } from "../ui/toast";

type Push = (toast: {
  tone: "success" | "error";
  title: string;
  body?: string;
  action?: { label: string; run: () => void };
}) => void;

/** The portal shell owns the one toast region; this keeps the content screens' call shape. */
export function useToast(): Push {
  const { show } = useShellToast();
  return useCallback<Push>(
    (toast) => {
      const { action } = toast;
      show({
        tone: toast.tone,
        title: toast.title,
        message: toast.body,
        action: action ? (
          <button
            type="button"
            onClick={() => action.run()}
            className="rounded-md font-medium text-[14px] text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-primary-border"
          >
            {action.label}
          </button>
        ) : undefined,
      });
    },
    [show],
  );
}

/**
 * Shows the toast named by `?notice=` once (a page we navigated from sets it, because its own
 * toasts go away with it), then removes the parameter from the address.
 */
export function useNotice(messages: Record<string, string>) {
  const toast = useToast();
  const messagesRef = useRef(messages);
  useEffect(() => {
    const url = new URL(window.location.href);
    const key = url.searchParams.get("notice");
    if (!key) return;
    const title = messagesRef.current[key];
    if (title) toast({ tone: "success", title });
    url.searchParams.delete("notice");
    window.history.replaceState(null, "", url);
  }, [toast]);
}
