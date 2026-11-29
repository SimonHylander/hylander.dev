import { clipPath, cqw, cut, shardStyle, type Mosaic, type Shard } from "./mosaic.ts";
import { inset, round, type Point } from "./polygon.ts";

/** One diagonal cut from the top edge (`top`) to the bottom edge (`bottom`), in mosaic units. */
export type SplitCut = readonly [top: number, bottom: number];

/** The hero's dual-shard rectangle: one pane cut on a slant that swings open toward the active action. */
export const heroSplit = {
  height: 32,
  gap: 1.6,
  radius: 2,
  bend: 0,
  rest: [10, 90] as SplitCut,
  open: [
    [38, 90],
    [10, 62],
  ] as readonly [SplitCut, SplitCut],
} as const;

/** Width of the focus ring round a focused shard, in CSS px. It shows in the gap. */
const RING = 3;
/** How far the ring layer reaches past the shard's box, in units. It must exceed the ring. */
const RING_REACH = 1;
/**
 * Stiffness of the critically damped spring that swings the seam, per second. Matches `grow-mosaic`
 * so the hero and the career mosaic share one physical weight.
 */
const SPRING = 11;
/** Default px per mosaic unit at `max-w-xl` (576px) for server rendering before ResizeObserver runs. */
export const HERO_DEFAULT_UNIT = 5.76;

const reducedMotion = "(prefers-reduced-motion: reduce)";

/** Cuts the hero rectangle along `split` into its two shards. */
export function cutHeroSplit(split: SplitCut): Shard[] {
  const mosaic: Mosaic = {
    height: heroSplit.height,
    gap: heroSplit.gap,
    radius: heroSplit.radius,
    bend: heroSplit.bend,
    rows: [[split]],
  };
  return cut(mosaic);
}

/** Custom properties for one hero shard: its box, rounded cut, shader outline and focus ring. */
export function heroCellStyle(shard: Shard, unit: number) {
  const { height, radius } = heroSplit;
  const { box, cut: clip, outline } = shardStyle(shard, height, radius);
  const ring = RING / unit;
  return {
    box,
    cut: clip,
    outline,
    ring: clipPath(
      ...[round(inset(shard.corners, () => -ring), radius + ring), round(shard.corners, radius)].map((loop) =>
        loop.map(([x, y]) => [x + RING_REACH, y + RING_REACH] as const),
      ),
    ),
  };
}

/** Converts shard `index` of `split` into screen-space CSS pixel corners and corner radius. */
export function heroShardScreenGeometry(
  rect: Pick<DOMRect, "left" | "top" | "width">,
  split: SplitCut,
  index: 0 | 1,
): { corners: Point[]; radiusPx: number } {
  const unit = rect.width / 100;
  const shard = cutHeroSplit(split)[index]!;
  return {
    corners: shard.corners.map(([x, y]): Point => [
      rect.left + (shard.box.x + x) * unit,
      rect.top + (shard.box.y + y) * unit,
    ]),
    radiusPx: heroSplit.radius * unit,
  };
}

export type HeroSplitController = {
  /** Stops listeners, ResizeObserver and any running animation frame. */
  stop: () => void;
  /** Returns the seam's current interpolated `[top, bottom]` cut in mosaic units. */
  getCut: () => SplitCut;
  /** Clears active hover/focus state so the seam springs back to rest. */
  release: () => void;
};

/**
 * Swings the diagonal seam toward whichever hero shard is hovered or focused, on a critically
 * damped spring, while updating each cell's clip-path, focus ring and `--glass-outline` live.
 * Marks the active cell with `data-active` and the container with `data-focus` so the pair reacts
 * together.
 */
export function animateHeroSplit(container: HTMLElement): HeroSplitController {
  const cells = [...container.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
  const current: [number, number] = [...heroSplit.rest];
  const speed: [number, number] = [0, 0];
  const motion = matchMedia(reducedMotion);
  let [hovered, focused, frame, then] = [-1, -1, 0, 0];

  const activeIndex = () => (hovered >= 0 ? hovered : focused);

  const paint = () => {
    const unit = container.clientWidth / 100;
    if (unit === 0) return;
    cutHeroSplit(current).forEach((shard, index) => {
      const cell = cells[index];
      if (!cell) return;
      const style = heroCellStyle(shard, unit);
      for (const [name, value] of Object.entries(style)) cell.style.setProperty(`--${name}`, value);
    });
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(Math.max(now - then, 0) / 1000, 0.1);
    then = now;
    const active = activeIndex();
    const target = active >= 0 ? (heroSplit.open[active] ?? heroSplit.rest) : heroSplit.rest;
    let moving = false;

    for (const axis of [0, 1] as const) {
      const away = current[axis] - target[axis];
      const velocity = speed[axis];
      const push = (velocity + SPRING * away) * dt;
      const decay = Math.exp(-SPRING * dt);
      const settled = motion.matches || (Math.abs(away) < 0.02 && Math.abs(velocity) < 0.1);
      current[axis] = settled ? target[axis] : target[axis] + (away + push) * decay;
      speed[axis] = settled ? 0 : (velocity - SPRING * push) * decay;
      moving ||= !settled;
    }

    paint();
    if (moving) frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    const active = activeIndex();
    cells.forEach((cell, index) => cell.toggleAttribute("data-active", index === active));
    if (active >= 0) container.dataset.focus = String(active);
    else delete container.dataset.focus;

    if (frame) return;
    then = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const controller = new AbortController();
  const { signal } = controller;

  cells.forEach((cell, index) => {
    const link = cell.querySelector("a");
    if (!link) return;
    link.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType === "touch") return;
        hovered = index;
        sync();
      },
      { signal },
    );
    link.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType === "touch") return;
        if (hovered === index) hovered = -1;
        sync();
      },
      { signal },
    );
    link.addEventListener(
      "focus",
      () => {
        if (!link.matches(":focus-visible")) return;
        focused = index;
        sync();
      },
      { signal },
    );
    link.addEventListener(
      "blur",
      () => {
        if (focused === index) focused = -1;
        sync();
      },
      { signal },
    );
  });

  const resize = new ResizeObserver(paint);
  resize.observe(container);

  return {
    getCut: (): SplitCut => [current[0], current[1]],
    release: () => {
      hovered = -1;
      focused = -1;
      sync();
    },
    stop: () => {
      controller.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

export const heroRadius = cqw(heroSplit.radius);
