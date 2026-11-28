import { inset, type Point } from "./polygon.ts";

/** A mosaic is 100 units wide, so one unit is 1cqw of its container. */
const WIDTH = 100;

/**
 * A rectangle cut into rows of shards. Lengths are in units of 1% of the width.
 *
 * Each row is cut from its top seam to its bottom seam. A seam between two rows steps up by `bend`
 * where a cut from the row above ends and down by `bend` where a cut of the row below starts. Along
 * a seam the two kinds of cut must alternate, which keeps every shard convex.
 */
export type Mosaic = {
  height: number;
  /** Space between two shards. */
  gap: number;
  /** Corner radius of a shard. */
  radius: number;
  bend: number;
  /** For each row, where each cut meets the top seam and the bottom seam, from the left. */
  rows: readonly (readonly (readonly [top: number, bottom: number])[])[];
};

/**
 * Cuts `mosaic` into its shards, in reading order. A shard has the box it fills in the mosaic and
 * its corners inside that box, clockwise, before rounding.
 */
export function cut({ height, gap, bend, rows }: Mosaic) {
  const rowHeight = height / rows.length;
  // The points on the line above each row, and on the bottom edge, from the left.
  const seams = Array.from({ length: rows.length + 1 }, (_, index) => {
    const y = index * rowHeight;
    const step = index > 0 && index < rows.length ? bend : 0;
    const ends = (rows[index - 1] ?? []).map(([, bottom]): Point => [bottom, y - step]);
    const starts = (rows[index] ?? []).map(([top]): Point => [top, y + step]);
    return [[0, y] as const, ...ends, ...starts, [WIDTH, y] as const].sort((a, b) => a[0] - b[0]);
  });
  const between = (seam: readonly Point[] = [], from = 0, to = WIDTH) =>
    seam.filter(([x]) => x >= from && x <= to);
  const onBorder = (from: Point, to: Point) =>
    (from[0] === to[0] && (from[0] === 0 || from[0] === WIDTH)) ||
    (from[1] === to[1] && (from[1] === 0 || from[1] === height));

  return rows.flatMap((cuts, row) =>
    Array.from({ length: cuts.length + 1 }, (_, index) => {
      const [left, right] = [cuts[index - 1], cuts[index]];
      const whole = [
        ...between(seams[row], left?.[0], right?.[0]),
        ...between(seams[row + 1], left?.[1], right?.[1]).reverse(),
      ];
      // Half the gap comes off each side of a cut. The border of the mosaic stays where it is.
      const corners = inset(whole, (from, to) => (onBorder(from, to) ? 0 : gap / 2));
      const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
      const [x, y] = [Math.min(...xs), Math.min(...ys)];
      return {
        box: { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y },
        corners: corners.map((corner): Point => [corner[0] - x, corner[1] - y]),
      };
    }),
  );
}

export type Shard = ReturnType<typeof cut>[number];
