import { centroid, round, type Point } from "./polygon.ts";

/** One fractured convex shard of the shattered glass pane, in screen CSS pixels. */
export type ShatterPiece = {
  /** Vertices clockwise, relative to `center`, in CSS px. */
  local: readonly Point[];
  /** Screen-space centroid of the shard at rest, in CSS px. */
  center: Point;
  /** Which side of the primary diagonal crack the shard belongs to: +1 upper-right, -1 lower-left. */
  side: 1 | -1;
  /** Area in square CSS px, used to give larger pieces heavier rotational inertia. */
  area: number;
  /** Edge flags parallel to `local`: true when the edge is a freshly fractured interior cut. */
  fractured: readonly boolean[];
};

/** One glowing crack segment between two adjacent shards, ordered by distance from the impact point. */
export type CrackSegment = {
  from: Point;
  to: Point;
  /** True for edges on the main diagonal fracture between the two halves. */
  primary: boolean;
  /** Normalized arrival order 0..1 from the impact point so cracks visibly race outward. */
  start: number;
  end: number;
};

export type FractureResult = {
  /** Rounded outer boundary of the intact pane in screen CSS px, for clipping cracks flush to the rim. */
  outer: readonly Point[];
  pieces: readonly ShatterPiece[];
  cracks: readonly CrackSegment[];
  /** Unit normal pointing up-right perpendicular to the main diagonal crack. */
  normal: Point;
  /** Unit vector running along the main diagonal crack from top-left toward bottom-right. */
  tangent: Point;
};

/** Clips convex `polygon` to the half-plane `x · normal <= limit`, dropping duplicate vertices. */
function clipHalfPlane(polygon: readonly Point[], normal: Point, limit: number): Point[] {
  const side = ([x, y]: Point) => x * normal[0] + y * normal[1] - limit;
  const kept = polygon.flatMap((from, index): Point[] => {
    const to = polygon[(index + 1) % polygon.length] ?? from;
    const [a, b] = [side(from), side(to)];
    const crossing: Point[] =
      a < 0 !== b < 0 && a !== b
        ? [[from[0] + ((to[0] - from[0]) * a) / (a - b), from[1] + ((to[1] - from[1]) * a) / (a - b)]]
        : [];
    return a <= 0 ? [from, ...crossing] : crossing;
  });
  return kept.filter((corner, index) => {
    const next = kept[(index + 1) % kept.length] ?? corner;
    return kept.length < 2 || Math.hypot(next[0] - corner[0], next[1] - corner[1]) > 1e-4;
  });
}

/** Signed area of a clockwise screen-space polygon (positive for clockwise with y pointing down). */
export function polygonArea(polygon: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [x1, y1] = polygon[i]!;
    const [x2, y2] = polygon[(i + 1) % polygon.length]!;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

/** Deterministic PRNG (Mulberry32) so tests are reproducible while clicks vary naturally by coordinates. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Minimum distance from point `p` to segment `a -> b`. */
function pointToSegment(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq)) : 0;
  return Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dy * t));
}

/** Whether midpoint of edge `a -> b` lies on the original outer boundary of `outer`. */
function isOuterEdge(a: Point, b: Point, outer: readonly Point[]): boolean {
  const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let i = 0; i < outer.length; i++) {
    const p1 = outer[i]!;
    const p2 = outer[(i + 1) % outer.length]!;
    if (pointToSegment(mid, p1, p2) < 0.75) return true;
  }
  return false;
}

export type FractureShape = "wedge" | "wedge-mirror" | "rect";

/**
 * Fractures a convex glass polygon (in screen CSS px) into interlocking convex Voronoi shards
 * arranged across a jagged diagonal cleavage, with finer splinters around `impact`. Returns exact
 * zero-gap, zero-overlap pieces and their shared crack graph.
 */
