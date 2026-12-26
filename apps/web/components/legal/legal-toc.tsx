"use client";

import { useEffect, useState } from "react";

/**
 * "On this page" list (Figma 977:32462): the section being read is in the strong text colour, the
 * others in the secondary one. The current section is the last heading that has scrolled past the
 * top of the viewport.
 */
export function LegalToc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    const update = () => {
      let current = sections[0]?.id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= 120) current = section.id;
      }
      // At the very bottom the last sections may never reach the line; pick the last one.
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections.at(-1)?.id;
      }
      setActive(current);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [items]);

  return (
    <nav aria-label="On this page" className="flex flex-col gap-4">
      <p className="font-semibold text-[15px] text-text-tertiary leading-5">On this page</p>
      <ul className="flex flex-col gap-4">
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={`block font-medium text-[16px] leading-6 hover:text-text ${
                active === id ? "text-text" : "text-text-secondary"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
