import type { ReactNode } from "react";

/** Wraps a Super admin page. The portal shell supplies the padding and the one toast region. */
export function PageFrame({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-col gap-6">{children}</div>;
}
