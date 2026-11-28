import { inset, type Point } from "./polygon";
import { channels, painter } from "./shader";

const reducedMotion = "(prefers-reduced-motion: reduce)";

/** Most buffer pixels per CSS pixel. The light looks the same above this and costs more to draw. */
const MAX_RATIO = 2;
/** Share of the remaining distance the light covers each frame as it follows the pointer. */
const FOLLOW = 0.16;
/** Most corners a pane can have. The shader walks this many edges for every pixel. */
const MAX_CORNERS = 8;
/** A pane without `--glass-outline` is its whole box. */
const BOX = [0, 0, 1, 0, 1, 1, 0, 1];

const fragment = /* glsl */ `
precision highp float;
#define CORNERS ${MAX_CORNERS}

uniform vec2 u_size;     // pane size in CSS px
uniform float u_ratio;   // buffer px per CSS px
uniform float u_radius;  // corner radius in CSS px
uniform vec2 u_centres[CORNERS]; // centre of each rounded corner from the pane centre, in CSS px, clockwise
uniform float u_edge;    // width of the rounded edge in CSS px
uniform vec2 u_place;    // pane centre from the viewport centre, in screen px
uniform vec2 u_scale;    // screen px per pane px: below 1 when the pane is turned or far away
uniform vec2 u_view;     // viewport size in CSS px
uniform vec2 u_pointer;  // pointer from the viewport centre, in screen px
uniform float u_reach;   // 0..1 strength of the pointer's light
uniform vec3 u_ink;

// The outline of the pane is every point u_radius away from the polygon of corner centres. Returns
// the direction that faces out of the pane at p, then the distance to the outline, negative inside.
vec3 outline(vec2 p) {
  float nearest = 1e9;
  vec2 away = vec2(0.0);
  float side = -1.0;
  vec2 a = u_centres[CORNERS - 1];
  for (int i = 0; i < CORNERS; i++) {
    vec2 b = u_centres[i];
    vec2 edge = b - a;
    vec2 from = p - a;
    vec2 off = from - edge * clamp(dot(from, edge) / max(dot(edge, edge), 0.0001), 0.0, 1.0);
    if (dot(off, off) < nearest) {
      nearest = dot(off, off);
      away = off;
    }
    // Outside a convex polygon, p is to the left of at least one edge.
    if (edge.x * from.y - edge.y * from.x < 0.0) side = 1.0;
    a = b;
  }
  return vec3(side * normalize(away + 0.00001), side * sqrt(nearest) - u_radius);
}

// The two sides of lilac. The edge of the pane splits the light between them.
const vec3 ICE = vec3(0.56, 0.78, 1.0);
const vec3 PINK = vec3(1.0, 0.68, 0.9);

void main() {
  vec2 p = vec2(gl_FragCoord.x / u_ratio, u_size.y - gl_FragCoord.y / u_ratio) - 0.5 * u_size;
  vec3 edge = outline(p);
  vec2 outward = edge.xy;
  float d = edge.z;
  float cover = clamp(0.5 - d * u_ratio, 0.0, 1.0);
  float depth = -d;
  // 1 at the outline, falling to 0 where the rounded edge meets the flat face.
  float bend = 1.0 - clamp(depth / u_edge, 0.0, 1.0);

  // Where this pixel is on screen. Both lights are fixed to the screen, so the highlights slide
  // as a pane moves under them.
  vec2 here = u_place + p * u_scale;
  // The moon of the sky, to the upper left.
  vec2 toMoon = normalize(vec2(-0.42 * u_view.x, -0.75 * u_view.y) - here);
  vec2 lamp = u_pointer - here;
  float span = dot(lamp, lamp);
  float pool = u_reach * exp(-span / 110000.0);
  float spark = u_reach / (1.0 + span / 40000.0);

  // The face: a pool of light under the pointer and a faint wash toward the moon.
  float face = 0.05 * smoothstep(-0.4, 0.8, dot(p / u_size, toMoon)) + 0.1 * pool;

  // A bright line runs along the outline: strongest where the edge faces the moon or lies near
  // the pointer, faint on the far side, where the light reaches it through the glass.
  float toward = dot(outward, toMoon);
  float lit = pow(max(toward, 0.0), 1.5);
  float line = 1.0 - smoothstep(0.4, 1.2, abs(depth - 1.0));
  float caught = line * (0.14 + 0.5 * lit + 0.18 * pow(max(-toward, 0.0), 3.0) + 0.5 * spark);

  // Inside the line the rounded edge glows on the lit side and darkens on the far side, which
  // gives the pane its thickness.
  float inner = bend * bend;
  caught += inner * (0.03 + 0.14 * lit + 0.22 * spark);
  float shade = inner * 0.3 * max(-toward, 0.0);

  // The edge splits the light like a prism, from ice blue outside to pink inside. A thin film
  // shifts that split round the outline and with the place on screen.
  float phase = 0.16 * atan(outward.y, outward.x) + dot(here, vec2(0.6, 0.8)) / u_view.y;
  float hue = clamp(0.5 + 0.35 * sin(6.2831853 * phase) + 0.7 * (smoothstep(0.2, 2.2, depth) - 0.5), 0.0, 1.0);
  vec3 tint = mix(u_ink, mix(ICE, PINK, hue), 0.7 * bend);

  vec3 light = u_ink * face + tint * caught;
  float alpha = clamp(max(light.r, max(light.g, light.b)) + shade, 0.0, 1.0);

  // Dither, so the soft pools of light do not band.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = clamp(vec4(light, alpha) + grain / 255.0, 0.0, 1.0) * cover;
}`;

