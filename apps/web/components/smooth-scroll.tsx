"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/**
 * Eased, inertial scrolling for the marketing pages (mounted by the (site) layout only, so the
 * learner app keeps native scrolling). Skipped for reduced motion. Keyboard, focus and find-in-page
 * scrolling stay native; #anchor links are eased and land below the sticky nav.
 */
export function SmoothScroll() {
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    let frame = 0;

    const start = () => {
      if (lenis || query.matches) return;
      lenis = new Lenis({ lerp: 0.1, anchors: { offset: -96 } });
      const tick = (time: number) => {
        lenis?.raf(time);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenis = undefined;
    };
    const onChange = () => (query.matches ? stop() : start());

    start();
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
      stop();
    };
  }, []);

  return null;
}
