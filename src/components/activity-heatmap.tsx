import { HeatmapGrid } from "@/components/heatmap-grid";
import { HeatmapPane } from "@/components/heatmap-pane";
import { profile } from "@/content/profile";
import type { ContributionCalendar } from "@/lib/contributions";

const github = profile.socials.find(({ label }) => label === "GitHub");

/**
 * "Shipping": Simon's public GitHub contributions this calendar year. Renders nothing when
 * `SHOW_HEATMAP` is off or the calendar could not be fetched, which the home loader reports as null.
 */
export function ActivityHeatmap({ calendar }: { calendar: ContributionCalendar | null }) {
  if (!calendar || !github) return null;
  const { year, days } = calendar;
  const total = days.reduce((sum, { count }) => sum + count, 0);

  return (
    <section aria-labelledby="shipping-heading" className="pb-16 md:pb-24">
      <HeatmapPane href={github.href} year={year} total={total}>
        <HeatmapGrid year={year} days={days} defaultNote="Most of my code is in private repositories. The projects below describe it." />
      </HeatmapPane>
    </section>
  );
}
