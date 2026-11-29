"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import type { Point } from "@/lib/polygon";
import { GlassLight } from "./glass";

const reducedMotion = "(prefers-reduced-motion: reduce)";
const CRACK_MS = 1550;
// Kick off the cross-origin navigation right as the glass breaks so GitHub's response commits
// mid-explosion instead of waiting ~1s after the shards have scattered.
const NAVIGATE_MS = 1480;
const DURATION_MS = 3100;

let preconnectedOrigin: string | null = null;

function preconnect(href: string) {
  try {
    const { origin } = new URL(href);
    if (preconnectedOrigin === origin) return;
    preconnectedOrigin = origin;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = origin;
    document.head.append(link);
  } catch {
    // Ignore malformed URLs.
  }
}

type PanePhase = "idle" | "cracking" | "shattered";

/**
 * Interactive glass pane for the "Shipping" contribution heatmap. Clicking anywhere on the pane
 * (or activating its GitHub link) runs a ~2s progressive glass crack and 3D shatter before
 * navigating to Simon's GitHub profile.
 */
export function HeatmapPane({
  href,
  year,
  total,
  children,
}: {
  href: string;
  year: number;
  total: number;
  children: ReactNode;
}) {
  const paneRef = useRef<HTMLDivElement>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<PanePhase>("idle");
  const [hasShattered, setHasShattered] = useState(false);

  useEffect(() => {
    // Restore the pane cleanly if the user navigates back from GitHub via bfcache.
    const onPageShow = () => {
      cancelRef.current?.();
      cancelRef.current = null;
      setPhase("idle");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, []);

  const triggerShatter = async (impact: Point) => {
    if (phase !== "idle") return;
    preconnect(href);
    const pane = paneRef.current;
    if (!pane) {
      window.location.assign(href);
      return;
    }

    const rect = pane.getBoundingClientRect();
    const radiusPx = parseFloat(getComputedStyle(pane).borderTopLeftRadius) || 12;
    const corners: Point[] = [
      [rect.left, rect.top],
      [rect.right, rect.top],
      [rect.right, rect.bottom],
      [rect.left, rect.bottom],
    ];

    const { shatterGlass } = await import("@/lib/glass-shatter");
    setHasShattered(true);
    setPhase("cracking");

    const cancel = shatterGlass({
      corners,
      radiusPx,
      impact,
      shape: "rect",
      crackMs: CRACK_MS,
      actionMs: NAVIGATE_MS,
      durationMs: DURATION_MS,
      onBreak: () => setPhase("shattered"),
      onScroll: () => window.location.assign(href),
      onComplete: () => {
        cancelRef.current = null;
        setPhase("idle");
      },
    });

    if (!cancel) {
      setPhase("idle");
      window.location.assign(href);
      return;
    }
    cancelRef.current = cancel;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const onPaneClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Ignore horizontal drags inside the narrow mobile calendar scroller.
    const down = pointerDownRef.current;
    pointerDownRef.current = null;
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 8) return;

    if (matchMedia(reducedMotion).matches) {
      if (!(event.target instanceof HTMLElement && event.target.closest("a"))) {
        window.location.assign(href);
      }
      return;
    }

    event.preventDefault();
    const rect = paneRef.current?.getBoundingClientRect();
    const impact: Point =
      event.clientX === 0 && event.clientY === 0 && rect
        ? [rect.left + rect.width * 0.5, rect.top + rect.height * 0.5]
        : [event.clientX, event.clientY];
    void triggerShatter(impact);
  };

  return (
    <div
      ref={paneRef}
      onPointerEnter={() => preconnect(href)}
      onPointerDown={onPointerDown}
      onClick={onPaneClick}
      data-shatter={phase === "idle" ? undefined : phase}
      className={`${hasShattered ? "" : "reveal [--reveal-step:6] "}heatmap-pane glass max-w-xl cursor-pointer rounded-lg p-5`}
    >
      <GlassLight />
      <div className="mx-auto w-max max-w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-3">
          <h2 id="shipping-heading" className="section-heading">
            Shipping
          </h2>
          <a
            href={href}
            className="font-mono text-meta text-muted tabular-nums transition-colors duration-200 ease-out hover:text-lilac"
          >
            {total.toLocaleString("en")} contributions in {year} <span aria-hidden>↗</span>
          </a>
        </div>
        {children}
      </div>
    </div>
  );
}
