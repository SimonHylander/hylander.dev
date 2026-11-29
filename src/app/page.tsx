import type { Metadata } from "next";
import { AiWorkflowSection } from "@/components/ai-workflow-section";
import { AskSection } from "@/components/ask-section";
import { CareerTimeline } from "@/components/career-timeline";
import { HeroActions } from "@/components/hero-actions";
import { Sky } from "@/components/sky";
import { ActivityHeatmapSlot } from "@/components/slots";
import { ToolsSection } from "@/components/tools-section";
import { WorkDeck } from "@/components/work-deck";
import { profile } from "@/content/profile";
import { work } from "@/content/work";

export const metadata: Metadata = { alternates: { canonical: "/" } };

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
            <span className="word">{profile.headline.lead}</span>{" "}
            <span className="word warm text-lilac [--reveal-step:1]">
              {profile.headline.accent}
            </span>
          </h1>
          <p className="reveal mt-7 text-lg text-muted [--reveal-step:2]">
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
          <HeroActions projectCount={work.entries.length} email={profile.email} />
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
