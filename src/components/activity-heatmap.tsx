import { GlassLight } from "@/components/glass";
import { HeatmapGrid } from "@/components/heatmap-grid";
import { profile, SHOW_HEATMAP } from "@/content/profile";
import { getContributions } from "@/lib/contributions";

const github = profile.socials.find(({ label }) => label === "GitHub");

/**
 * "Shipping": Simon's public GitHub contributions this calendar year. Renders nothing when
 * `SHOW_HEATMAP` is off or the calendar could not be fetched.
 */
export async function ActivityHeatmap() {
  if (!SHOW_HEATMAP || !github) return null;
  const calendar = await getContributions(new URL(github.href).pathname.slice(1));
  if (!calendar) return null;
  const { year, days } = calendar;
  const total = days.reduce((sum, { count }) => sum + count, 0);

  return (
    <section aria-labelledby="shipping-heading" className="pb-16 md:pb-24">
      <div className="reveal glass max-w-xl rounded-lg p-5 [--reveal-step:6]">
        <GlassLight />
        <div className="mx-auto w-max max-w-full">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-3">
            <h2 id="shipping-heading" className="section-heading">
              Shipping
            </h2>
            <p className="font-mono text-meta text-muted tabular-nums">
              {total.toLocaleString("en")} contributions in {year}
            </p>
          </div>
          <HeatmapGrid year={year} days={days} defaultNote="Most of my code is in private repositories. The projects below describe it." />
        </div>
      </div>
    </section>
  );
}
