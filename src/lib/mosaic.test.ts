import assert from "node:assert/strict";
import { test } from "node:test";
import { career, careerMosaic } from "../content/career.ts";
import { tools, toolsMosaic } from "../content/tools.ts";
import { fracturePolygon, polygonArea } from "./glass-fracture.ts";
import { cutHeroSplit, heroShardScreenGeometry, heroSplit, type SplitCut } from "./hero-split.ts";
import { cut, grow } from "./mosaic.ts";
import { isConvex, round, roundable } from "./polygon.ts";

// The cut, the rounding and the light all assume convex shards whose edges are long enough to round
// both corners, and the section pairs shards with items by index.
for (const [name, mosaic] of Object.entries(toolsMosaic)) {
  test(`the ${name} tools mosaic cuts one convex shard per tool`, () => {
    const shards = cut(mosaic);
    assert.equal(shards.length, tools.length);
    for (const shard of shards) {
      assert.ok(isConvex(shard.corners), JSON.stringify(shard.corners));
      assert.deepEqual(roundable(shard.corners, mosaic.radius), shard.corners, "an edge is too short to round");
    }
  });
}

// An open shard pushes its neighbours back. It must not squeeze one out or give one more corners
// than the light can draw.
for (const [name, mosaic] of Object.entries(careerMosaic)) {
  test(`the ${name} career mosaic keeps one convex shard per job while any shard is open`, () => {
    for (const open of [-1, ...career.keys()]) {
      const shards = grow(mosaic, career.map((_, index) => (index === open ? mosaic.open : 0)));
      assert.equal(shards.length, career.length);
      for (const shard of shards) {
        assert.ok(isConvex(shard.corners) && shard.corners.length >= 3 && shard.corners.length <= 8, `${open}: ${JSON.stringify(shard.corners)}`);
        assert.deepEqual(roundable(shard.corners, mosaic.radius), shard.corners, `${open}: an edge is too short to round`);
      }
    }
  });
}

// The hero seam swings between its rest cut and either open cut, including direct sweeps between
// both open states. Every intermediate cut must stay convex and roundable for the glass shader.
test("the hero split keeps two convex, roundable shards across every spring state", () => {
  const lerp = (a: SplitCut, b: SplitCut, t: number): SplitCut => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const paths: readonly (readonly [SplitCut, SplitCut])[] = [
    [heroSplit.rest, heroSplit.open[0]],
    [heroSplit.rest, heroSplit.open[1]],
    [heroSplit.open[0], heroSplit.open[1]],
  ];
  for (const [from, to] of paths) {
    for (const step of [0, 0.25, 0.5, 0.75, 1]) {
      const split = lerp(from, to, step);
      const shards = cutHeroSplit(split);
      assert.equal(shards.length, 2);
      for (const shard of shards) {
        assert.ok(isConvex(shard.corners) && shard.corners.length >= 3 && shard.corners.length <= 8, `${split}: ${JSON.stringify(shard.corners)}`);
        assert.deepEqual(roundable(shard.corners, heroSplit.radius), shard.corners, `${split}: an edge is too short to round`);
      }
    }
  }
});

// Fracturing either hero shard or the heatmap rectangle must partition its full rounded area with
// no gaps or overlap and split into opposing halves along a jagged primary diagonal crack.
test("fracturePolygon tiles both hero shards and the heatmap pane across the diagonal crack", () => {
  const rect = { left: 100, top: 200, width: 576 };
  const cases = [
    {
      label: "work rest",
      ...heroShardScreenGeometry(rect, heroSplit.rest, 0),
      impact: [rect.left + 180, rect.top + 110] as const,
      shape: "wedge" as const,
      minPieces: 10,
    },
    {
      label: "work open",
      ...heroShardScreenGeometry(rect, heroSplit.open[0], 0),
      impact: [rect.left + 180, rect.top + 110] as const,
      shape: "wedge" as const,
      minPieces: 10,
    },
    {
      label: "contact rest",
      ...heroShardScreenGeometry(rect, heroSplit.rest, 1),
      impact: [rect.left + 400, rect.top + 70] as const,
      shape: "wedge-mirror" as const,
      minPieces: 10,
    },
    {
      label: "contact open",
      ...heroShardScreenGeometry(rect, heroSplit.open[1], 1),
      impact: [rect.left + 400, rect.top + 70] as const,
      shape: "wedge-mirror" as const,
      minPieces: 10,
    },
    {
      label: "heatmap rect",
      corners: [
        [100, 420],
        [676, 420],
        [676, 610],
        [100, 610],
      ] as const,
      radiusPx: 12,
      impact: [380, 515] as const,
      shape: "rect" as const,
      minPieces: 18,
    },
  ];
  for (const { label, corners, radiusPx, impact, shape, minPieces } of cases) {
    const { pieces, cracks } = fracturePolygon(corners, radiusPx, impact, 777, shape);

    assert.ok(pieces.length >= minPieces, `${label}: expected at least ${minPieces} shards, got ${pieces.length}`);
    assert.ok(pieces.some((p) => p.side === 1), `${label}: missing upper-right shards`);
    assert.ok(pieces.some((p) => p.side === -1), `${label}: missing lower-left shards`);
    assert.ok(cracks.some((c) => c.primary), `${label}: missing primary diagonal fracture segments`);

    const wholeArea = polygonArea(round(corners, radiusPx));
    const sumArea = pieces.reduce((acc, p) => acc + p.area, 0);
    assert.ok(Math.abs(sumArea - wholeArea) / wholeArea < 0.005, `${label}: area drift ${sumArea} vs ${wholeArea}`);
  }
});
