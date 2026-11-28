/**
 * Convex polygons on screen: corners listed clockwise, with y pointing down. The glass shards use
 * these to cut their outline in CSS and to draw their light in the shader.
 */
export type Point = readonly [x: number, y: number];

/** The two corners of each edge, starting with the edge that ends at the first corner. */
const edges = (polygon: readonly Point[]) =>
  polygon.map((to, index) => [polygon.at(index - 1) ?? to, to] as const);

/**
 * Moves every edge of `polygon` inward and returns the corners where the moved edges meet.
 * `by` gives the distance for the edge between two corners.
 */
export function inset(polygon: readonly Point[], by: (from: Point, to: Point) => number): Point[] {
  const moved = edges(polygon).map(([from, to]) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const distance = by(from, to) / Math.hypot(dx, dy);
    // The inside of a clockwise polygon is to the right of each edge.
    return { x: from[0] - dy * distance, y: from[1] + dx * distance, dx, dy };
  });

  // Corner i sits where the edge that ends at it crosses the edge that starts at it.
  return moved.map((a, index) => {
    const b = moved[(index + 1) % moved.length] ?? a;
    const along = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / (a.dx * b.dy - a.dy * b.dx);
    return [a.x + a.dx * along, a.y + a.dy * along];
  });
}

/** Most of a turn one straight piece of a rounded corner covers: 20 degrees. */
const ARC_STEP = Math.PI / 9;

/** `polygon` with every corner rounded to `radius`, as a polygon with short edges round each corner. */
export function round(polygon: readonly Point[], radius: number): Point[] {
  const centres = inset(polygon, () => radius);
  // The direction that faces out of each edge, as an angle.
  const facing = edges(polygon).map(([from, to]) => Math.atan2(from[0] - to[0], to[1] - from[1]));

  return centres.flatMap((centre, index) => {
    const start = facing[index] ?? 0;
    const end = facing[(index + 1) % facing.length] ?? 0;
    const turn = (end - start + 2 * Math.PI) % (2 * Math.PI);
    const pieces = Math.max(1, Math.ceil(turn / ARC_STEP));
    return Array.from({ length: pieces + 1 }, (_, piece): Point => {
      const angle = start + (turn * piece) / pieces;
      return [centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle)];
    });
  });
}

/** The centre of mass of `polygon`. */
export function centroid(polygon: readonly Point[]): Point {
  let [area, x, y] = [0, 0, 0];
  for (const [from, to] of edges(polygon)) {
    const cross = from[0] * to[1] - to[0] * from[1];
    area += cross;
    x += (from[0] + to[0]) * cross;
    y += (from[1] + to[1]) * cross;
  }
  return [x / (3 * area), y / (3 * area)];
}

/** Whether `polygon` turns clockwise at every corner. */
export function isConvex(polygon: readonly Point[]) {
  return polygon.every((corner, index) => {
    const before = polygon.at(index - 1) ?? corner;
    const after = polygon[(index + 1) % polygon.length] ?? corner;
    return (corner[0] - before[0]) * (after[1] - corner[1]) - (corner[1] - before[1]) * (after[0] - corner[0]) > 0;
  });
}
