import { Link } from "@tanstack/react-router";
import { CareerMosaic } from "./career-mosaic";

/** Career on the home page: the "Work" heading and a link to the CV, above the jobs as glass shards. */
export function CareerTimeline() {
  return (
    <section id="career" aria-labelledby="career-heading" className="scroll-mt-20 border-t border-line py-16 md:py-24">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="career-heading" className="text-claim font-semibold tracking-[-0.025em]">
          Work
        </h2>
        <Link to="/cv" className="glass glass-control shrink-0 rounded-md px-3.5 py-2 text-sm font-medium">
          Full CV
        </Link>
      </div>
      <CareerMosaic />
    </section>
  );
}
