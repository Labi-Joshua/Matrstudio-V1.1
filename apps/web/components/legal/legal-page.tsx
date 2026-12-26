import { Fragment } from "react";
import type { Inline, LegalDoc } from "../../lib/pages/legal-docs";
import { LegalToc } from "./legal-toc";

/**
 * Figma "Privacy Policy" frames (Desktop 976:32445, Tablet 978:32477, Mobile 978:32750), used for
 * the Terms of Service too: a grey hero panel, then the sections, with the sticky "On this page"
 * list beside them on desktop (the tablet and mobile frames have none).
 */
function Text({ parts }: { parts: Inline[] }) {
  return parts.map((part, i) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
    if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
    if ("b" in part) {
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
        <strong key={i} className="font-semibold text-text">
          {part.b}
        </strong>
      );
    }
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
      <mark key={i} className="bg-transparent text-primary-text">
        {part.todo}
      </mark>
    );
  });
}

const BODY =
  "text-[16px] text-text-secondary leading-[26px] tracking-[-0.005em] md:text-[18px] md:leading-[30px]";

function Bullets({ items }: { items: Inline[][] }) {
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
        <li key={i} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-[13px] size-1.5 shrink-0 rounded-full bg-primary md:mt-[12px]"
          />
          <span className={`min-w-0 flex-1 ${BODY}`}>
            <Text parts={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const toc = [
    ...doc.sections.map((s) => ({ id: s.id, label: s.title })),
    { id: doc.contact.id, label: "Contact us" },
  ];

  return (
    <main>
      <section className="px-5 pt-2 md:px-12 xl:px-10 xl:pt-12">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 rounded-[24px] bg-bg-fill2 px-6 py-12 md:gap-6 md:rounded-[32px] md:px-14 md:py-20 xl:px-24 xl:py-28">
          <p className="font-semibold text-[15px] text-text-tertiary leading-5">Legal</p>
          <h1 className="font-semibold text-[44px] text-text leading-[48px] tracking-[-0.035em] md:text-[64px] md:leading-[72px] xl:text-[84px] xl:leading-[92px]">
            {doc.title}
          </h1>
          <p className="max-w-[680px] font-medium text-[17px] text-text-secondary leading-7 tracking-[-0.005em] md:text-[20px] md:leading-8">
            {doc.intro}
          </p>
          <p className="max-w-[680px] font-medium text-[14px] text-text-tertiary leading-5 md:text-[15px]">
            Last updated {doc.updated} · Effective {doc.effective}
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1440px] items-start gap-[120px] px-5 pt-10 pb-24 md:px-12 md:pt-24 xl:px-10 xl:pb-40">
        <aside className="sticky top-8 hidden w-[300px] shrink-0 xl:block">
          <LegalToc items={toc} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-10 md:gap-14">
          <div className="flex flex-col gap-5 rounded-[20px] bg-bg-fill2 p-6 md:rounded-[24px] md:p-10">
            <h2 className="font-semibold text-[22px] text-text leading-8 tracking-[-0.01em] md:text-[24px]">
              The short version
            </h2>
            <Bullets items={doc.summary.map((point) => [point])} />
          </div>

          {doc.sections.map((section) => (
            <article key={section.id} id={section.id} className="flex scroll-mt-8 flex-col gap-4">
              <h2 className="font-semibold text-[26px] text-text leading-8 tracking-[-0.02em] md:text-[32px] md:leading-10">
                {section.title}
              </h2>
              {section.blocks.map((block, j) =>
                "p" in block ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
                  <p key={j} className={BODY}>
                    <Text parts={block.p} />
                  </p>
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
                  <Bullets key={j} items={block.ul} />
                ),
              )}
            </article>
          ))}

          <div
            id={doc.contact.id}
            className="flex scroll-mt-8 flex-col gap-4 rounded-2xl bg-bg-fill1 p-6 sm:flex-row sm:items-center md:p-7"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h2 className="font-semibold text-[22px] text-text leading-8 tracking-[-0.01em] md:text-[24px]">
                {doc.contact.title}
              </h2>
              <p className={BODY}>{doc.contact.text}</p>
            </div>
            <a
              href={`mailto:${doc.contact.email}`}
              className="btn-lift flex shrink-0 items-center justify-center self-start rounded-lg bg-text px-3 py-2.5 font-medium text-[16px] text-bg-base leading-6 tracking-[-0.16px]"
            >
              <span className="px-0.5">Email us</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
