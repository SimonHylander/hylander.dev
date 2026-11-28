import { tools, toolsMosaic } from "@/content/tools";
import { cut, type Mosaic } from "@/lib/mosaic";
import { centroid, round, type Point } from "@/lib/polygon";
import { GlassLight } from "./glass";

const cqw = (value: number) => `${+value.toFixed(2)}cqw`;
const points = (list: readonly Point[]) => list.map(([x, y]) => `${cqw(x)} ${cqw(y)}`);

const layouts = Object.entries<Mosaic>(toolsMosaic).map(([name, mosaic]) => ({
  /** Custom properties of the mosaic at this width, which `.mosaic` in globals.css reads. */
  frame: { [`--${name}-ratio`]: `100 / ${mosaic.height}`, [`--${name}-radius`]: cqw(mosaic.radius) },
  /** The same for each shard, in display order. */
  shards: cut(mosaic).map(({ box, corners }) => ({
    [`--${name}-box`]: [box.y, 100 - box.x - box.width, mosaic.height - box.y - box.height, box.x].map(cqw).join(" "),
    [`--${name}-cut`]: `polygon(${points(round(corners, mosaic.radius)).join(", ")})`,
    [`--${name}-outline`]: corners
      .map(([x, y]) => `${+(x / box.width).toFixed(4)} ${+(y / box.height).toFixed(4)}`)
      .join(" "),
    [`--${name}-at`]: points([centroid(corners)]).join(),
  })),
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
