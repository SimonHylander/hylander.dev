import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { AiWorkflowSection } from "@/components/ai-workflow-section";
import { AskSection } from "@/components/ask-section";
import { CareerTimeline } from "@/components/career-timeline";
import { GlassLight } from "@/components/glass";
import { Sky } from "@/components/sky";
import { ActivityHeatmapSlot } from "@/components/slots";
import { ToolsSection } from "@/components/tools-section";
import { WorkDeck } from "@/components/work-deck";
import { profile } from "@/content/profile";
import { cut, type Mosaic } from "@/lib/mosaic";
import { round } from "@/lib/polygon";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// The hero's actions: one rectangle of glass cut on a slant from near its top left corner to near its
// bottom right corner. Each label sits in the wide end of its shard. The lilac arrow is the action
// on the accent phrase.
const heroSplit = {
  height: 32,
  gap: 1.6,
  radius: 2,
  bend: 0,
  rows: [[[10, 90]]],
} as const satisfies Mosaic;

const heroActions = [
  {
    href: "#work",
    label: "See the work",
    arrow: "text-lilac",
    corner: "bottom-0 left-0",
  },
  {
    href: "#contact",
    label: "Get in touch",
    arrow: "text-muted",
    corner: "top-0 right-0",
  },
] as const;

const cqw = (value: number) => `${+value.toFixed(2)}cqw`;

// On load the two shards slide in from opposite ends of the seam and meet: this is the seam's
// direction as a unit vector, in cqw.
const [[[seamTop, seamBottom]]] = heroSplit.rows;
const seamLength = Math.hypot(seamBottom - seamTop, heroSplit.height);
const seam = [
  (seamBottom - seamTop) / seamLength,
  heroSplit.height / seamLength,
] as const;

const heroShards = cut(heroSplit).flatMap(({ box, corners }, index) => {
  const action = heroActions[index];
  if (!action) return [];
  const { height, radius } = heroSplit;
  const side = index === 0 ? -1 : 1;
  const style: CSSProperties & { "--glass-outline": string } = {
    "--seam-x": cqw(side * seam[0] * 12),
    "--seam-y": cqw(side * seam[1] * 12),
    inset: [box.y, 100 - box.x - box.width, height - box.y - box.height, box.x]
      .map(cqw)
      .join(" "),
    borderRadius: cqw(radius),
    clipPath: `polygon(${round(corners, radius)
      .map(([x, y]) => `${cqw(x)} ${cqw(y)}`)
      .join(", ")})`,
    "--glass-outline": corners
      .map(
        ([x, y]) =>
          `${+(x / box.width).toFixed(4)} ${+(y / box.height).toFixed(4)}`,
      )
      .join(" "),
  };
  return [{ ...action, style }];
});

// Section order follows the content map in PRODUCT.md. Contact is the footer, on every page.
export default function HomePage() {
  const { currentJob } = profile;

  return (
    <>
      <Sky />

      <section aria-labelledby="intro" className="pt-16 pb-16 sm:pt-24">
        <div>
          <h1
            id="intro"
            className="text-display font-semibold tracking-[-0.03em] text-balance"
          >
            <span className="word-mask">
              <span className="word">{profile.headline.lead}</span>
            </span>{" "}
            <span className="word-mask">
              <span className="word warm text-lilac [--reveal-step:1]">
                {profile.headline.accent}
              </span>
            </span>
          </h1>
          <p className="reveal mt-7 text-lg text-muted [--reveal-step:2]">
            <span className="font-medium text-ink">{profile.name}</span>.{" "}
            {profile.role} in {profile.location}.
          </p>
          <p className="reveal mt-3 flex items-start gap-3 text-lg text-muted [--reveal-step:3]">
            <span aria-hidden className="flex h-lh shrink-0 items-center">
              <span className="ping relative size-2 rounded-full bg-lilac" />
            </span>
            <span>
              Working on growth and integrations at {currentJob.company}
            </span>
          </p>
          <div
            className="@container relative mt-10 max-w-xl"
            style={{ aspectRatio: `100 / ${heroSplit.height}` }}
          >
            {heroShards.map(({ href, label, arrow, corner, style }) => (
              <a
                key={href}
                href={href}
                style={style}
                className="seam-in group glass glass-shard absolute transition-colors duration-500 ease-out hover:[--glass-fill:color-mix(in_oklch,var(--plum-3)_78%,transparent)] focus-visible:outline-offset-[-4px] focus-visible:[--glass-fill:color-mix(in_oklch,var(--plum-3)_78%,transparent)]"
              >
                <GlassLight />
                <span
                  className={`absolute flex items-center gap-2 p-4 font-medium sm:p-6 sm:text-xl ${corner}`}
                >
                  {label}
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className={`arrow-drop size-5 fill-none stroke-current stroke-2 transition-transform duration-300 ease-out [stroke-linecap:round] [stroke-linejoin:round] group-hover:translate-y-0.5 ${arrow}`}
                  >
                    <path d="M12 5v14M6 13l6 6 6-6" />
                  </svg>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <ActivityHeatmapSlot />

      <div id="work" className="scroll-mt-16">
        <WorkDeck />
      </div>

      <AiWorkflowSection />

      <ToolsSection />

      <AskSection />

      <CareerTimeline />
    </>
  );
}
