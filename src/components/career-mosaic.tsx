"use client";

import { useEffect, useRef } from "react";
import { career, careerMosaic } from "@/content/career";
import { formatYears } from "@/lib/format";
import { cellStyle, growMosaic } from "@/lib/grow-mosaic";
import { cqw, grow } from "@/lib/mosaic";
import { GlassLight } from "./glass";

const jobs = career.toReversed();

/**
 * CSS px per unit at the narrowest width each layout shows at, so the server places the text where
 * it fits at every width. `growMosaic` replaces these layouts with ones for the real width.
 */
const narrowest = { narrow: 3.35, medium: 5.76, wide: 10.64 } satisfies Record<keyof typeof careerMosaic, number>;

const layouts = (["narrow", "medium", "wide"] as const).map((name) => {
  const mosaic = careerMosaic[name];
  return {
    /** Custom properties of the mosaic at this width, which `.mosaic` in globals.css reads. */
    frame: { [`--${name}-ratio`]: `100 / ${mosaic.height}`, [`--${name}-radius`]: cqw(mosaic.radius) },
    /** The same for each shard, which `.career-cell` reads. */
    cells: grow(mosaic).map((shard) =>
      Object.fromEntries(
        Object.entries(cellStyle(shard, mosaic, narrowest[name], 0)).map(([property, value]) => [
          `--${name}-${property}`,
          value,
        ]),
      ),
    ),
  };
});

/** The jobs as a mosaic of glass shards, oldest first. A click opens a shard to show its first highlight. */
export function CareerMosaic() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (list.current) return growMosaic(list.current, careerMosaic);
  }, []);

  return (
    <ol ref={list} className="mosaic mt-10" style={Object.assign({}, ...layouts.map(({ frame }) => frame))}>
      {jobs.map((job, index) => {
        const note = job.highlights[0] ?? job.summary;
        return (
          <li
            key={`${job.company}-${job.start}`}
            className="career-cell"
            style={Object.assign({ "--n": index / (jobs.length - 1) }, ...layouts.map(({ cells }) => cells[index]))}
          >
            <button type="button" aria-expanded="false" className="glass glass-shard career-shard">
              <GlassLight />
              <span className="career-label">
                <span className="flex items-center gap-2 font-mono text-meta text-muted tabular-nums">
                  {!job.end && <span aria-hidden className="now-dot size-1.5 rounded-full bg-lilac" />}
                  {formatYears(job)}
                </span>
                <span className="mt-2 block font-medium">{job.company}</span>
                <span className="block text-sm text-muted">{job.role}</span>
                {note && <span className="career-note mt-3 block text-sm/relaxed text-muted">{note}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