type Pane = {
  context: CanvasRenderingContext2D;
  onScreen: boolean;
  drawn: string;
};

/**
 * One WebGL context draws the light for every pane and copies each result to that pane's own
 * canvas, so the number of glass surfaces is not capped by the browser's limit on contexts.
 * Returns null without WebGL.
 */
function createRig() {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl", {
    antialias: false,
    powerPreference: "low-power",
  });
  const uniform = gl && painter(gl, fragment);
  if (!gl || !uniform) return null;

  const root = getComputedStyle(document.documentElement);
  gl.uniform3f(uniform("u_ink"), ...channels(root.getPropertyValue("--ink")));
  const at = {
    size: uniform("u_size"),
    ratio: uniform("u_ratio"),
    radius: uniform("u_radius"),
    centres: uniform("u_centres"),
    edge: uniform("u_edge"),
    place: uniform("u_place"),
    scale: uniform("u_scale"),
    view: uniform("u_view"),
    pointer: uniform("u_pointer"),
    reach: uniform("u_reach"),
  };

  const panes = new Map<HTMLCanvasElement, Pane>();
  const motion = matchMedia(reducedMotion);
  const pointer = { x: 0, y: 0, reach: 0 };
  const target = { x: 0, y: 0, reach: 0 };
  let frame = 0;

  const paint = (canvas: HTMLCanvasElement, pane: Pane) => {
    const { offsetWidth: width, offsetHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    const { innerWidth, innerHeight } = window;
    const box = canvas.getBoundingClientRect();
    // Under reduced motion every pane is lit as if it sat still in the middle of the screen.
    const still = motion.matches;
    const place = still ? [0, 0] : [box.x + box.width / 2 - innerWidth / 2, box.y + box.height / 2 - innerHeight / 2];
    const style = getComputedStyle(canvas);
    const shares = style.getPropertyValue("--glass-outline").trim();
    const values = [width, height, box.width, box.height, ...place, pointer.x, pointer.y, pointer.reach];
    // A shard can change shape without changing its box, so its outline is part of what was drawn.
    const state = `${values.map((value) => value.toFixed(1)).join(" ")} ${shares}`;
    if (state === pane.drawn) return;
    pane.drawn = state;

    // Where the pointer is over the pane, from -1 to 1 on each axis, easing to 0 as it moves away.
    const over = [
      (pointer.x + innerWidth / 2 - box.x) / box.width,
      (pointer.y + innerHeight / 2 - box.y) / box.height,
    ].map((share) => share * 2 - 1);
    const far = Math.max(...over.map(Math.abs));
    const hold = still ? 0 : pointer.reach * Math.min(Math.max((1.6 - far) / 0.6, 0), 1);
    const [tiltX = 0, tiltY = 0] = over.map((value) => Math.min(Math.max(value, -1), 1) * hold);
    canvas.parentElement?.style.setProperty("--glass-x", tiltX.toFixed(3));
    canvas.parentElement?.style.setProperty("--glass-y", tiltY.toFixed(3));

    const ratio = Math.min(window.devicePixelRatio, MAX_RATIO);
    const bufferWidth = Math.round(width * ratio);
    const bufferHeight = Math.round(height * ratio);
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
    }
    // The shared surface only grows, so panes of different sizes do not reallocate it each frame.
    if (surface.width < bufferWidth) surface.width = bufferWidth;
    if (surface.height < bufferHeight) surface.height = bufferHeight;

    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    const numbers = shares.split(/\s+/).map(Number);
    const outline = numbers.length >= 6 ? numbers : BOX;
    const corners = Array.from(
      { length: Math.min(outline.length / 2, MAX_CORNERS) },
      (_, index): Point => [
        ((outline[index * 2] ?? 0) - 0.5) * width,
        ((outline[index * 2 + 1] ?? 0) - 0.5) * height,
      ],
    );
    const centres = inset(corners, () => radius);
    // Spare slots repeat the last centre, which adds edges of no length.
    const last = centres.at(-1) ?? [0, 0];
    const slots = Array.from({ length: MAX_CORNERS }, (_, index) => centres[index] ?? last);
    gl.viewport(0, 0, bufferWidth, bufferHeight);
    gl.uniform2f(at.size, width, height);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.radius, radius);
    gl.uniform2fv(at.centres, slots.flat());
    gl.uniform1f(at.edge, parseFloat(style.getPropertyValue("--glass-edge")) || 8);
    gl.uniform2f(at.place, place[0] ?? 0, place[1] ?? 0);
    gl.uniform2f(at.scale, box.width / width, box.height / height);
    gl.uniform2f(at.view, innerWidth, innerHeight);
    gl.uniform2f(at.pointer, pointer.x, pointer.y);
    gl.uniform1f(at.reach, still ? 0 : pointer.reach);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // WebGL draws from the bottom left, so the pane is the bottom left corner of the surface.
    pane.context.clearRect(0, 0, bufferWidth, bufferHeight);
    pane.context.drawImage(
      surface,
      0,
      surface.height - bufferHeight,
      bufferWidth,
      bufferHeight,
      0,
      0,
      bufferWidth,
      bufferHeight,
    );
    canvas.dataset.lit = "";
  };

  // Runs while a pane is on screen. A pane repaints only when it moved or the light did.
  const tick = () => {
    frame = 0;
    pointer.x += (target.x - pointer.x) * FOLLOW;
    pointer.y += (target.y - pointer.y) * FOLLOW;
    pointer.reach += (target.reach - pointer.reach) * FOLLOW;
    let onScreen = false;
    for (const [canvas, pane] of panes) {
      if (!pane.onScreen) continue;
      onScreen = true;
      paint(canvas, pane);
    }
    if (onScreen) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    frame ||= requestAnimationFrame(tick);
  };

  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const pane = entry.target instanceof HTMLCanvasElement && panes.get(entry.target);
      if (pane) pane.onScreen = entry.isIntersecting;
    }
    wake();
  });

  // A finger has no resting position, so only a mouse or a pen carries the light.
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      target.x = event.clientX - window.innerWidth / 2;
      target.y = event.clientY - window.innerHeight / 2;
      target.reach = 1;
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    target.reach = 0;
  });

  /** Lights `canvas` until the returned function is called. */
  return (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d");
    if (!context) return;
    panes.set(canvas, { context, onScreen: false, drawn: "" });
    watcher.observe(canvas);
    return () => {
      watcher.unobserve(canvas);
      panes.delete(canvas);
    };
  };
}

