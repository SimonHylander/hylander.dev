"use client";

import { useEffect, useRef } from "react";

const reducedMotion = "(prefers-reduced-motion: reduce)";

/** Most pixels the shader draws per frame. Up to this, it renders at the device's pixel density. */
const PIXEL_BUDGET = 1_400_000;
/** Clouds move slowly, so 30 frames a second is enough. */
const FRAME_MS = 1000 / 30;

const vertex = /* glsl */ `
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;

uniform vec2 u_view;    // canvas size in CSS px
uniform float u_ratio;  // buffer px per CSS px
uniform float u_unit;   // CSS px per noise unit
uniform float u_time;   // seconds
uniform float u_rise;   // CSS px the clouds have risen with the scroll
uniform float u_gain;   // 0..1 cloud strength
uniform vec3 u_sky;
uniform vec3 u_shade;
uniform vec3 u_lit;

// Moonlight from the upper left, slightly in front.
const vec3 LIGHT = vec3(-0.55, 0.65, 0.52);

// A repeatable random point in 0..1 for each grid cell.
vec2 scatter(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453123);
}

vec2 slope(vec2 p) {
  return 2.0 * scatter(p) - 1.0;
}

// Gradient noise, about -0.7..0.7.
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(slope(i), f), dot(slope(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(slope(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(slope(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// How much cloud a spot can hold: broad drifting masses, raised toward a bank that builds toward
// the bottom right of the screen and stays clear at the top. The bank rises less on a narrow
// screen, where the content spans the full width.
float room(vec2 p) {
  vec2 uv = vec2(p.x, p.y) * u_unit / u_view + vec2(0.0, u_rise / u_view.y);
  float lift = 0.3 * min(u_view.x / u_view.y, 1.7);
  float bank = smoothstep(0.05, 0.95, 0.86 - uv.y + lift * smoothstep(0.35, 1.0, uv.x));
  return 0.6 * noise(p * 0.5 + vec2(u_time * 0.004, 0.0)) + mix(-0.75, 0.45, bank);
}

// The clouds are puffs: domes seen from the front, flat at the rim so overlapping puffs meet in
// soft creases. For one pixel these track:
float outline = -1.0;    // the largest (radius - distance) over all puffs: > 0 inside a cloud
vec2 incline = vec2(0.0); // how steeply the cloud surface rises, summed over the sizes of puff

// One size of puff, one per grid cell, each centred on a point that circles slowly in its cell.
// A puff grows where its centre has room between from and to, so clouds form and dissolve as
// whole puffs. Overlapping puffs blend through a smooth maximum.
void puffs(vec2 p, vec2 drift, float cell, float radius, float t, float from, float to, float weight) {
  vec2 g = (p + drift) / cell;
  vec2 i = floor(g);
  vec2 f = fract(g);
  float k = 2.5 / radius;
  float sum = 1.0;
  vec2 rise = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 n = vec2(float(x), float(y));
      vec2 seed = scatter(i + n);
      vec2 centre = n + 0.5 + 0.34 * sin(t + 6.2831853 * seed);
      float fade = smoothstep(from, to, room((i + centre) * cell - drift));
      float r = radius * (0.65 + 0.35 * seed.y) * fade + 0.0001;
      vec2 offset = (f - centre) * cell;
      float d2 = dot(offset, offset);
      outline = max(outline, r - sqrt(d2));
      float inner = max(1.0 - d2 / (r * r), 0.0);
      float edge = sqrt(inner);
      float e = exp(k * r * inner * edge);
      sum += e - 1.0;
      rise -= e * 3.0 * edge / r * offset;
    }
  }
  incline += weight * rise / sum;
}

// Small round bumps: 1 at their centres, falling toward the creases between them, round at the top. Carving the
// creases into every edge gives the cauliflower outline of cumulus.
float bumps(vec2 p, float cell, float t) {
  vec2 i = floor(p / cell);
  vec2 f = fract(p / cell);
  float best = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 n = vec2(float(x), float(y));
      vec2 centre = n + 0.5 + 0.34 * sin(t + 6.2831853 * scatter(i + n + 19.0));
      vec2 offset = (f - centre) / 0.75;
      best = max(best, 1.0 - dot(offset, offset));
    }
  }
  return best;
}

void main() {
  vec2 px = gl_FragCoord.xy / u_ratio;
  float fromTop = u_view.y - px.y;
  vec2 p = vec2(px.x, px.y - u_rise) / u_unit;
  float t = u_time;
  // One buffer pixel, in noise units.
  float pixel = 1.0 / (u_unit * u_ratio);

  // Large puffs fill the core and medium ones form the lobes along its edge. Small bumps scallop
  // every outline.
  vec2 drift = vec2(t * 0.008, 0.0);
  puffs(p, drift, 0.5, 0.38, t * 0.011, 0.1, 0.3, 1.0);
  puffs(p, drift + vec2(3.1, 1.7), 0.27, 0.22, t * 0.016, -0.02, 0.14, 0.55);
  // Deep in the bank the cloud is solid, so gaps between puffs open only near its edges.
  outline = max(outline, 0.6 * (room(p) - 0.25));
  // The carve also hides a new puff until it is a few pixels across.
  float scalloped = outline - 0.012 - 0.045 * (1.0 - bumps(p + drift + vec2(7.3, 5.9), 0.1, t * 0.024));
  float cover = smoothstep(-pixel, pixel, scalloped) * smoothstep(0.0, 90.0, fromTop);

  // The surface is lit by the moon: bright where it faces the light, dark on the far side of each
  // puff and in the creases between them.
  vec3 normal = normalize(vec3(-1.2 * incline, 1.0));
  float light = smoothstep(-0.2, 1.0, dot(normal, normalize(LIGHT)));

  // Shadow is between plum and plum 2, the brightest cloud is plum 3, so hairlines and muted text
  // stay clear of it.
  vec3 body = mix(mix(u_sky, u_shade, 0.5), u_lit, light);
  vec3 color = mix(u_sky, body, cover * u_gain);

  // Dither, so the dark steps do not band. None on clear sky, which stays the exact page color.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color += (grain - 0.5) / 255.0 * step(0.001, cover);

  gl_FragColor = vec4(color, 1.0);
}`;

