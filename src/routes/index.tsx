import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { AiWorkflowSection } from "@/components/ai-workflow-section";
import { AskSection } from "@/components/ask-section";
import { CareerTimeline } from "@/components/career-timeline";
import { Sky } from "@/components/sky";
import { ActivityHeatmapSlot } from "@/components/slots";
import { ToolsSection } from "@/components/tools-section";
import { WorkDeck } from "@/components/work-deck";
import { profile, SHOW_HEATMAP } from "@/content/profile";
import { getContributions } from "@/lib/contributions";
import { pageHead, siteImage } from "@/lib/metadata";

const github = profile.socials.find(({ label }) => label === "GitHub");

/**
 * The heatmap's days, or null when it is off or GitHub returned nothing usable. The ISR rule caches
 * the server render of /. A client navigation to / calls this function directly, so the CDN caches
 * its response for a day too.
 */
const getHeatmap = createServerFn().handler(async () => {
  const days = SHOW_HEATMAP && github ? await getContributions(new URL(github.href).pathname.slice(1)) : null;
  // Only the direct call from a client navigation gets this header. The server render of / is cached by
  // its ISR rule, and a failed GitHub fetch is not cached for a day.
  if (days && getRequestUrl().pathname.startsWith("/_serverFn/")) {
    setResponseHeader("Cache-Control", "public, max-age=0, s-maxage=86400, stale-while-revalidate=86400");
  }
  return days;
});

export const Route = createFileRoute("/")({
  loader: () => getHeatmap(),
  head: () => pageHead({ description: profile.positioning, path: "/", image: siteImage }),
  component: HomePage,
});

// Section order follows the content map in PRODUCT.md. Contact is the footer, on every page.
function HomePage() {
  const days = Route.useLoaderData();
  const askSources = useLoaderData({ from: "__root__" });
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
          <p className="reveal mt-9 flex flex-wrap gap-3 [--reveal-step:3]">
            <a
              href="#work"
              className="rounded-md bg-lilac px-4 py-2.5 font-medium text-plum transition-[filter] duration-200 ease-out hover:brightness-110"
            >
              See the work
            </a>
            <a href="#contact" className="glass glass-control rounded-md px-4 py-2.5 font-medium">
              Get in touch
            </a>
          </p>
        </div>
      </section>

      <ActivityHeatmapSlot days={days} />

      <div id="work" className="scroll-mt-16">
        <WorkDeck />
      </div>

      <AiWorkflowSection />

      <ToolsSection />

      <AskSection sources={askSources} />

      <CareerTimeline />
    </>
  );
}
