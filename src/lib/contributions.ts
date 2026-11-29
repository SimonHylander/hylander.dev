import "@tanstack/react-start/server-only";
import { getCache } from "@vercel/functions";
import { z } from "zod";

/**
 * Each GitHub request gives up after this long. Next rendered / at build time; here the first request
 * after a deploy renders it, so a slow GitHub must not hold that visitor for the 30 second function limit.
 */
const githubTimeout = 5000;

const day = z.object({
  date: z.iso.date(),
  count: z.number().int().nonnegative(),
  /** GitHub's own 0 to 4 bucket for the day. */
  level: z.literal([0, 1, 2, 3, 4]),
});

/** Days from 1 January up to today, oldest first. Both sources normalize to this. */
const calendarSchema = z.array(day).min(1).max(366);

export type ContributionDay = z.infer<typeof day>;

export type ContributionCalendar = { year: number; days: ContributionDay[] };

/** GraphQL names the buckets. The index is the level. */
const graphqlLevels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"] as const;

const graphqlResponse = z.object({
  data: z.object({
    user: z.object({
      contributionsCollection: z.object({
        contributionCalendar: z.object({
          weeks: z.array(
            z.object({
              contributionDays: z.array(
                z.object({
                  date: z.iso.date(),
                  contributionCount: z.number(),
                  contributionLevel: z.enum(graphqlLevels),
                }),
              ),
            }),
          ),
        }),
      }),
    }),
  }),
});

const query = `query ($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

/** The GraphQL API. Needs a token with no scopes. */
async function fromGraphql(login: string, year: number, token: string) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` } }),
    signal: AbortSignal.timeout(githubTimeout),
  });
  if (!response.ok) throw new Error(`GraphQL responded ${response.status}`);
  const { weeks } = graphqlResponse.parse(await response.json()).data.user.contributionsCollection.contributionCalendar;
  return weeks.flatMap(({ contributionDays }) =>
    contributionDays.map(({ date, contributionCount, contributionLevel }) => ({
      date,
      count: contributionCount,
      level: graphqlLevels.indexOf(contributionLevel),
    })),
  );
}

/**
 * The public calendar fragment that github.com renders on profiles. Each day is a
 * `<td class="ContributionCalendar-day" data-date data-level id>`, and its count sits in a
 * `<tool-tip for="{id}">` as "N contributions on …" or "No contributions on …".
 */
async function fromHtml(login: string, year: number) {
  const response = await fetch(`https://github.com/users/${login}/contributions?from=${year}-01-01&to=${year}-12-31`, {
    signal: AbortSignal.timeout(githubTimeout),
  });
  if (!response.ok) throw new Error(`Calendar page responded ${response.status}`);
  const html = await response.text();

  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const count = text?.match(/^([\d,]+) contributions? on/)?.[1];
    if (id) counts.set(id, count ? Number(count.replaceAll(",", "")) : 0);
  }

  const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
  return [...html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)]
    .map(([tag]) => ({
      date: attribute(tag, "data-date"),
      count: counts.get(attribute(tag, "id") ?? ""),
      level: Number(attribute(tag, "data-level")),
    }))
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

/** A day, in milliseconds. The calendar refreshes at most this often, like Next's `revalidate: 86400` fetch. */
const refreshAfter = 24 * 60 * 60 * 1000;

/**
 * Vercel's Runtime Cache, which stands in for Next's fetch cache: the page render and client navigations
 * read the same copy, and a failed refresh keeps the last good calendar. Locally it is an in-memory cache.
 */
const cache = getCache({ namespace: "github-contributions" });
const cachedCalendar = z.object({ fetchedAt: z.number(), days: calendarSchema });

/**
 * Simon's public GitHub contributions for this calendar year, from 1 January up to today, refreshed at
 * most daily. Uses the GraphQL API when `GITHUB_TOKEN` is set, the public calendar page otherwise. When
 * both fail, returns the last good calendar for the year, or null with a warning when there is none.
 */
export async function getContributions(login: string) {
  const today = new Date().toISOString().slice(0, 10);
  const year = Number(today.slice(0, 4));
  const key = `${login}:${year}`;
  const cached = cachedCalendar.safeParse(await cache.get(key).catch(() => null));
  if (cached.success && Date.now() - cached.data.fetchedAt < refreshAfter) return { year, days: cached.data.days };

  const token = process.env.GITHUB_TOKEN;
  const sources = [
    ...(token ? [{ name: "GraphQL API", load: () => fromGraphql(login, year, token) }] : []),
    { name: "calendar page", load: () => fromHtml(login, year) },
  ];

  for (const { name, load } of sources) {
    try {
      const days = calendarSchema.parse((await load()).filter(({ date }) => date !== undefined && date <= today));
      // One line per GitHub fetch, so the function logs show whether the Runtime Cache answered.
      console.info(`[heatmap] Fetched the calendar from the ${name}.`);
      // Kept for 30 days, so an outage falls back to the last good calendar instead of hiding the section.
      await cache.set(key, { fetchedAt: Date.now(), days }, { ttl: 30 * 24 * 60 * 60 }).catch(() => undefined);
      return { year, days };
    } catch (error) {
      console.warn(`[heatmap] The ${name} failed:`, error);
    }
  }
  if (cached.success) {
    console.warn("[heatmap] Using the last good calendar.");
    return { year, days: cached.data.days };
  }
  console.warn("[heatmap] No contribution data; the Shipping section is hidden.");
  return null;
}
