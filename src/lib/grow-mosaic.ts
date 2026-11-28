import { clipPath, cqw, grow, shardStyle, type SeededMosaic, type Shard } from "./mosaic.ts";
import { inset, round, widest } from "./polygon.ts";

/** A seeded mosaic whose shard grows while the pointer or focus is on it. */
export type GrowingMosaic = SeededMosaic & {
  /** Weight a shard gains while it is open. */
  open: number;
};

/** One layout for each width that `.mosaic` in globals.css knows. */
export type Layouts = Record<"narrow" | "medium" | "wide", GrowingMosaic>;

/**
 * Text sizes in CSS px. A shard fits its text into a box `closed` tall, or `open` tall with the
 * highlight, inset by `margin` and at most `widest` wide. It shows the highlight only when the open
 * box leaves at least `note` for the text.
 */
const TEXT = { closed: 96, open: 176, margin: 20, widest: 300, note: 200 };
/** Width of the focus ring round a focused shard, in CSS px. It shows in the gap. */
const RING = 3;
/** How far the ring layer reaches past the shard's box, in units. It must exceed the ring. */
const RING_REACH = 1;
/** Share of the remaining weight a shard gains or loses each frame. */
const FOLLOW = 0.16;

/**
 * The custom properties of one shard: its box, cut and outline, the focus ring cut, where its
 * text goes, and whether the highlight fits. `unit` is CSS px per unit, from the width of the mosaic. Names have no leading dashes.
 */
export function cellStyle(shard: Shard, { height, radius }: SeededMosaic, unit: number, open: boolean) {
  const { box, cut, outline } = shardStyle(shard, height, radius);
  const ring = RING / unit;
  const margin = TEXT.margin / unit;
  const fit = (height: number) => {
    const { top, left, right } = widest(shard.corners, height / unit, margin);
    return { top, left: left + margin, width: Math.min(right - left - 2 * margin, TEXT.widest / unit) };
  };
  const roomy = open ? fit(TEXT.open) : undefined;
  const note = roomy !== undefined && roomy.width * unit >= TEXT.note;
  const room = note ? roomy : fit(TEXT.closed);
  return {
    box,
    cut,
    outline,
    ring: clipPath(
      ...[round(inset(shard.corners, () => -ring), radius + ring), round(shard.corners, radius)].map((outline) =>
        outline.map(([x, y]) => [x + RING_REACH, y + RING_REACH] as const),
      ),
    ),
    at: `${cqw(room.left)} ${cqw(room.top)}`,
    room: cqw(room.width),
    note: note ? "1" : "0",
  };
}

const wide = "(width >= 64rem)";
const medium = "(width >= 40rem)";
const reducedMotion = "(prefers-reduced-motion: reduce)";

/**
 * Grows the shard under the pointer or with focus, and opens it: the shard's seeds gain weight,
 * so its seams slide out and its neighbours give way, and its item gets `data-open`. `list` is the
 * `.mosaic` element, with one item per seed, each holding a link. Writes the custom properties from
 * `cellStyle` on each item, which take over from the server's layouts. Returns a function that stops it.
 */
export function growMosaic(list: HTMLElement, layouts: Layouts) {
  const cells = [...list.children].filter((cell) => cell instanceof HTMLElement);
  const extra = cells.map(() => 0);
  const motion = matchMedia(reducedMotion);
  let [hovered, focused, frame] = [-1, -1, 0];

  const layout = () => layouts[matchMedia(wide).matches ? "wide" : matchMedia(medium).matches ? "medium" : "narrow"];
  const open = () => (hovered >= 0 ? hovered : focused);

  const paint = () => {
    const current = layout();
    const unit = list.clientWidth / 100;
    if (unit === 0) return;
    grow(current, extra).forEach((shard, index) => {
      const style = cellStyle(shard, current, unit, index === open());
      for (const [name, value] of Object.entries(style)) cells[index]?.style.setProperty(`--${name}`, value);
    });
  };

  const tick = () => {
    frame = 0;
    const follow = motion.matches ? 1 : FOLLOW;
    let moving = false;
    extra.forEach((weight, index) => {
      const target = index === open() ? layout().open : 0;
      const next = weight + (target - weight) * follow;
      extra[index] = Math.abs(target - next) < 0.05 ? target : next;
      moving ||= extra[index] !== target;
    });
    paint();
    if (moving) frame = requestAnimationFrame(tick);
  };

  const update = () => {
    cells.forEach((cell, index) => cell.toggleAttribute("data-open", index === open()));
    frame ||= requestAnimationFrame(tick);
  };

  const controller = new AbortController();
  const { signal } = controller;
  cells.forEach((cell, index) => {
    const link = cell.querySelector("a");
    if (!link) return;
    link.addEventListener("pointerenter", () => ((hovered = index), update()), { signal });
    link.addEventListener("pointerleave", () => ((hovered = -1), update()), { signal });
    link.addEventListener("focus", () => ((focused = index), update()), { signal });
    link.addEventListener("blur", () => ((focused = -1), update()), { signal });
  });

  const resize = new ResizeObserver(paint);
  resize.observe(list);

  return () => {
    controller.abort();
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
