// Figma "Hero" (937:26010) and "Tools strip" (937:26104). The one h1 of the page lives here.
import Link from "next/link";
import { ROUTES } from "../../lib/routes";

const SOURCES = [
  { label: "YouTube", src: "/images/sources/youtube.svg", invert: false },
  { label: "Medium", src: "/images/sources/medium.svg", invert: true },
  { label: "Figma", src: "/images/sources/figma.svg", invert: false },
  { label: "Smashing Magazine", src: "/images/sources/smashing-magazine.svg", invert: false },
  { label: "MDN Web Docs", src: "/images/sources/mdn.svg", invert: true },
  { label: "freeCodeCamp", src: "/images/sources/freecodecamp.svg", invert: true },
];

export function Hero() {
  return (
    <section>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-12 px-5 pt-8 pb-12 md:px-12 md:pt-14 xl:flex-row xl:justify-between xl:gap-10 xl:px-10 xl:pt-28 xl:pb-[72px]">
        <div className="flex w-full flex-col gap-8 xl:w-[640px] xl:shrink-0 xl:gap-10">
          <h1 className="enter enter-1 font-semibold text-[44px] text-text leading-[48px] tracking-[-0.035em] md:text-[64px] md:leading-[70px] xl:text-[76px] xl:leading-[84px]">
            The collaborative learning hub for product designers.
          </h1>
          <p className="enter enter-2 max-w-[560px] font-medium text-[18px] text-text-secondary leading-7 tracking-[-0.005em] xl:text-[20px] xl:leading-8">
            Free, step-by-step learning paths built from the best videos, articles and docs, plus a
            hand-picked library and a community that shares what works.
          </p>
          <div className="enter enter-3 flex flex-wrap gap-3">
            <Link
              href={ROUTES.signUp}
              className="btn-lift flex h-12 items-center justify-center rounded-full bg-text px-3.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]"
            >
              <span className="px-0.5">Get started free</span>
            </Link>
            <Link
              href={ROUTES.app.paths}
              className="btn-lift flex h-12 items-center justify-center rounded-full bg-bg-fill2 px-3.5 font-medium text-[16px] text-text leading-6 tracking-[-0.16px]"
            >
              <span className="px-0.5">Explore paths</span>
            </Link>
          </div>
        </div>
        <div className="enter enter-image w-full max-w-[680px] xl:w-[680px] xl:shrink-0">
          <img
            src="/images/site/hero-mosaic-light.webp"
            alt=""
            width={1360}
            height={1504}
            fetchPriority="high"
            className="block h-auto w-full dark:hidden"
          />
          <img
            src="/images/site/hero-mosaic-dark.webp"
            alt=""
            width={1360}
            height={1504}
            fetchPriority="high"
            className="hidden h-auto w-full dark:block"
          />
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-6 px-5 pt-6 pb-6 md:px-12 xl:gap-8 xl:pt-[72px]">
        <p className="text-center font-medium text-[15px] text-text-tertiary leading-5">
          Resources hand-picked from the places designers already learn
        </p>
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 xl:gap-x-12">
          {SOURCES.map((source) => (
            <li key={source.label} className="flex items-center gap-2.5">
              <img
                src={source.src}
                alt=""
                width={24}
                height={24}
                className={source.invert ? "invert dark:invert-0" : undefined}
              />
              <span className="font-medium text-[16px] text-text leading-6 tracking-[-0.01em]">
                {source.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
