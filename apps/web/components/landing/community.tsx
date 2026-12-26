// Figma "gallery-and-headline" (959:21189): a mosaic of avatars and a headline, then three quotes.
// The names, roles and quotes are the design's placeholder testimonials, not real customers.
import { StarIcon } from "./icons";

// Tile boxes in the design's 1240 x 500 frame, as [x, y, w, h].
const TILES: [number, number, number, number][] = [
  [0, 73.9, 132.9, 187.7],
  [0, 280.6, 132.9, 187.7],
  [158.2, 48.6, 132.9, 137.1],
  [158.2, 202.5, 132.9, 137.1],
  [158.2, 356.5, 132.9, 137.1],
  [316.3, 73.9, 132.9, 295.2],
  [474.5, 23.3, 132.9, 297.3],
  [632.7, 23.3, 132.9, 297.3],
  [790.8, 73.9, 132.9, 295.2],
  [949, 48.6, 132.9, 137.1],
  [949, 202.5, 132.9, 137.1],
  [949, 356.5, 132.9, 137.1],
  [1107.1, 73.9, 132.9, 187.7],
  [1107.1, 280.6, 132.9, 187.7],
];

// Avatars on the mosaic, as [x, y] (60 x 60).
const AVATARS: [number, number, string][] = [
  [590, 250.7, "avatar-1"],
  [103, 240.7, "avatar-2"],
  [748, 79.7, "avatar-3"],
  [274, 111.7, "avatar-4"],
  [1064, 219.7, "avatar-5"],
];

const TESTIMONIALS = [
  {
    quote:
      '"The V1 resource index was pinned to my browser. If the new learning paths are as well-organized as that directory, this is going to be incredibly useful."',
    name: "Abraham O.",
    role: "UI UX Newbie",
    avatar: "t-1",
  },
  {
    quote:
      '"They always kept the fluff out of the original directory. I’m really excited to see that same level of curation applied to self-paced courses and a community."',
    name: "Faith A.",
    role: "Brand Designer",
    avatar: "t-2",
  },
  {
    quote:
      '"I found some of my most-used tools through the first version of Matrstudio. Adding structured learning and chat rooms feels like the perfect next step."',
    name: "Ebube V.",
    role: "Graphic Designer",
    avatar: "t-3",
  },
];

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export function Community() {
  return (
    <section
      aria-labelledby="community-heading"
      className="px-5 pt-12 pb-16 md:px-12 xl:px-10 xl:pt-16 xl:pb-24"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="relative aspect-[1240/500] w-full" aria-hidden="true">
          {TILES.map(([x, y, w, h]) => (
            <span
              key={`${x}-${y}`}
              className="absolute rounded-[6%/4%] bg-bg-fill2 xl:rounded-xl"
              style={{
                left: pct(x, 1240),
                top: pct(y, 500),
                width: pct(w, 1240),
                height: pct(h, 500),
              }}
            />
          ))}
          {AVATARS.map(([x, y, name]) => (
            <img
              key={name}
              src={`/images/site/${name}.webp`}
              alt=""
              width={60}
              height={60}
              className="absolute aspect-square rounded-full"
              style={{ left: pct(x, 1240), top: pct(y, 500), width: pct(60, 1240) }}
            />
          ))}
        </div>
        <div className="mx-auto mt-6 flex max-w-[660px] flex-col items-center gap-3.5 text-center xl:-mt-[108px] xl:mb-0">
          <h2
            id="community-heading"
            className="font-medium text-[28px] text-text leading-9 tracking-[-0.03em] xl:text-[32px] xl:leading-10"
          >
            Built for the design community
          </h2>
          <p className="text-[17px] text-text-secondary leading-7 tracking-[-0.01em] xl:text-[18px]">
            Join a network of UI/UX professionals, product designers, and visual artists committed
            to high-fidelity work.
          </p>
        </div>
        <ul className="mt-14 grid gap-10 md:grid-cols-3 md:gap-12 xl:mt-24">
          {TESTIMONIALS.map((t) => (
            <li key={t.name} className="flex flex-col gap-4">
              <p
                className="flex gap-0.5 text-[#ffd633]"
                role="img"
                aria-label="5 out of 5 stars"
              >
                {Array.from({ length: 5 }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative stars
                  <StarIcon key={i} />
                ))}
              </p>
              <blockquote className="flex-1 text-[17px] text-text leading-6 tracking-[-0.01em]">
                {t.quote}
              </blockquote>
              <div className="flex items-center gap-2.5">
                <img
                  src={`/images/site/${t.avatar}.webp`}
                  alt=""
                  width={36}
                  height={36}
                  className="size-9 rounded-full"
                />
                <div>
                  <p className="font-medium text-[15px] text-text leading-5">{t.name}</p>
                  <p className="text-[13px] text-text-secondary leading-4">{t.role}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
