"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { FooterObjects, FooterPrivacyObjects } from "./footer-objects";

const LEGAL_PATHS = ["/privacy", "/terms"];

/**
 * The row of objects at the foot of the page: the padlock and shield set on the legal pages
 * (Figma "Footer privacy objects"), the books-and-brushes set everywhere else. Inline SVG, split
 * per object so each one drifts on its own (see .fo in globals.css); the loops pause while the
 * footer is off screen, and are off entirely for reduced motion.
 */
export function FooterArt() {
  const pathname = usePathname() ?? "";
  const legal = LEGAL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) svg.removeAttribute("data-paused");
      else svg.setAttribute("data-paused", "");
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      viewBox="0 0 1920 520"
      width={1920}
      height={520}
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="fo-art absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 xl:min-w-full"
    >
      {legal ? <FooterPrivacyObjects /> : <FooterObjects />}
    </svg>
  );
}
