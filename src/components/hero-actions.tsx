"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import {
  animateHeroSplit,
  cutHeroSplit,
  HERO_DEFAULT_UNIT,
  heroCellStyle,
  heroRadius,
  heroSplit,
} from "@/lib/hero-split";
import { cqw } from "@/lib/mosaic";
import { GlassLight } from "./glass";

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

  useEffect(() => {
    if (containerRef.current) return animateHeroSplit(containerRef.current);
  }, []);

  const workNote = `${projectCount} case ${projectCount === 1 ? "study" : "studies"}`;

  return (
    <div
      ref={containerRef}
      className="hero-split @container relative mt-10 max-w-xl"
      style={{ aspectRatio: `100 / ${heroSplit.height}`, "--radius": heroRadius }}
    >
      <div className="hero-cell" style={initialCells[0]}>
        <a href="#work" className="seam-in glass glass-shard hero-shard">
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
        <a href="#contact" className="seam-in glass glass-shard hero-shard">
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
