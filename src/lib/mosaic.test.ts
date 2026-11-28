import assert from "node:assert/strict";
import { test } from "node:test";
import { career, careerMosaic } from "../content/career.ts";
import { tools, toolsMosaic } from "../content/tools.ts";
import { cut, grow } from "./mosaic.ts";
import { isConvex, roundable } from "./polygon.ts";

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
