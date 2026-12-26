import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Decorative line icon: always hidden from assistive technology. */
function Svg(props: IconProps) {
  return <svg aria-hidden="true" {...base} {...props} />;
}

export const MoonIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Svg>
);

export const SunIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </Svg>
);

export const ChevronRightIcon = (p: IconProps) => (
  <Svg width={16} height={16} strokeWidth={2} {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const GraduationCapIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m2.5 9.5 9.5-5 9.5 5-9.5 5-9.5-5Z" />
    <path d="M6 11.5v4.2c0 1.2 2.7 2.8 6 2.8s6-1.6 6-2.8v-4.2M21.5 9.5v5" />
  </Svg>
);

export const RocketIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14.5 4.5c2.8-1.2 5-1.2 5-1.2s0 2.2-1.2 5l-5.3 5.3-3.8-3.8 5.3-5.3Z" />
    <path d="M9.2 10.7 6 11l-2 3 4 1M13.3 14.8 13 18l-3 2-1-4M5 19c-.5-1.5-.5-3 0-4" />
    <circle cx="15" cy="9" r="1" />
  </Svg>
);

export const HandHeartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 14h3l3.5 1.5h3.2a1.3 1.3 0 0 1 0 2.6H10M13 17.4l5.2-2.1a1.6 1.6 0 0 1 1.7 2.6L14 21H8.5L3 18.5" />
    <path d="M15.5 10.8c-2.2-1.6-3.5-2.6-3.5-4.2a2.3 2.3 0 0 1 3.5-1.9 2.3 2.3 0 0 1 3.5 1.9c0 1.6-1.3 2.6-3.5 4.2Z" />
  </Svg>
);

export const ShapesIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9.5" y="2.5" width="5" height="5" rx="1.2" transform="rotate(45 12 5)" />
    <rect x="3.5" y="8.5" width="5" height="5" rx="1.2" transform="rotate(45 6 11)" />
    <rect x="15.5" y="8.5" width="5" height="5" rx="1.2" transform="rotate(45 18 11)" />
    <rect x="9.5" y="14.5" width="5" height="5" rx="1.2" transform="rotate(45 12 17)" />
  </Svg>
);

export const SparklesIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 4.5c.7 3.8 2.2 5.3 6 6-3.8.7-5.3 2.2-6 6-.7-3.8-2.2-5.3-6-6 3.8-.7 5.3-2.2 6-6Z" />
    <path d="M18.5 3v4M16.5 5h4M18 16v4M16 18h4" />
  </Svg>
);

export const QuoteIcon = (p: IconProps) => (
  <svg width={32} height={32} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M4 18v-5.2C4 8.6 6 6.2 9.5 5.5l.6 1.8C8.4 7.9 7.6 9 7.5 10.5H10V18H4Zm9 0v-5.2c0-4.2 2-6.6 5.5-7.3l.6 1.8c-1.7.6-2.5 1.7-2.6 3.2H19V18h-6Z" />
  </svg>
);

export const StarIcon = (p: IconProps) => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8L12 2.8Z" />
  </svg>
);
