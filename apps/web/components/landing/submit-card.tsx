// Figma "Submit a resource" (937:26925, the "Submit card"). The newsletter card above it in the
// frame is hidden in the design, so it is not built.
import Link from "next/link";
import { ROUTES } from "../../lib/routes";

export function SubmitCard() {
  return (
    <section
      aria-labelledby="submit-heading"
      className="px-5 py-12 md:px-12 xl:px-10 xl:py-[120px]"
    >
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-8 overflow-hidden rounded-[24px] bg-bg-fill2 p-8 md:p-12 xl:min-h-[520px] xl:justify-center xl:rounded-[32px] xl:px-24 xl:py-0">
        <div className="relative flex max-w-[725px] flex-col items-start gap-5 xl:gap-6">
          <h2
            id="submit-heading"
            className="font-medium text-[36px] text-text leading-[42px] tracking-[-0.035em] md:text-[44px] md:leading-[50px] xl:text-[48px] xl:leading-[54px]"
          >
            Know a resource that taught you? Share it with everyone.
          </h2>
          <p className="max-w-[520px] text-[17px] text-text-secondary leading-7 tracking-[-0.01em] xl:text-[18px]">
            Submit a free video, article or doc you learned from. Reviewers check every link before
            it joins the library.
          </p>
          <Link
            href={ROUTES.app.submit}
            className="btn-lift mt-3 flex h-12 items-center justify-center rounded-full bg-text px-3.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]"
          >
            <span className="px-0.5">Submit a resource</span>
          </Link>
        </div>
        <img
          src="/images/site/paper-plane.svg"
          alt=""
          width={580}
          height={580}
          className="mx-auto h-auto w-full max-w-[360px] xl:absolute xl:top-[-30px] xl:right-10 xl:mx-0 xl:size-[580px] xl:max-w-none"
        />
      </div>
    </section>
  );
}