export function fracturePolygon(
  corners: readonly Point[],
  radiusPx: number,
  impact: Point,
  seed = 1337,
  shape: FractureShape = "wedge",
): FractureResult {
  const outer = radiusPx > 0 ? round(corners, radiusPx) : [...corners];
  const xs = outer.map(([x]) => x);
  const ys = outer.map(([, y]) => y);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
  const [w, h] = [Math.max(maxX - minX, 1), Math.max(maxY - minY, 1)];

  // Primary diagonal crack runs through the meat of the polygon from left toward right.
  const startPt: Point =
    shape === "rect"
      ? [minX + w * 0.03, minY + h * 0.16]
      : [minX + w * (shape === "wedge-mirror" ? 0.14 : 0.02), minY + h * 0.04];
  const endPt: Point =
    shape === "rect"
      ? [minX + w * 0.97, minY + h * 0.84]
      : [minX + w * (shape === "wedge-mirror" ? 0.98 : 0.86), minY + h * 0.96];
  const diagLen = Math.hypot(endPt[0] - startPt[0], endPt[1] - startPt[1]) || 1;
  const tangent: Point = [(endPt[0] - startPt[0]) / diagLen, (endPt[1] - startPt[1]) / diagLen];
  // Up-right normal perpendicular to the diagonal (y points down, so normal has +x, -y).
  const normal: Point = [tangent[1], -tangent[0]];

  const rand = mulberry32(seed);
  type Seed = { pos: Point; side: 1 | -1 };
  const seeds: Seed[] = [];

  // Two staggered rows of Voronoi seeds flanking the diagonal produce a sharp, jagged lightning
  // cleavage between side +1 (upper-right) and side -1 (lower-left).
  const steps = shape === "rect" ? 7 : 6;
  for (let i = 0; i < steps; i++) {
    const tBase = (i + 0.42) / steps;
    const wave = (i % 2 === 0 ? 1 : -1) * h * (0.045 + rand() * 0.045);

    const tUp = Math.min(0.95, Math.max(0.05, tBase + (rand() - 0.5) * 0.07));
    const offsetUp = h * (0.14 + rand() * 0.1) + wave;
    seeds.push({
      side: 1,
      pos: [
        startPt[0] + tangent[0] * diagLen * tUp + normal[0] * offsetUp,
        startPt[1] + tangent[1] * diagLen * tUp + normal[1] * offsetUp,
      ],
    });

    const tDown = Math.min(0.95, Math.max(0.05, tBase + 0.07 + (rand() - 0.5) * 0.07));
    const offsetDown = -h * (0.15 + rand() * 0.11) + wave;
    seeds.push({
      side: -1,
      pos: [
        startPt[0] + tangent[0] * diagLen * tDown + normal[0] * offsetDown,
        startPt[1] + tangent[1] * diagLen * tDown + normal[1] * offsetDown,
      ],
    });
  }

  // Deeper anchor seeds keep the far corners as substantial glass plates rather than slivers.
  if (shape === "rect") {
    seeds.push(
      { side: 1, pos: [minX + w * 0.32, minY + h * 0.12] },
      { side: 1, pos: [minX + w * 0.68, minY + h * 0.14] },
      { side: 1, pos: [minX + w * 0.9, minY + h * 0.24] },
      { side: -1, pos: [minX + w * 0.12, minY + h * 0.78] },
      { side: -1, pos: [minX + w * 0.4, minY + h * 0.88] },
      { side: -1, pos: [minX + w * 0.72, minY + h * 0.88] },
    );
  } else {
    seeds.push(
      ...(shape === "wedge-mirror"
        ? [
            { side: -1 as const, pos: [minX + w * 0.66, minY + h * 0.88] as Point },
            { side: 1 as const, pos: [minX + w * 0.86, minY + h * 0.22] as Point },
            { side: 1 as const, pos: [minX + w * 0.56, minY + h * 0.14] as Point },
          ]
        : [
            { side: 1 as const, pos: [minX + w * 0.34, minY + h * 0.12] as Point },
            { side: -1 as const, pos: [minX + w * 0.14, minY + h * 0.78] as Point },
            { side: -1 as const, pos: [minX + w * 0.44, minY + h * 0.86] as Point },
          ]),
    );
  }

  // Add tight splinter seeds clustered near the click impact point for crisp radial fracture lines.
  const impactSide = (p: Point): 1 | -1 =>
    (p[0] - startPt[0]) * normal[0] + (p[1] - startPt[1]) * normal[1] >= 0 ? 1 : -1;
  const splinterCount = shape === "rect" ? 5 : 3;
  for (let i = 0; i < splinterCount; i++) {
    const angle = (i / splinterCount) * Math.PI * 2 + rand() * 0.65;
    const radius = Math.min(w, h) * (0.08 + rand() * 0.08);
    const pos: Point = [
      Math.max(minX + 6, Math.min(maxX - 6, impact[0] + Math.cos(angle) * radius)),
      Math.max(minY + 6, Math.min(maxY - 6, impact[1] + Math.sin(angle) * radius)),
    ];
    seeds.push({ pos, side: impactSide(pos) });
  }

  // Compute each clipped Voronoi cell and record which neighbour created each interior edge.
  const cellPolygons: { poly: Point[]; side: 1 | -1; seedIndex: number }[] = [];
  for (let i = 0; i < seeds.length; i++) {
    const { pos: [x, y], side } = seeds[i]!;
    let cell: Point[] = outer;
    for (let j = 0; j < seeds.length; j++) {
      if (i === j) continue;
      const [ox, oy] = seeds[j]!.pos;
      const nx = 2 * (ox - x);
      const ny = 2 * (oy - y);
      const limit = ox * ox + oy * oy - x * x - y * y;
      cell = clipHalfPlane(cell, [nx, ny], limit);
      if (cell.length < 3) break;
    }
    const clean = cell.filter((corner, index) => {
      const next = cell[(index + 1) % cell.length] ?? corner;
      return Math.hypot(next[0] - corner[0], next[1] - corner[1]) > 0.15;
    });
    if (clean.length >= 3 && polygonArea(clean) > 4) {
      cellPolygons.push({ poly: clean, side, seedIndex: i });
    }
  }

  // Deduplicate shared interior fracture edges and classify primary (between +1 and -1) vs branch cracks.
  const crackMap = new Map<string, { from: Point; to: Point; primary: boolean }>();
  const edgeKey = (a: Point, b: Point) => {
    const ka = `${Math.round(a[0] * 2)},${Math.round(a[1] * 2)}`;
    const kb = `${Math.round(b[0] * 2)},${Math.round(b[1] * 2)}`;
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };

  // Helper: find which opposing seed bisects an interior edge (closest perpendicular bisector).
  const pieces: ShatterPiece[] = cellPolygons.map(({ poly, side, seedIndex }) => {
    const center = centroid(poly);
    const area = polygonArea(poly);
    const fractured = poly.map((from, index) => {
      const to = poly[(index + 1) % poly.length]!;
      const outerBoundary = isOuterEdge(from, to, outer);
      if (!outerBoundary && Math.hypot(to[0] - from[0], to[1] - from[1]) > 1.5) {
        const key = edgeKey(from, to);
        const existing = crackMap.get(key);
        if (!existing) {
          // Determine neighbour side by sampling slightly across the outward normal of this edge.
          const [ex, ey] = [to[0] - from[0], to[1] - from[1]];
          const eLen = Math.hypot(ex, ey) || 1;
          const probe: Point = [(from[0] + to[0]) / 2 + (ey / eLen) * 1.5, (from[1] + to[1]) / 2 - (ex / eLen) * 1.5];
          let nearestSide = side;
          let nearestDist = Infinity;
          for (let j = 0; j < seeds.length; j++) {
            if (j === seedIndex) continue;
            const d = Math.hypot(probe[0] - seeds[j]!.pos[0], probe[1] - seeds[j]!.pos[1]);
            if (d < nearestDist) {
              nearestDist = d;
              nearestSide = seeds[j]!.side;
            }
          }
          crackMap.set(key, { from, to, primary: nearestSide !== side });
        }
      }
      return !outerBoundary;
    });
    return {
      local: poly.map(([x, y]): Point => [x - center[0], y - center[1]]),
      center,
      side,
      area,
      fractured,
    };
  });

  // Order crack segments outward from the impact point so fractures race visibly across the pane.
  const maxDist = Math.hypot(w, h) || 1;
  const cracks: CrackSegment[] = [...crackMap.values()].map(({ from, to, primary }) => {
    const dA = Math.hypot(from[0] - impact[0], from[1] - impact[1]);
    const dB = Math.hypot(to[0] - impact[0], to[1] - impact[1]);
    const [near, far, nearD, farD] = dA <= dB ? [from, to, dA, dB] : [to, from, dB, dA];
    const start = Math.min(0.85, (nearD / maxDist) * (primary ? 0.72 : 1.05));
    const end = Math.min(1, Math.max(start + 0.08, (farD / maxDist) * (primary ? 0.85 : 1.15)));
    return { from: near, to: far, primary, start, end };
  });

  return { outer, pieces, cracks, normal, tangent };
}
