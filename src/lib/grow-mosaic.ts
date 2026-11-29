import { clipPath, cqw, grow, shardStyle, type SeededMosaic, type Shard } from "./mosaic.ts";
import { inset, round, widest } from "./polygon.ts";

/** A seeded mosaic whose shard grows while it is open. */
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
/**
 * Stiffness of the spring that moves a shard's weight, per second. The spring is critically damped,
 * so a shard starts from rest, never overshoots and settles in about 6.6 / SPRING seconds.
 */
const SPRING = 11;
/** Rows tried per unit when placing the text, so the text glides as the shard grows. */
const ROWS = 20;

/**
 * The custom properties of one shard: its box, cut and outline, the focus ring cut, where its
 * text goes, and whether the highlight fits. `unit` is CSS px per unit, from the width of the mosaic.
 * `growth` runs from 0 when the shard is closed to 1 when it is open, and the text box grows with it.
 * Names have no leading dashes.
 */
export function cellStyle(shard: Shard, { height, radius }: SeededMosaic, unit: number, growth: number) {
  const { box, cut, outline } = shardStyle(shard, height, radius);
  const ring = RING / unit;
  const margin = TEXT.margin / unit;
  const fit = (height: number) => {
    const { top, left, right } = widest(shard.corners, height / unit, margin, 1 / ROWS);
    return { top, left: left + margin, width: Math.min(right - left - 2 * margin, TEXT.widest / unit) };
  };
  const note = growth > 0 && fit(TEXT.open).width * unit >= TEXT.note;
  const room = fit(note ? TEXT.closed + (TEXT.open - TEXT.closed) * growth : TEXT.closed);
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
 * Opens the clicked shard and grows it: the shard's seeds gain weight, so its seams slide out and
 * its neighbours give way, its item gets `data-open` and its button `aria-expanded`. A second click,
 * a click outside the shards or Escape closes it. `list` is the `.mosaic` element, with one item per
 * seed, each holding a button. Writes the custom properties from `cellStyle` on each item, which take
 * over from the server's layouts. Returns a function that stops it.
 */
export function growMosaic(list: HTMLElement, layouts: Layouts) {
  const cells = [...list.children].filter((cell) => cell instanceof HTMLElement);
  const extra = cells.map(() => 0);
  const speed = cells.map(() => 0);
  const motion = matchMedia(reducedMotion);
  let [open, frame, then] = [-1, 0, 0];

  const layout = () => layouts[matchMedia(wide).matches ? "wide" : matchMedia(medium).matches ? "medium" : "narrow"];

  const paint = () => {
    const current = layout();
    const unit = list.clientWidth / 100;
    if (unit === 0) return;
    grow(current, extra).forEach((shard, index) => {
      const style = cellStyle(shard, current, unit, Math.min(1, (extra[index] ?? 0) / current.open));
      for (const [name, value] of Object.entries(style)) cells[index]?.style.setProperty(`--${name}`, value);
    });
  };

  /** Steps each weight's spring to `now`, from the exact solution of a critically damped spring. */
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(Math.max(now - then, 0) / 1000, 0.1);
    then = now;
    let moving = false;
    extra.forEach((weight, index) => {
      const target = index === open ? layout().open : 0;
      const [away, velocity] = [weight - target, speed[index] ?? 0];
      const push = (velocity + SPRING * away) * dt;
      const decay = Math.exp(-SPRING * dt);
      const settled = motion.matches || (Math.abs(away) < 0.05 && Math.abs(velocity) < 0.5);
      extra[index] = settled ? target : target + (away + push) * decay;
      speed[index] = settled ? 0 : (velocity - SPRING * push) * decay;
      moving ||= !settled;
    });
    paint();
    if (moving) frame = requestAnimationFrame(tick);
  };

  const buttons = cells.map((cell) => cell.querySelector("button"));

  const update = (next: number) => {
    open = next;
    cells.forEach((cell, index) => {
      cell.toggleAttribute("data-open", index === open);
      buttons[index]?.setAttribute("aria-expanded", String(index === open));
    });
    if (frame) return;
    then = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const controller = new AbortController();
  const { signal } = controller;
  buttons.forEach((button, index) =>
    button?.addEventListener("click", () => update(index === open ? -1 : index), { signal }),
  );
  document.addEventListener(
    "click",
    ({ target }) => {
      if (open >= 0 && !buttons.some((button) => target instanceof Node && button?.contains(target))) update(-1);
    },
    { signal },
  );
  document.addEventListener("keydown", ({ key }) => key === "Escape" && open >= 0 && update(-1), { signal });

  const resize = new ResizeObserver(paint);
  resize.observe(list);

  return () => {
    controller.abort();
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