let rig: ReturnType<typeof createRig> | undefined;

/**
 * Lights a pane of glass: `canvas` is the `.glass-light` canvas inside a `.glass` surface
 * (globals.css), as a direct child. Returns a function that stops it, or undefined without WebGL.
 *
 * The surface is its box with rounded corners, or the convex polygon in its `--glass-outline`: the
 * corners clockwise, as x and y shares of the box, with at most 8 corners. Both take their corner
 * radius from `border-radius`.
 *
 * A fragment shader draws the surface's rounded edge catching two lights, the moon of the home
 * page sky and the pointer, with a prism fringe and a thin-film tint on the highlights, and a soft
 * pool of light on the face under the pointer. The lights are fixed to the screen, so the
 * highlights slide as the surface moves or the page scrolls.
 *
 * It also sets `--glass-x` and `--glass-y` on the surface: where the pointer is over it, from -1
 * to 1, and 0 once the pointer is away. CSS can use them to tilt the surface toward the pointer.
 *
 * Under reduced motion the light holds still and ignores the pointer. Without JavaScript or
 * WebGL the surface keeps the static rim that `.glass` draws in CSS.
 *
 * This module does not use React. `<GlassLight />` in `src/components/glass.tsx` is the adapter.
 */
export function lightGlass(canvas: HTMLCanvasElement) {
  if (rig === undefined) rig = createRig();
  return rig?.(canvas);
}
