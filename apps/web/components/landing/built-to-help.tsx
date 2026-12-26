// Figma "Built to help" (937:26122): three columns of small product cards. All numbers and names
// here are the design's sample content, not live figures.
import type { ReactNode } from "react";
import { GraduationCapIcon, HandHeartIcon, RocketIcon } from "./icons";

const CARD = "rounded-[16px] border border-border-soft bg-bg-elevation-1 shadow-e1";
const MUTED_CARD = "rounded-[16px] border border-border-soft bg-bg-fill1";
const BODY = "text-[16px] text-text-secondary leading-[21px]";

function Ring({ percent }: { percent: number }) {
  const r = 22;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative size-12 shrink-0">
      <svg viewBox="0 0 48 48" className="size-12 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" className="stroke-bg-fill2" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${(circumference * percent) / 100} ${circumference}`}
          className="stroke-primary"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-medium text-[11px] text-text">
        {percent}%
      </span>
    </div>
  );
}

function Stat({ value, total, label }: { value: number; total: number; label: string }) {
  return (
    <div>
      <p className="flex items-baseline gap-1 font-semibold text-[22px] text-text leading-[27px]">
        {value}
        <span className="font-medium text-[12px] text-text-tertiary">/{total}</span>
      </p>
      <p className="font-medium text-[12px] text-text-secondary leading-4">{label}</p>
    </div>
  );
}

function CardTitle({ children, icon }: { children: ReactNode; icon: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-medium text-[16px] text-text leading-[22px]">{children}</h2>
      <span className="text-text-secondary">{icon}</span>
    </div>
  );
}

export function BuiltToHelp() {
  return (
    <section aria-label="What Matr Studio gives you" className="px-5 py-12 md:px-12 xl:py-20">
      <div className="mx-auto grid max-w-[1000px] gap-8 md:grid-cols-2 md:gap-6 xl:flex xl:items-center xl:justify-center xl:gap-[60px]">
        <div className="flex flex-col gap-4 xl:w-[280px] xl:shrink-0">
          <div className={`${CARD} flex flex-col gap-5 p-6`}>
            <CardTitle icon={<GraduationCapIcon />}>Structured Learning Paths</CardTitle>
            <p className={BODY}>
              Self-paced paths that take you from the basics to shipped work, one lesson at a time.
            </p>
            <div className="flex items-center justify-between">
              <Stat value={12} total={32} label="Modules completed" />
              <Ring percent={24} />
            </div>
          </div>
          <div className={`${MUTED_CARD} flex flex-col gap-3 p-6`}>
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary-accent text-primary-text">
                <RocketIcon width={20} height={20} />
              </span>
              <p className="font-semibold text-[32px] text-text leading-[44px]">96%</p>
            </div>
            <p className={BODY}>
              We filter out the fluff, so every resource you open is worth your time.
            </p>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[360px] flex-col items-center gap-6 md:order-last md:col-span-2 xl:order-none xl:w-[316px] xl:shrink-0">
          <div className="relative w-full pt-[32px]">
            <span
              aria-hidden="true"
              className="absolute top-1 left-[40px] h-8 w-[calc(100%-80px)] rounded-t-[14px] bg-primary"
            />
            <span
              aria-hidden="true"
              className="absolute top-4 left-7 h-8 w-[calc(100%-56px)] rounded-t-[14px] bg-bg-fill2"
            />
            <div className={`${CARD} relative flex flex-col gap-3 p-5 shadow-card`}>
              <div className="flex items-center gap-3 border-border-soft border-b pb-4">
                <img
                  src="/images/site/avatar-profile.webp"
                  alt=""
                  width={36}
                  height={36}
                  className="size-9 rounded-full"
                />
                <div>
                  <p className="font-medium text-[18px] text-text leading-[22px]">Arthur Taylor</p>
                  <p className="text-[14px] text-text-secondary leading-[18px]">
                    Community Contributor
                  </p>
                </div>
              </div>
              <p className={BODY}>
                See your submissions, reviews and finished lessons in one place.
              </p>
              <p className="flex justify-between text-[13px] leading-4">
                <span className="text-text-secondary">Profile details</span>
                <span className="font-medium text-primary-text">View activity</span>
              </p>
            </div>
          </div>
          <div className="flex w-full flex-col items-center gap-3 text-center">
            <p className="text-[15px] text-text-secondary leading-[19px]">
              Your <span className="font-medium text-text">Contribution Score</span> is 710
            </p>
            <p className="text-[12px] text-text-secondary leading-4">
              You are in the top 5% of active community reviewers.
            </p>
            <div aria-hidden="true" className="flex w-full max-w-[300px] justify-between">
              {Array.from({ length: 32 }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative segments
                  key={i}
                  className={`h-5 w-[7px] rounded-[2px] ${i < 26 ? "bg-primary" : "bg-bg-fill2"}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:w-[280px] xl:shrink-0">
          <div className={`${MUTED_CARD} p-6`}>
            <p className={BODY}>
              Videos, articles and docs, hand-picked and tagged by topic so you find the right one
              fast.
            </p>
          </div>
          <div className={`${CARD} flex flex-col gap-4 p-6`}>
            <CardTitle icon={<HandHeartIcon />}>Share what taught you</CardTitle>
            <p className={BODY}>
              Submit the free resources that helped you. Reviewers check each one before it joins
              the library.
            </p>
            <div className="flex items-center justify-between">
              <Stat value={25} total={32} label="Submissions approved" />
              <Ring percent={64} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
