"use client";

import type { ApiResult } from "../../lib/api";
import { useReauth as useShellReauth } from "../../lib/session/provider";

/**
 * Fresh-auth for sensitive team and role changes. The shell owns the "Confirm it's you" modal
 * (POST /reauth); `run(fn)` calls an action and, when the API answers 401 reauth_required, opens
 * that modal and retries once. A cancelled modal resolves with the original failure.
 */
export function useReauth(): {
  run: <T>(action: () => Promise<ApiResult<T>>) => Promise<ApiResult<T>>;
} {
  const { runWithReauth } = useShellReauth();
  return { run: runWithReauth };
}
