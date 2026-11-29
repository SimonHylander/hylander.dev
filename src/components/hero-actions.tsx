"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import {
  animateHeroSplit,
  cutHeroSplit,
  HERO_DEFAULT_UNIT,
  heroCellStyle,
  heroRadius,
  heroShardScreenGeometry,
  heroSplit,
  type HeroSplitController,
} from "@/lib/hero-split";
import { cqw } from "@/lib/mosaic";
import { GlassLight } from "./glass";

const reducedMotion = "(prefers-reduced-motion: reduce)";
type ShatterPhase = "idle" | "cracking" | "shattered" | "reforming";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const userScroll = ["wheel", "touchstart", "keydown"] as const;

/**
 * Scrolls the page to `target` on an ease-in-out curve, slower than the browser's smooth scroll so
 * the sections between pass by. Wheel, touch or a key hands the scroll back to the reader.
 */
function glideTo(target: HTMLElement) {
  const from = window.scrollY;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const distance = Math.min(target.getBoundingClientRect().top + from - margin, maxScroll) - from;
  const duration = Math.min(Math.max(Math.abs(distance) * 0.8, 600), 1200);
  const start = performance.now();
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    userScroll.forEach((type) => window.removeEventListener(type, stop));
  };
  const step = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    window.scrollTo(0, from + distance * easeInOut(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };

  userScroll.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  frame = requestAnimationFrame(step);
}

// On load the two shards slide in from opposite ends of the seam and meet: this is the seam's
// direction as a unit vector, in cqw.
const [seamTop, seamBottom] = heroSplit.rest;
const seamLength = Math.hypot(seamBottom - seamTop, heroSplit.height);
const seam = [(seamBottom - seamTop) / seamLength, heroSplit.height / seamLength] as const;

const initialCells = cutHeroSplit(heroSplit.rest).map((shard, index) => {
  const side = index === 0 ? -1 : 1;
  const style = heroCellStyle(shard, HERO_DEFAULT_UNIT);
  return {
    "--seam-x": cqw(side * seam[0] * 12),
    "--seam-y": cqw(side * seam[1] * 12),
    ...Object.fromEntries(Object.entries(style).map(([property, value]) => [`--${property}`, value])),
  } as CSSProperties;
});

/** Miniature fanned card deck echoing the 3D case study helix in WorkDeck. */
function WorkHelixGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 28 24" className="arrow-drop size-6 shrink-0 overflow-visible sm:size-7">
      <rect
        x="4"
        y="4.5"
        width="11"
        height="15"
        rx="2.2"
        className="hero-card-back fill-plum-2/70 stroke-ink/30 stroke-[1.2]"
      />
      <rect
        x="8.5"
        y="4.5"
        width="11"
        height="15"
        rx="2.2"
        className="hero-card-mid fill-plum-2/85 stroke-ink/55 stroke-[1.3]"
      />
      <g className="hero-card-front">
        <rect x="13" y="4.5" width="11" height="15" rx="2.2" className="fill-plum-3 stroke-lilac stroke-[1.45]" />
        <line x1="15.8" y1="8.5" x2="21.2" y2="8.5" className="stroke-lilac stroke-[1.5] [stroke-linecap:round]" />
        <line x1="15.8" y1="12" x2="19.8" y2="12" className="stroke-ink/45 stroke-[1.2] [stroke-linecap:round]" />
      </g>
    </svg>
  );
}