/** Resolves a CSS color to 0..1 sRGB channels by painting one pixel with it. */
function channels(color: string) {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return [0, 0, 0] as const;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255] as const;
}

function compile(gl: WebGLRenderingContext, type: GLenum, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * The home page sky: a bank of night cumulus drifting behind the content, drawn by a fragment
 * shader in the plum tokens. It is clear at the top, at full strength behind the hero and the
 * contact footer, and fainter behind the sections between. Under reduced motion the clouds hold
 * still. Without JavaScript or WebGL the page keeps its flat plum background.
 *
 * The canvas starts below the top bar and keeps the default alpha channel. Chrome cuts a
 * bar-sized hole in a WebGL canvas that the sticky bar overlaps.
 */
export function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!canvas || !gl) return;

    const program = gl.createProgram();
    const shaders = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)];
    for (const shader of shaders) if (shader) gl.attachShader(program, shader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    // One triangle that covers the canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const token = (name: string) => channels(getComputedStyle(canvas).getPropertyValue(name));
    gl.uniform3f(uniform("u_sky"), ...token("--plum"));
    gl.uniform3f(uniform("u_shade"), ...token("--plum-2"));
    gl.uniform3f(uniform("u_lit"), ...token("--plum-3"));
    const view = uniform("u_view");
    const ratio = uniform("u_ratio");
    const unit = uniform("u_unit");
    const time = uniform("u_time");
    const rise = uniform("u_rise");
    const gain = uniform("u_gain");

    const motion = matchMedia(reducedMotion);
    let seconds = 0;
    let last = 0;
    let drawn = "";

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < FRAME_MS) return;
      if (!motion.matches) seconds += Math.min((now - last) / 1000, 0.1);
      last = now;

      const { clientWidth: width, clientHeight: height } = canvas;
      const { scrollY } = window;
      const state = `${seconds} ${width} ${height} ${scrollY}`;
      if (state === drawn || width === 0 || height === 0) return;
      drawn = state;

      const scale = Math.min(window.devicePixelRatio, Math.sqrt(PIXEL_BUDGET / (width * height)));
      const bufferWidth = Math.round(width * scale);
      const bufferHeight = Math.round(height * scale);
      if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
        canvas.width = bufferWidth;
        canvas.height = bufferHeight;
        gl.viewport(0, 0, bufferWidth, bufferHeight);
      }

      // Full strength at the hero and the contact footer, 60% behind the sections between.
      const fromHero = scrollY / height;
      const fromFooter = (document.documentElement.scrollHeight - window.innerHeight - scrollY) / height;
      const strength = 0.6 + 0.4 * Math.max(1 - Math.min(fromHero, 1), 0.8 * (1 - Math.min(fromFooter, 1)));

      gl.uniform2f(view, width, height);
      gl.uniform1f(ratio, bufferWidth / width);
      gl.uniform1f(unit, Math.min(Math.max(Math.min(width, height) * 0.62, 280), 760));
      gl.uniform1f(time, seconds);
      // The sky is far away: it rises a tenth as fast as the page, and not at all under reduced motion.
      gl.uniform1f(rise, motion.matches ? 0 : scrollY * 0.1);
      gl.uniform1f(gain, strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = requestAnimationFrame(draw);
    canvas.style.opacity = "1";
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed top-16 left-0 -z-10 h-[calc(100lvh-4rem)] w-full opacity-0 transition-opacity duration-[1200ms] ease-out print:hidden"
    />
  );
}
