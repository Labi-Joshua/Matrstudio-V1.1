// Figma "Why" (937:26737): the "Learning design is hard" card with its two illustrations. It is
// also the target of the nav's "Our mission" link (#why).
import Link from "next/link";
import { ROUTES } from "../../lib/routes";

export function Why() {
  return (
    <section
      id="why"
      aria-labelledby="why-heading"
      className="px-5 py-12 md:px-12 xl:px-10 xl:py-12"
    >
      <div className="relative mx-auto flex min-h-[420px] max-w-[1440px] flex-col items-center justify-center overflow-hidden rounded-[24px] bg-bg-fill2 px-6 py-16 text-center md:min-h-[480px] xl:min-h-[516px] xl:rounded-[32px] xl:py-24">
        <img
          src="/images/site/calm-desk.svg"
          alt=""
          width={370}
          height={424}
          className="pointer-events-none absolute bottom-0 left-0 hidden h-[70%] w-auto md:block xl:h-[82%]"
        />
        <img
          src="/images/site/shipping-box.svg"
          alt=""
          width={370}
          height={424}
          className="pointer-events-none absolute right-0 bottom-0 hidden h-[70%] w-auto md:block xl:h-[82%]"
        />
        <div className="relative flex max-w-[840px] flex-col items-center gap-5 md:px-24 xl:px-0">
          <h2
            id="why-heading"
            className="font-medium text-[36px] text-text leading-[42px] tracking-[-0.035em] md:text-[48px] md:leading-[54px] xl:text-[60px] xl:leading-[68px]"
          >
            Learning design is hard.
            <br className="hidden md:block" /> Let’s make it easier.
          </h2>
          <p className="max-w-[620px] text-[17px] text-text-secondary leading-7 tracking-[-0.01em] xl:text-[18px]">
            Matr Studio turns the scattered internet into clear paths, so you spend your time
            learning, not searching.
          </p>
          <Link
            href={ROUTES.signUp}
            className="btn-lift mt-3 flex h-12 items-center justify-center rounded-full bg-text px-3.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">Get started free</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
