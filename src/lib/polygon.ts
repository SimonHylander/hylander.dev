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

/**
 * Drops corners of `polygon` until every edge is long enough to round both of its corners to
 * `radius`. A shorter edge would fold the rounded outline back on itself. Of the two corners of the
 * worst edge, the one whose removal cuts off less of the polygon goes.
 */
export function roundable(polygon: readonly Point[], radius: number): Point[] {
  let corners = [...polygon];
  for (;;) {
    const at = (index: number) => corners.at(index % corners.length) ?? [0, 0];
    // How far the rounding of corner i reaches along each of its edges.
    const reach = (index: number) => {
      const [before, corner, after] = [at(index - 1), at(index), at(index + 1)];
      const [a, b] = [Math.atan2(corner[1] - before[1], corner[0] - before[0]), Math.atan2(after[1] - corner[1], after[0] - corner[0])];
      const turn = Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      return radius * Math.tan(Math.min(turn, 3) / 2);
    };
    const short = corners
      .map((corner, index) => {
        const next = at(index + 1);
        return { index, over: reach(index) + reach(index + 1) - Math.hypot(next[0] - corner[0], next[1] - corner[1]) };
      })
      .filter(({ over }) => over > 0)
      .sort((a, b) => b.over - a.over)[0];
    if (!short || corners.length <= 3) return corners;
    // Twice the area of the triangle a corner makes with its neighbours.
    const cutOff = (index: number) => {
      const [before, corner, after] = [at(index - 1), at(index), at(index + 1)];
      return Math.abs((corner[0] - before[0]) * (after[1] - before[1]) - (corner[1] - before[1]) * (after[0] - before[0]));
    };
    const drop = cutOff(short.index) <= cutOff(short.index + 1) ? short.index : (short.index + 1) % corners.length;
    corners = corners.filter((_, index) => index !== drop);
  }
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

/** Where the convex `polygon` starts and ends at height `y`. */
function across(polygon: readonly Point[], y: number): readonly [left: number, right: number] {
  const xs = edges(polygon).flatMap(([from, to]) =>
    (from[1] - y) * (to[1] - y) <= 0 && from[1] !== to[1]
      ? [from[0] + ((y - from[1]) * (to[0] - from[0])) / (to[1] - from[1])]
      : [],
  );
  return xs.length > 0 ? [Math.min(...xs), Math.max(...xs)] : [0, 0];
}

/**
 * The widest box `height` tall that fits in the convex `polygon`, tried at every `step` from the top
 * after `margin`. Returns its top, left and right. A polygon shorter than that gives the box at the top.
 */
export function widest(polygon: readonly Point[], height: number, margin: number, step = 0.5) {
  const ys = polygon.map(([, y]) => y);
  const [top, bottom] = [Math.min(...ys) + margin, Math.max(...ys) - margin];
  let best = { top, left: 0, right: 0 };
  for (let y = top; y === top || y + height <= bottom; y += step) {
    const [above, below] = [across(polygon, y), across(polygon, Math.min(y + height, bottom))];
    const [left, right] = [Math.max(above[0], below[0]), Math.min(above[1], below[1])];
    if (right - left > best.right - best.left) best = { top: y, left, right };
  }
  return best;
}

/** Whether `polygon` turns clockwise at every corner. */
export function isConvex(polygon: readonly Point[]) {
  return polygon.every((corner, index) => {
    const before = polygon.at(index - 1) ?? corner;
    const after = polygon[(index + 1) % polygon.length] ?? corner;
    return (corner[0] - before[0]) * (after[1] - corner[1]) - (corner[1] - before[1]) * (after[0] - corner[0]) > 0;
  });
}
