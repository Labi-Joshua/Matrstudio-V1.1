"use client";

import { type ReactNode, Suspense } from "react";

/** Every content route renders inside this: the Suspense that useSearchParams needs. */
export function ContentPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}
