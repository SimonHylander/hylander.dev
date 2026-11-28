import assert from "node:assert/strict";
import { test } from "node:test";
import { tools, toolsMosaic } from "../content/tools.ts";
import { cut } from "./mosaic.ts";
import { isConvex } from "./polygon.ts";

// The cut, the rounding and the light all assume convex shards, and the section pairs them by index.
for (const [name, mosaic] of Object.entries(toolsMosaic)) {
  test(`the ${name} tools mosaic cuts one convex shard per tool`, () => {
    const shards = cut(mosaic);
    assert.equal(shards.length, tools.length);
    for (const shard of shards) assert.ok(isConvex(shard.corners), JSON.stringify(shard.corners));
  });
}
