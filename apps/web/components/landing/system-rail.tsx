// Figma "More of the system" (937:26130): the heading, four alternating rows of copy beside a
// product screen, and the Get started button. The screens are renders of the design's app frames.
import Link from "next/link";
import { ROUTES } from "../../lib/routes";
import { ChevronRightIcon } from "./icons";

type Row = {
  title: string;
  body: string;
  links: { label: string; href: string }[];
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageFirst: boolean;
};

const ROWS: Row[] = [
  {
    title: "We find the lessons. You take them.",
    body: "Every path strings free videos, articles and docs into an order that makes sense, from your first wireframe to a shipped design system.",
    links: [{ label: "Discover paths", href: ROUTES.app.paths }],
    image: "screen-path",
    imageWidth: 1280,
    imageHeight: 853,
    imageFirst: false,
  },
  {
    title: "We sort the library. You search it.",
    body: "Every resource is tagged by topic, format and source, so the one video you need is a search away.",
    links: [{ label: "Browse the library", href: ROUTES.app.library }],
    image: "screen-library",
    imageWidth: 1280,
    imageHeight: 853,
    imageFirst: true,
  },
  {
    title: "We keep track. You keep going.",
    body: "Mark a lesson done and your progress updates everywhere. Bookmark anything you want to come back to.",
    links: [
      { label: "See your progress", href: ROUTES.dashboard },
      { label: "Open saved", href: ROUTES.app.saved },
    ],
    image: "screen-home",
    imageWidth: 1280,
    imageHeight: 853,
    imageFirst: false,
  },
  {
    title: "You share what taught you. We check it.",
    body: "Submit a free resource you learned from. Reviewers look at every link before it goes into a path.",
    links: [{ label: "Submit a resource", href: ROUTES.app.submit }],
    image: "screen-submit",
    imageWidth: 1280,
    imageHeight: 853,
    imageFirst: true,
  },
];

export function SystemRail() {
  return (
    <section aria-labelledby="system-heading" className="px-5 pt-12 md:px-12 xl:px-10 xl:pt-32">
      <div className="mx-auto max-w-[1440px]">
        <h2
          id="system-heading"
          className="mx-auto max-w-[720px] pb-10 text-center font-medium text-[36px] text-text leading-[42px] tracking-[-0.035em] md:text-[48px] md:leading-[54px] xl:py-14 xl:text-[56px] xl:leading-[62px]"
        >
          Matr Studio lets you decide how you learn.
        </h2>
        <div className="stack-cards flex flex-col gap-4 xl:gap-0">
          {ROWS.map((row, index) => (
            <div key={row.title} data-no-reveal="" className={`stack-card stack-card-${index + 1}`}>
              <div className="stack-card-face flex flex-col items-center gap-8 rounded-[24px] border border-border-soft bg-bg-base px-5 py-8 shadow-card md:px-8 md:py-10 xl:flex-row xl:justify-center xl:gap-[48px] xl:rounded-[32px] xl:px-12 xl:py-[49px]">
                <div
                  className={`flex w-full flex-col gap-4 xl:w-[360px] xl:shrink-0 ${
                    row.imageFirst ? "xl:order-2 xl:ml-[56px]" : "xl:mr-0"
                  } max-w-[560px]`}
                >
                  <h3 className="font-medium text-[32px] text-text leading-[38px] tracking-[-0.03em] xl:text-[40px] xl:leading-[46px]">
                    {row.title}
                  </h3>
                  <p className="text-[17px] text-text-secondary leading-7 tracking-[-0.01em]">
                    {row.body}
                  </p>
                  <ul className="flex flex-col">
                    {row.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="link-slide inline-flex h-10 items-center gap-2 font-medium text-[16px] text-text leading-6 hover:text-primary-text"
                        >
                          {link.label}
                          <ChevronRightIcon />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className={`w-full max-w-[734px] rounded-[24px] bg-bg-fill2 p-4 sm:p-8 md:p-[47px] xl:rounded-[32px] ${
                    row.imageFirst ? "xl:order-1" : ""
                  }`}
                >
                  <div className="overflow-hidden rounded-[10px] bg-bg-base shadow-card">
                    <img
                      src={`/images/site/${row.image}.webp`}
                      alt=""
                      width={row.imageWidth}
                      height={row.imageHeight}
                      loading="lazy"
                      className="block h-auto w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-center border-border-soft border-t pt-10 xl:pt-12">
          <Link
            href={ROUTES.signUp}
            className="btn-lift flex h-12 items-center justify-center rounded-full bg-bg-fill2 px-3.5 font-medium text-[16px] text-text leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">Get started free</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
