"use client";

import { usePathname } from "next/navigation";

const LEGAL_PATHS = ["/privacy", "/terms"];

/**
 * The row of objects at the foot of the page: the padlock and shield set on the legal pages
 * (Figma "Footer privacy objects"), the books-and-brushes set everywhere else.
 */
export function FooterArt() {
  const pathname = usePathname() ?? "";
  const legal = LEGAL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return (
    <img
      src={legal ? "/images/site/footer-privacy-objects.svg" : "/images/site/footer-objects.svg"}
      alt=""
      width={1920}
      height={520}
      className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 xl:min-w-full"
    />
  );
}
