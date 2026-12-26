// Figma "Footer" (937:27168) and the Privacy footer (977:32587): always dark, in both themes.
// Learn / Matr Studio / Legal columns, the theme switch and a row of illustrated objects.
import Link from "next/link";
import { ROUTES } from "../../lib/routes";
import { FooterArt } from "./footer-art";
import { ThemeSwitch } from "./theme-controls";

const COLUMNS = [
  {
    title: "Learn",
    links: [
      { label: "Paths", href: ROUTES.app.paths },
      { label: "Library", href: ROUTES.app.library },
      { label: "Submit a resource", href: ROUTES.app.submit },
    ],
  },
  {
    title: "Matr Studio",
    links: [
      { label: "Our mission", href: ROUTES.mission },
      { label: "Help centre", href: ROUTES.app.help },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: ROUTES.terms },
      { label: "Privacy Policy", href: ROUTES.privacy },
    ],
  },
];

export function Footer() {
  return (
    <footer className="surface-dark mt-0 rounded-t-[32px] bg-bg-fill1 pt-16 text-text md:rounded-t-[48px] md:pt-24 xl:rounded-t-[64px] xl:pt-40">
      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-12 xl:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:gap-6 xl:gap-10">
          <div className="flex-1">
            <Link href={ROUTES.home} aria-label="Matr Studio home" className="inline-block">
              <img
                src="/images/logo-nav-dark.svg"
                alt=""
                width={123}
                height={19}
                className="h-[19.5px] w-auto"
              />
            </Link>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="md:w-[150px] xl:w-[260px]">
              <p className="mb-3 font-medium text-[14px] text-text-tertiary leading-5">
                {column.title}
              </p>
              <ul className="flex flex-col gap-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="font-medium text-[16px] text-text leading-6 hover:text-primary-text"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-4 pt-16 pb-6 md:flex-row md:items-center md:justify-between md:pt-24">
          <p className="font-medium text-[14px] text-text-tertiary leading-5">
            Copyright © 2026 Matr Studio. All rights reserved.
          </p>
          <ThemeSwitch />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="relative h-[300px] overflow-hidden md:h-[420px] xl:h-[520px]"
      >
        <FooterArt />
      </div>
    </footer>
  );
}