/** Sealed envelope whose flap flips open and slides a note card out on hover. */
function ContactEnvelopeGlyph() {
  const clipId = useId();
  return (
    <svg aria-hidden viewBox="0 0 28 24" className="arrow-drop size-6 shrink-0 overflow-visible sm:size-7">
      <defs>
        <clipPath id={clipId}>
          <rect x="3.5" y="-4" width="21" height="24" />
        </clipPath>
      </defs>
      <path
        d="M3.8 7.5 L14 1.5 L24.2 7.5 Z"
        className="hero-envelope-flap-open fill-plum-2 stroke-ink stroke-[1.3] [stroke-linejoin:round]"
      />
      <rect x="3" y="7" width="22" height="13.5" rx="2.2" className="fill-plum-2/85" />
      <g clipPath={`url(#${clipId})`}>
        <g className="hero-envelope-letter">
          <rect x="6.5" y="9" width="15" height="11" rx="1.5" className="fill-plum-3 stroke-ink/80 stroke-[1.25]" />
          <line x1="9.2" y1="12.2" x2="18.8" y2="12.2" className="stroke-ink/80 stroke-[1.3] [stroke-linecap:round]" />
          <line x1="9.2" y1="15.2" x2="15.4" y2="15.2" className="stroke-ink/40 stroke-[1.2] [stroke-linecap:round]" />
        </g>
      </g>
      <path
        d="M3 8.8 L14 14.8 L25 8.8 L25 18.3 A2.2 2.2 0 0 1 22.8 20.5 L5.2 20.5 A2.2 2.2 0 0 1 3 18.3 Z"
        className="fill-plum-2"
      />
      <path
        d="M3.8 8.6 L14 14.6 L24.2 8.6"
        className="hero-envelope-crease fill-none stroke-ink/25 stroke-[1.1] [stroke-linecap:round] [stroke-linejoin:round]"
      />
      <rect
        x="3"
        y="7"
        width="22"
        height="13.5"
        rx="2.2"
        className="hero-envelope-rim fill-none stroke-muted stroke-[1.4]"
      />
      <path
        d="M3.8 8 L14 14.4 L24.2 8"
        className="hero-envelope-flap-closed fill-none stroke-muted stroke-[1.4] [stroke-linecap:round] [stroke-linejoin:round]"
      />
    </svg>
  );
}

/**
 * The hero's paired glass actions: one rectangle cut on a slant that swings open toward whichever
 * shard is hovered or focused, while its neighbour yields. Renders its resting cut on the server so
 * both links work without JavaScript.
 */
