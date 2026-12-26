"use client";

import { useCallback } from "react";
import { useToast as useShellToast } from "../ui/toast";

type Push = (toast: { tone: "success" | "error"; title: string; body?: string }) => void;

/** The portal shell owns the one toast region; this keeps the Admin screens' call shape. */
export function useToast(): Push {
  const { show } = useShellToast();
  return useCallback<Push>(
    (toast) => show({ tone: toast.tone, title: toast.title, message: toast.body }),
    [show],
  );
}
