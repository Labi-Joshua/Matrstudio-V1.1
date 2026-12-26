// Figma "Who it's for" (937:26864): three audience cards and a founder quote.
import Link from "next/link";
import type { ReactNode } from "react";
import { ROUTES } from "../../lib/routes";
import { GraduationCapIcon, QuoteIcon, ShapesIcon, SparklesIcon } from "./icons";

const PERSONAS: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "New designers",
    body: "Start from zero with paths that build on each other.",
    icon: <GraduationCapIcon />,
  },
  {
    title: "Working designers",
    body: "Fill the gaps with focused paths and a searchable library.",
    icon: <ShapesIcon />,
  },
  {
    title: "Career switchers",
    body: "Learn the craft and the tools at your own pace.",
    icon: <SparklesIcon />,
  },
];

export function Who() {
  return (
    <section
      aria-labelledby="who-heading"
      className="bg-[linear-gradient(to_bottom,var(--color-bg-base),var(--color-bg-fill1)_22%,var(--color-bg-fill1)_78%,var(--color-bg-base))] px-5 py-14 md:px-12 xl:px-10 xl:py-24"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mx-auto flex max-w-[704px] flex-col items-center gap-8 text-center">
          <h2
            id="who-heading"
            className="font-medium text-[36px] text-text leading-[42px] tracking-[-0.035em] md:text-[48px] md:leading-[54px] xl:text-[56px] xl:leading-[62px]"
          >
            Just starting or levelling up? It works for both.
          </h2>
          <Link
            href={ROUTES.app.paths}
            className="btn-lift flex h-12 items-center justify-center rounded-full bg-bg-fill4 px-3.5 font-medium text-[16px] text-text leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">Explore paths</span>
          </Link>
        </div>
        <ul className="mt-12 grid gap-4 md:grid-cols-3 xl:mt-20">
          {PERSONAS.map((persona) => (
            <li
              key={persona.title}
              className="flex flex-col justify-between gap-16 rounded-[24px] bg-bg-elevation-1 p-6 md:min-h-[360px] xl:min-h-[500px] xl:gap-0 xl:p-8"
            >
              <p className="flex items-center gap-3 font-medium text-[18px] text-text leading-6">
                <span className="text-primary-text">{persona.icon}</span>
                {persona.title}
              </p>
              <p className="font-medium text-[22px] text-text leading-7 tracking-[-0.01em] xl:text-[24px]">
                {persona.body}
              </p>
            </li>
          ))}
        </ul>
        <figure className="mt-16 flex flex-col gap-8 xl:mt-40 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-col gap-6 xl:gap-10">
            <span className="text-primary-text">
              <QuoteIcon />
            </span>
            <blockquote className="max-w-[900px] font-medium text-[30px] text-text leading-[38px] tracking-[-0.035em] md:text-[40px] md:leading-[48px] xl:text-[56px] xl:leading-[64px]">
              The best design lessons are already free. We built Matr Studio to put them in the
              right order.
            </blockquote>
          </div>
          <figcaption className="flex shrink-0 items-center gap-3">
            <img
              src="/images/site/persona.webp"
              alt=""
              width={56}
              height={56}
              className="size-14 rounded-full"
            />
            <div>
              <p className="font-medium text-[16px] text-text leading-5">Owolabi Joshua</p>
              <p className="text-[14px] text-text-tertiary leading-5">Designer, Matr Studio</p>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
