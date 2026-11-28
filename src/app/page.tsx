import type { Metadata } from "next";
import { AiWorkflowSection } from "@/components/ai-workflow-section";
import { AskSection } from "@/components/ask-section";
import { CareerTimeline } from "@/components/career-timeline";
import { GlassLight } from "@/components/glass";
import { Sky } from "@/components/sky";
import { ActivityHeatmapSlot } from "@/components/slots";
import { ToolsSection } from "@/components/tools-section";
import { WorkDeck } from "@/components/work-deck";
import { profile } from "@/content/profile";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// The hero's two panes of glass. The lilac arrow is the action on the accent phrase.
const heroActions = [
  { href: "#work", label: "See the work", arrow: "text-lilac" },
  { href: "#contact", label: "Get in touch", arrow: "text-muted" },
] as const;

// Section order follows the content map in PRODUCT.md. Contact is the footer, on every page.
export default function HomePage() {
  const { currentJob } = profile;

  return (
    <>
      <Sky />

      <section aria-labelledby="intro" className="pt-16 pb-16 sm:pt-24">
        <div>
          <h1 id="intro" className="reveal text-display font-semibold tracking-[-0.03em] text-balance">
            {profile.headline.lead} <span className="text-lilac">{profile.headline.accent}</span>
          </h1>
          <p className="reveal mt-7 text-lg text-muted [--reveal-step:1]">
            <span className="font-medium text-ink">{profile.name}</span>. {profile.role} in {profile.location}.
          </p>
          <p className="reveal mt-3 flex items-start gap-3 text-lg text-muted [--reveal-step:2]">
            <span aria-hidden className="flex h-lh shrink-0 items-center">
              <span className="size-2 rounded-full bg-lilac" />
            </span>
            <span>
              Working on growth and integrations at {currentJob.company}
            </span>
          </p>
          <div className="mt-10 grid max-w-xl grid-cols-2 gap-3">
            {heroActions.map(({ href, label, arrow }) => (
              <a
                key={href}
                href={href}
                className="reveal group glass flex min-h-28 flex-col justify-between rounded-lg p-4 [--reveal-step:3] sm:min-h-36 sm:p-5"
              >
                <GlassLight />
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className={`size-5 self-end fill-none stroke-current stroke-2 transition-transform duration-300 ease-out [stroke-linecap:round] [stroke-linejoin:round] group-hover:translate-y-0.5 ${arrow}`}
                >
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
                <span className="text-lg font-medium sm:text-xl">{label}</span>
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
