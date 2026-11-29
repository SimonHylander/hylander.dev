"use client";

import { tools, toolsMosaic } from "@/content/tools";
import { cqw, cut, shardStyle, type Mosaic } from "@/lib/mosaic";
import { centroid } from "@/lib/polygon";
import { GlassLight } from "./glass";

/** How far a shard starts from its place as the mosaic scrolls in, as a share of its distance from the middle. */
const spread = 0.28;

const layouts = Object.entries<Mosaic>(toolsMosaic).map(([name, mosaic]) => ({
  /** Custom properties of the mosaic at this width, which `.mosaic` in globals.css reads. */
  frame: { [`--${name}-ratio`]: `100 / ${mosaic.height}`, [`--${name}-radius`]: cqw(mosaic.radius) },
  /** The same for each shard, in display order. */
  shards: cut(mosaic).map((shard) => {
    const { box, cut, outline } = shardStyle(shard, mosaic.height, mosaic.radius);
    const [x, y] = centroid(shard.corners);
    // Where the shard starts as the mosaic scrolls in: pushed out from the middle and turned away
    // from it. It starts moving once the mosaic has entered as far as the shard's middle sits.
    const [midX, midY] = [shard.box.x + x, shard.box.y + y];
    const [dx, dy] = [(midX - 50) * spread, (midY - mosaic.height / 2) * spread];
    return {
      [`--${name}-from`]: `${cqw(dx)} ${cqw(dy)}`,
      [`--${name}-turn`]: `${+(((midX - 50) / 50) * 6).toFixed(2)}deg`,
      [`--${name}-lag`]: `${+((midY / mosaic.height) * 100).toFixed(1)}%`,
      [`--${name}-box`]: box,
      [`--${name}-cut`]: cut,
      [`--${name}-outline`]: outline,
      [`--${name}-at`]: `${cqw(x)} ${cqw(y)}`,
    };
  }),
}));

/** "Tools I build with": the heading above a mosaic of glass shards, one shard per tool. */
export function ToolsSection() {
  return (
    <section id="tools" aria-labelledby="tools-heading" className="scroll-mt-16 border-t border-line py-16 md:py-24">
      <h2 id="tools-heading" className="text-claim font-semibold tracking-[-0.025em] text-balance">
        Tools I build with
      </h2>
      <ul className="mosaic mt-10" style={Object.assign({}, ...layouts.map(({ frame }) => frame))}>
        {tools.map((tool, index) => (
          <li
            key={tool.name}
            className="glass glass-shard mosaic-shard group"
            style={Object.assign({}, ...layouts.map(({ shards }) => shards[index]))}
          >
            <GlassLight />
            <span className="mosaic-label">
              <span className="flex w-max -translate-1/2 flex-col items-center gap-3 font-medium lg:text-title">
                <svg
                  aria-hidden
                  viewBox={tool.viewBox}
                  className="size-8 fill-current text-muted transition-colors duration-500 ease-out group-hover:text-ink lg:size-10"
                >
                  <path d={tool.path} fillRule={"evenOdd" in tool ? "evenodd" : undefined} />
                </svg>
                {tool.name}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
