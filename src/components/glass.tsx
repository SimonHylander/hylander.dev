"use client";

import { useEffect, useRef } from "react";
import { lightGlass } from "@/lib/glass-light";

/** The light on a `.glass` surface: put it inside one as a direct child. See `lightGlass`. */
export function GlassLight() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) return lightGlass(ref.current);
  }, []);

  return <canvas ref={ref} aria-hidden className="glass-light" />;
}
