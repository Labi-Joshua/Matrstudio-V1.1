// Figma "Landing / Nav" (937:25998). Desktop: every link, the theme toggle and Sign in. Tablet:
// the wordmark, the theme toggle and Sign in. Phone: the wordmark and Get started.
import Link from "next/link";
import { ROUTES } from "../../lib/routes";
import { ThemeToggle } from "./theme-controls";

const LINKS = [
  { label: "Paths", href: ROUTES.app.paths },
  { label: "Library", href: ROUTES.app.library },
  { label: "Submit a resource", href: ROUTES.app.submit },
  { label: "Our mission", href: ROUTES.mission },
  { label: "Help centre", href: ROUTES.app.help },
];

const PILL =
  "btn-lift flex h-12 items-center justify-center rounded-full bg-text px-3.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]";

export function Nav() {
  return (
    <header className="enter enter-nav flex h-[88px] items-center px-4 md:px-12 xl:px-10">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between pr-1 pl-1 md:pr-2 md:pl-5"
      >
        <Link href={ROUTES.home} aria-label="Matr Studio home" className="flex items-center">
          <img
            src="/images/logo-nav.svg"
            alt=""
            width={123}
            height={19}
            className="block h-[19.5px] w-auto dark:hidden"
          />
          <img
            src="/images/logo-nav-dark.svg"
            alt=""
            width={123}
            height={19}
            className="hidden h-[19.5px] w-auto dark:block"
          />
        </Link>
        <div className="flex items-center gap-3 xl:gap-7">
          <ul className="hidden items-center gap-7 xl:flex">
            {LINKS.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="whitespace-nowrap font-medium text-[16px] text-text leading-5 tracking-[-0.16px] hover:text-primary-text"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <Link href={ROUTES.signIn} className={`${PILL} hidden md:flex`}>
            <span className="px-0.5">Sign in</span>
          </Link>
          <Link href={ROUTES.signUp} className={`${PILL} h-10 md:hidden`}>
            <span className="px-0.5">Get started</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