export function HeroActions({ projectCount, email }: { projectCount: number; email: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<HeroSplitController | null>(null);
  const cancelShatterRef = useRef<[(() => void) | null, (() => void) | null]>([null, null]);
  const reformTimerRef = useRef<[number | undefined, number | undefined]>([undefined, undefined]);
  const [shatterPhases, setShatterPhases] = useState<[ShatterPhase, ShatterPhase]>(["idle", "idle"]);
  const [hasShattered, setHasShattered] = useState<[boolean, boolean]>([false, false]);

  useEffect(() => {
    if (!containerRef.current) return;
    const controller = animateHeroSplit(containerRef.current);
    splitRef.current = controller;
    const cancels = cancelShatterRef.current;
    const timers = reformTimerRef.current;
    return () => {
      controller.stop();
      splitRef.current = null;
      cancels.forEach((cancel) => cancel?.());
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const setPhase = (index: 0 | 1, phase: ShatterPhase) =>
    setShatterPhases((prev) => (index === 0 ? [phase, prev[1]] : [prev[0], phase]));

  const scrollToSection = (id: "work" | "contact") => {
    const target = document.getElementById(id);
    if (target) {
      glideTo(target);
      window.history.pushState(null, "", `#${id}`);
    } else {
      window.location.hash = `#${id}`;
    }
  };

  const onShardClick = async (event: MouseEvent<HTMLAnchorElement>, index: 0 | 1, targetId: "work" | "contact") => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (matchMedia(reducedMotion).matches) return;
    if (shatterPhases[index] === "cracking" || shatterPhases[index] === "shattered") {
      event.preventDefault();
      return;
    }

    const container = containerRef.current;
    if (!container) return;
    event.preventDefault();
    window.clearTimeout(reformTimerRef.current[index]);

    const rect = container.getBoundingClientRect();
    const cut = splitRef.current?.getCut() ?? heroSplit.rest;
    const { corners, radiusPx } = heroShardScreenGeometry(rect, cut, index);
    // Keyboard activation reports (0, 0); aim impact at the visual center of the activated shard.
    const fallbackImpact =
      index === 0
        ? ([rect.left + rect.width * 0.34, rect.top + rect.height * 0.6] as const)
        : ([rect.left + rect.width * 0.66, rect.top + rect.height * 0.4] as const);
    const impact =
      event.clientX === 0 && event.clientY === 0 ? fallbackImpact : ([event.clientX, event.clientY] as const);

    const { shatterGlass } = await import("@/lib/glass-shatter");
    setHasShattered((prev) => (index === 0 ? [true, prev[1]] : [prev[0], true]));
    setPhase(index, "cracking");

    const cancel = shatterGlass({
      corners,
      radiusPx,
      impact,
      shape: index === 1 ? "wedge-mirror" : "wedge",
      onBreak: () => {
        setPhase(index, "shattered");
        splitRef.current?.release();
      },
      onScroll: () => scrollToSection(targetId),
      onComplete: () => {
        cancelShatterRef.current[index] = null;
        setPhase(index, "reforming");
        reformTimerRef.current[index] = window.setTimeout(() => setPhase(index, "idle"), 520);
      },
    });

    if (!cancel) {
      setPhase(index, "idle");
      scrollToSection(targetId);
      return;
    }
    cancelShatterRef.current[index] = cancel;
  };

  const workNote = `${projectCount} case ${projectCount === 1 ? "study" : "studies"}`;

  return (
    <div
      ref={containerRef}
      className="hero-split @container relative mt-10 max-w-xl"
      style={{ aspectRatio: `100 / ${heroSplit.height}`, "--radius": heroRadius }}
    >
      <div className="hero-cell" style={initialCells[0]}>
        <a
          href="#work"
          onClick={(event) => void onShardClick(event, 0, "work")}
          data-shatter={shatterPhases[0] === "idle" ? undefined : shatterPhases[0]}
          className={`${hasShattered[0] ? "" : "seam-in "}glass glass-shard hero-shard`}
        >
          <GlassLight />
          <span
            className="hero-content absolute bottom-0 left-0 flex flex-col items-start gap-1 p-4 sm:p-6"
            style={{ "--nudge-x": "3px", "--nudge-y": "-2px", "--yield-x": "-4px", "--yield-y": "2px" }}
          >
            <span
              aria-hidden
              className="hero-note hidden font-mono text-meta text-muted @sm:block"
              style={{ "--note-shift": "5px" }}
            >
              {workNote}
            </span>
            <span className="flex items-center gap-3 font-medium sm:text-xl">
              See the work
              <WorkHelixGlyph />
            </span>
          </span>
        </a>
      </div>

      <div className="hero-cell" style={initialCells[1]}>
        <a
          href="#contact"
          onClick={(event) => void onShardClick(event, 1, "contact")}
          data-shatter={shatterPhases[1] === "idle" ? undefined : shatterPhases[1]}
          className={`${hasShattered[1] ? "" : "seam-in "}glass glass-shard hero-shard`}
        >
          <GlassLight />
          <span
            className="hero-content absolute top-0 right-0 flex flex-col items-end gap-1 p-4 sm:p-6"
            style={{ "--nudge-x": "-3px", "--nudge-y": "2px", "--yield-x": "4px", "--yield-y": "-2px" }}
          >
            <span className="flex items-center gap-3 font-medium sm:text-xl">
              Get in touch
              <ContactEnvelopeGlyph />
            </span>
            <span
              aria-hidden
              className="hero-note hidden font-mono text-meta text-muted @sm:block"
              style={{ "--note-shift": "-5px" }}
            >
              {email}
            </span>
          </span>
        </a>
      </div>
    </div>
  );
}
