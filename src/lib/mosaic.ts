import { inset, round, roundable, type Point } from "./polygon.ts";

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
 * A rectangle cut around seeds, in the same units as `Mosaic`. Each shard holds the points closer
 * to its seed than to any other, where a seed's weight pushes its seams away from it. Weights are
 * in square units: a weight of w moves a seam about w / (2 × the distance between the two seeds).
 */
export type SeededMosaic = {
  height: number;
  gap: number;
  radius: number;
  /** Where each shard grows from, and how far it pushes its seams out. */
  seeds: readonly (readonly [x: number, y: number, weight: number])[];
};

/**
 * Takes half the gap off each side of `whole` that is a cut, and keeps the sides on the border of
 * the mosaic where they are. Drops corners whose edges are too short to round to `radius`. Returns
 * the box the shard fills in the mosaic, and its corners inside that box, clockwise, before rounding.
 */
function shard(whole: readonly Point[], { height, gap, radius }: { height: number; gap: number; radius: number }) {
  const onBorder = (from: Point, to: Point) =>
    (from[0] === to[0] && (from[0] === 0 || from[0] === WIDTH)) ||
    (from[1] === to[1] && (from[1] === 0 || from[1] === height));
  const corners = roundable(
    inset(whole, (from, to) => (onBorder(from, to) ? 0 : gap / 2)),
    radius,
  );
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return {
    box: { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y },
    corners: corners.map((corner): Point => [corner[0] - x, corner[1] - y]),
  };
}

export type Shard = ReturnType<typeof shard>;

/** Cuts `mosaic` into its shards, in reading order. */
export function cut(mosaic: Mosaic) {
  const { height, bend, rows } = mosaic;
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

  return rows.flatMap((cuts, row) =>
    Array.from({ length: cuts.length + 1 }, (_, index) => {
      const [left, right] = [cuts[index - 1], cuts[index]];
      const whole = [
        ...between(seams[row], left?.[0], right?.[0]),
        ...between(seams[row + 1], left?.[1], right?.[1]).reverse(),
      ];
      return shard(whole, mosaic);
    }),
  );
}

/** The part of `polygon` where `x · normal <= limit`, without repeated corners. */
function keep(polygon: readonly Point[], normal: Point, limit: number) {
  const side = ([x, y]: Point) => x * normal[0] + y * normal[1] - limit;
  const kept = polygon.flatMap((from, index): Point[] => {
    const to = polygon[(index + 1) % polygon.length] ?? from;
    const [a, b] = [side(from), side(to)];
    const crossing: Point[] =
      a < 0 !== b < 0 && a !== b ? [[from[0] + ((to[0] - from[0]) * a) / (a - b), from[1] + ((to[1] - from[1]) * a) / (a - b)]] : [];
    return a <= 0 ? [from, ...crossing] : crossing;
  });
  return kept.filter((corner, index) => {
    const next = kept[(index + 1) % kept.length] ?? corner;
    return kept.length < 2 || Math.hypot(next[0] - corner[0], next[1] - corner[1]) > 1e-6;
  });
}

/**
 * Cuts `mosaic` into one shard per seed, in seed order. `extra` adds weight to the seeds by index,
 * so a shard can grow and push its neighbours back.
 */
export function grow(mosaic: SeededMosaic, extra: readonly number[] = []) {
  const { height, seeds } = mosaic;
  const weight = seeds.map(([, , base], index) => base + (extra[index] ?? 0));
  return seeds.map(([x, y], index) => {
    const own = weight[index] ?? 0;
    const whole = seeds.reduce<Point[]>(
      (cell, [otherX, otherY], other) =>
        other === index
          ? cell
          : keep(
              cell,
              [2 * (otherX - x), 2 * (otherY - y)],
              otherX ** 2 + otherY ** 2 - x ** 2 - y ** 2 - (weight[other] ?? 0) + own,
            ),
      [
        [0, 0],
        [WIDTH, 0],
        [WIDTH, height],
        [0, height],
      ],
    );
    return shard(whole, mosaic);
  });
}

export const cqw = (value: number) => `${+value.toFixed(2)}cqw`;
const clipCqw = (value: number) => `${+value.toFixed(1)}cqw`;

/**
 * `points` as a CSS `polygon()`, in cqw. With more than one outline, each closes on its own first
 * point and the even-odd rule cuts the later ones out as holes.
 */
export const clipPath = (...outlines: (readonly Point[])[]) => {
  const loops = outlines.map((points) => (outlines.length > 1 ? [...points, ...points.slice(0, 1)] : points));
  const rule = outlines.length > 1 ? "evenodd, " : "";
  return `polygon(${rule}${loops.flat().map(([x, y]) => `${clipCqw(x)} ${clipCqw(y)}`).join(", ")})`;
};

/**
 * The CSS for one shard of a mosaic `height` units tall: the insets of its box, its cut with
 * corners rounded to `radius`, and its corners as shares of the box for `--glass-outline`.
 */
export function shardStyle({ box, corners }: Shard, height: number, radius: number) {
  return {
    box: [box.y, WIDTH - box.x - box.width, height - box.y - box.height, box.x].map(cqw).join(" "),
    cut: clipPath(round(corners, radius)),
    outline: corners.map(([x, y]) => `${+(x / box.width).toFixed(3)} ${+(y / box.height).toFixed(3)}`).join(" "),
  };
}
