import Link from "next/link";
import type { ReactNode } from "react";
import { ROUTES } from "../../lib/routes";

/**
 * A short message page for links that emails sent during the waitlist still point at
 * (/verified, /verify-already, /verify-expired, /verify-failed). The waitlist is closed, so they
 * just say what happened and send people on. Same grey panel as the legal pages. Not indexed.
 */
export function NoticePage({
  title,
  children,
  secondary,
}: {
  title: string;
  children: ReactNode;
  secondary?: { href: string; label: string };
}) {
  const other = secondary ?? { href: ROUTES.home, label: "Back to home" };
  return (
    <main className="px-5 pt-2 pb-24 md:px-12 xl:px-10 xl:pt-12">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-6 rounded-[24px] bg-bg-fill2 px-6 py-16 md:rounded-[32px] md:px-14 md:py-24 xl:px-24 xl:py-32">
        <h1 className="max-w-[800px] font-semibold text-[40px] text-text leading-[46px] tracking-[-0.035em] md:text-[56px] md:leading-[62px] xl:text-[72px] xl:leading-[80px]">
          {title}
        </h1>
        <p className="max-w-[680px] font-medium text-[17px] text-text-secondary leading-7 tracking-[-0.005em] md:text-[20px] md:leading-8">
          {children}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={ROUTES.app.paths}
            className="btn-lift flex h-12 items-center justify-center rounded-full bg-text px-3.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">Explore paths</span>
          </Link>
          <Link
            href={other.href}
            className="btn-lift flex h-12 items-center justify-center rounded-full bg-bg-fill4 px-3.5 font-medium text-[16px] text-text leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">{other.label}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
