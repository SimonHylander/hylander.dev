import { fracturePolygon, type CrackSegment, type FractureShape, type ShatterPiece } from "./glass-fracture";
import type { Point } from "./polygon";
import { channels } from "./shader";

const MAX_RATIO = 2;
const CAMERA_Z = 920;
const THICKNESS = 6;
const DEFAULT_CRACK_MS = 220;
const DEFAULT_ACTION_MS = 600;
const DEFAULT_DURATION_MS = 1850;

const vertexShader = /* glsl */ `
attribute vec3 a_pos;
attribute vec3 a_normal;
attribute float a_edge;
attribute float a_kind;

uniform vec2 u_view;
uniform float u_camera;
uniform vec3 u_center;
uniform mat3 u_rot;

varying vec3 v_normal;
varying vec3 v_world;
varying float v_edge;
varying float v_kind;

void main() {
  // Convert screen-down local coordinates into right-handed 3D space (y up) for rotation,
  // then project back to screen pixels so z = 0 aligns 1:1 with the DOM pane.
  vec3 local = vec3(a_pos.x, -a_pos.y, a_pos.z);
  vec3 rotated = u_rot * local;
  vec3 world = vec3(u_center.x + rotated.x, u_center.y - rotated.y, u_center.z + rotated.z);

  float persp = u_camera / max(u_camera - world.z, 80.0);
  vec2 projected = (world.xy - 0.5 * u_view) * persp;
  vec2 ndc = vec2(projected.x / (0.5 * u_view.x), -projected.y / (0.5 * u_view.y));
  float depth = clamp(-world.z / 1200.0, -0.95, 0.95);

  gl_Position = vec4(ndc, depth, 1.0);
  v_normal = normalize(u_rot * vec3(a_normal.x, -a_normal.y, a_normal.z));
  v_world = world;
  v_edge = a_edge;
  v_kind = a_kind;
}
`;

const fragmentShader = /* glsl */ `
precision highp float;

uniform vec3 u_plum3;
uniform vec3 u_ink;
uniform vec3 u_lilac;
uniform float u_alpha;
uniform float u_flash;

varying vec3 v_normal;
varying vec3 v_world;
varying float v_edge;
varying float v_kind;

// Same prism endpoints as glass-light.ts so shattered shards match the intact glass.
const vec3 ICE = vec3(0.56, 0.78, 1.0);
const vec3 PINK = vec3(1.0, 0.68, 0.9);

void main() {
  vec3 N = normalize(v_normal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = vec3(0.0, 0.0, 1.0);
  // Moonlight from upper left, matching sky.tsx and glass-light.ts.
  vec3 L = normalize(vec3(-0.46, 0.68, 0.57));
  vec3 H = normalize(L + V);

  float ndv = abs(dot(N, V));
  float fresnel = pow(1.0 - ndv, 2.3);
  float lit = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, H), 0.0), 34.0);
  float sheen = pow(max(dot(N, H), 0.0), 6.0);

  float phase = 0.22 * atan(N.y, N.x) + (v_world.x * 0.0012 + v_world.y * 0.0018);
  vec3 prism = mix(ICE, PINK, 0.5 + 0.5 * sin(6.2831853 * phase));

  vec3 color;
  float alpha;

  if (v_kind < 0.5) {
    // Flat smoked-glass face with outer rim highlight and tumbling moonlight glints.
    float rim = smoothstep(0.74, 1.0, v_edge);
    vec3 rimTint = mix(u_ink, prism, 0.65);
    vec3 base = mix(u_plum3, u_ink, 0.08 + 0.14 * lit);
    color = base
      + rimTint * (rim * (0.24 + 0.32 * lit))
      + mix(u_ink, prism, 0.5) * (fresnel * 0.42 + sheen * 0.18 + spec * 0.95)
      + mix(u_lilac, ICE, 0.45) * (u_flash * (0.35 + 0.55 * rim));
    alpha = clamp(0.68 + rim * 0.22 + fresnel * 0.2 + spec * 0.28 + u_flash * 0.2, 0.0, 1.0);
  } else {
    // Extruded sheared glass wall: bright refractive facet along the fracture thickness.
    float cutBoost = v_kind < 1.5 ? 1.0 : 0.72;
    vec3 wallTint = mix(u_lilac, prism, 0.62);
    color = mix(u_plum3, wallTint, 0.52 + 0.35 * lit) * cutBoost
      + u_ink * (spec * 0.9 + 0.18 * lit)
      + ICE * (u_flash * 0.45);
    alpha = clamp((0.82 + 0.18 * lit) * cutBoost, 0.0, 1.0);
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha * u_alpha);
}
`;

type Body = {
  offset: number;
  count: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
};

type Splinter = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  color: string;
};

/** Builds a column-major 3x3 Euler rotation matrix (YXZ) for WebGL `uniformMatrix3fv`. */
function rotationMatrix(rx: number, ry: number, rz: number): Float32Array {
  const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
  const [cy, sy] = [Math.cos(ry), Math.sin(ry)];
  const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
  return new Float32Array([
    cy * cz + sy * sx * sz,
    cx * sz,
    -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz,
    cx * cz,
    sy * sz + cy * sx * cz,
    sy * cx,
    -sx,
    cy * cx,
  ]);
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
  return shader;
}

/** Packs all extruded 3D shard meshes into one interleaved VBO (8 floats per vertex). */
function buildGeometry(pieces: readonly ShatterPiece[]) {
  const verts: number[] = [];
  const ranges: { offset: number; count: number }[] = [];
  const halfT = THICKNESS / 2;

  const push = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    edge: number,
    kind: number,
  ) => {
    verts.push(x, y, z, nx, ny, nz, edge, kind);
  };

  for (const piece of pieces) {
    const start = verts.length / 8;
    const { local, fractured } = piece;
    const n = local.length;

    // Front face (z = +halfT, CCW in NDC).
    for (let i = 0; i < n; i++) {
      const a = local[i]!;
      const b = local[(i + 1) % n]!;
      push(0, 0, halfT, 0, 0, 1, 0, 0);
      push(b[0], b[1], halfT, 0, 0, 1, 1, 0);
      push(a[0], a[1], halfT, 0, 0, 1, 1, 0);
    }

    // Back face (z = -halfT, outward normal -Z).
    for (let i = 0; i < n; i++) {
      const a = local[i]!;
      const b = local[(i + 1) % n]!;
      push(0, 0, -halfT, 0, 0, -1, 0, 0);
      push(a[0], a[1], -halfT, 0, 0, -1, 1, 0);
      push(b[0], b[1], -halfT, 0, 0, -1, 1, 0);
    }

    // Extruded glass walls around every edge.
    for (let i = 0; i < n; i++) {
      const a = local[i]!;
      const b = local[(i + 1) % n]!;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const len = Math.hypot(dx, dy) || 1;
      // Outward screen-space normal for clockwise polygon with y pointing down.
      const [nx, ny] = [dy / len, -dx / len];
      const kind = fractured[i] ? 1 : 2;
      push(a[0], a[1], halfT, nx, ny, 0, 1, kind);
      push(b[0], b[1], halfT, nx, ny, 0, 1, kind);
      push(a[0], a[1], -halfT, nx, ny, 0, 1, kind);

      push(b[0], b[1], halfT, nx, ny, 0, 1, kind);
      push(b[0], b[1], -halfT, nx, ny, 0, 1, kind);
      push(a[0], a[1], -halfT, nx, ny, 0, 1, kind);
    }

    ranges.push({ offset: start, count: verts.length / 8 - start });
  }

  return { data: new Float32Array(verts), ranges };
}

function drawCracks(
  ctx: CanvasRenderingContext2D,
  outer: readonly Point[],
  cracks: readonly CrackSegment[],
  impact: Point,
  progress: number,
  fade: number,
  longBuild = false,
) {
  ctx.save();
  if (outer.length >= 3) {
    ctx.beginPath();
    ctx.moveTo(outer[0]![0], outer[0]![1]);
    for (let i = 1; i < outer.length; i++) ctx.lineTo(outer[i]![0], outer[i]![1]);
    ctx.closePath();
    ctx.clip();
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Impact star flash at the click coordinate, plus rising internal tension glow during long builds.
  const flash = Math.max(0, 1 - progress * (longBuild ? 3.2 : 1.4)) * fade;
  const tension = longBuild ? Math.pow(progress, 2.2) * 0.45 * fade : 0;
  if (flash > 0.01 || tension > 0.01) {
    const radius = longBuild ? 58 + progress * 24 : 44;
    const grad = ctx.createRadialGradient(impact[0], impact[1], 0, impact[0], impact[1], radius);
    grad.addColorStop(0, `rgba(232, 224, 255, ${(0.55 * flash + 0.35 * tension).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(196, 174, 255, ${(0.22 * flash + 0.18 * tension).toFixed(3)})`);
    grad.addColorStop(1, "rgba(196, 174, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(impact[0], impact[1], radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const seg of cracks) {
    if (progress <= seg.start) continue;
    const t = Math.min(1, (progress - seg.start) / Math.max(0.01, seg.end - seg.start));
    const tx = seg.from[0] + (seg.to[0] - seg.from[0]) * t;
    const ty = seg.from[1] + (seg.to[1] - seg.from[1]) * t;
    const boost = longBuild ? 1 + progress * 0.45 : 1;

    // Outer ice/lilac refractive halo.
    ctx.beginPath();
    ctx.moveTo(seg.from[0], seg.from[1]);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = seg.primary
      ? `rgba(182, 206, 255, ${(Math.min(0.95, 0.58 * boost) * fade).toFixed(3)})`
      : `rgba(216, 186, 255, ${(Math.min(0.85, 0.34 * boost) * fade).toFixed(3)})`;
    ctx.lineWidth = (seg.primary ? 3.4 : 2) * (longBuild ? 1 + progress * 0.25 : 1);
    ctx.stroke();

    // Crisp bright fracture core.
    ctx.strokeStyle = seg.primary
      ? `rgba(244, 240, 255, ${(0.96 * fade).toFixed(3)})`
      : `rgba(235, 226, 255, ${(Math.min(0.95, 0.68 * boost) * fade).toFixed(3)})`;
    ctx.lineWidth = seg.primary ? 1.35 : 0.85;
    ctx.stroke();

    // Small crisp prism spark right at the advancing fracture tip during slow builds.
    if (longBuild && t > 0.05 && t < 0.98) {
      ctx.fillStyle = `rgba(246, 240, 255, ${(0.85 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, seg.primary ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export type ShatterOptions = {
  /** Convex polygon corners of the intact glass shard in screen CSS px, clockwise. */
  corners: readonly Point[];
  /** Corner radius in CSS px. */
  radiusPx: number;
  /** Click impact point in screen CSS px. */
  impact: Point;
  /** Layout shape for balancing the jagged fracture seeds. */
  shape?: FractureShape;
  /** Duration of the cracking phase before the glass breaks apart, in ms. */
  crackMs?: number;
  /** Delay from click until `onScroll` (or navigation) triggers, in ms. */
  actionMs?: number;
  /** Total duration until shards finish dissolving and the overlay cleans up, in ms. */
  durationMs?: number;
  /** Called right as the crack completes and the DOM shard should hide behind the flying 3D pieces. */
  onBreak: () => void;
  /** Called once the shards have visibly broken apart, to scroll or navigate. */
  onScroll: () => void;
  /** Called after all shards dissolve and the overlay has been cleaned up. */
  onComplete: () => void;
};

/**
 * Plays a two-stage glass shatter over the viewport: a prismatic jagged crack races from the click
 * point across the pane, then extruded 3D glass fragments split apart along the cleavage, tumble
 * under moonlight, and dissolve. Returns a cancel function, or null without WebGL.
 */
export function shatterGlass({
  corners,
  radiusPx,
  impact,
  shape = "wedge",
  crackMs = DEFAULT_CRACK_MS,
  actionMs = DEFAULT_ACTION_MS,
  durationMs = DEFAULT_DURATION_MS,
  onBreak,
  onScroll,
  onComplete,
}: ShatterOptions) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);

  const overlay = document.createElement("div");
  overlay.setAttribute("aria-hidden", "true");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "50",
    pointerEvents: "none",
    overflow: "hidden",
  });

  const glCanvas = document.createElement("canvas");
  const fxCanvas = document.createElement("canvas");
  for (const canvas of [glCanvas, fxCanvas]) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
    overlay.append(canvas);
  }

  const gl = glCanvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
  const fx = fxCanvas.getContext("2d");
  if (!gl || !fx) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const seed = Math.abs(Math.round(impact[0] * 73 + impact[1] * 139)) || 42;
  const { outer, pieces, cracks, normal, tangent } = fracturePolygon(corners, radiusPx, impact, seed, shape);
  if (pieces.length === 0) return null;

  const { data, ranges } = buildGeometry(pieces);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

  gl.useProgram(program);
  const stride = 8 * Float32Array.BYTES_PER_ELEMENT;
  const bindAttr = (name: string, size: number, offsetFloats: number) => {
    const loc = gl.getAttribLocation(program, name);
    if (loc < 0) return;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offsetFloats * Float32Array.BYTES_PER_ELEMENT);
  };
  bindAttr("a_pos", 3, 0);
  bindAttr("a_normal", 3, 3);
  bindAttr("a_edge", 1, 6);
  bindAttr("a_kind", 1, 7);

  const root = getComputedStyle(document.documentElement);
  const [plum3, ink, lilac] = [
    channels(root.getPropertyValue("--plum-3")),
    channels(root.getPropertyValue("--ink")),
    channels(root.getPropertyValue("--lilac")),
  ];
  gl.uniform2f(gl.getUniformLocation(program, "u_view"), width, height);
  gl.uniform1f(gl.getUniformLocation(program, "u_camera"), CAMERA_Z);
  gl.uniform3f(gl.getUniformLocation(program, "u_plum3"), ...plum3);
  gl.uniform3f(gl.getUniformLocation(program, "u_ink"), ...ink);
  gl.uniform3f(gl.getUniformLocation(program, "u_lilac"), ...lilac);

  const uCenter = gl.getUniformLocation(program, "u_center");
  const uRot = gl.getUniformLocation(program, "u_rot");
  const uAlpha = gl.getUniformLocation(program, "u_alpha");
  const uFlash = gl.getUniformLocation(program, "u_flash");

  gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.CULL_FACE);

  const maxArea = Math.max(...pieces.map((p) => p.area), 1);
  const bodies: Body[] = pieces.map((piece, index) => {
    const range = ranges[index]!;
    const dx = piece.center[0] - impact[0];
    const dy = piece.center[1] - impact[1];
    const dist = Math.hypot(dx, dy) || 1;
    // Normalized lightness (small splinters fly and tumble faster than heavy outer plates).
    const lightness = 1 - Math.sqrt(piece.area / maxArea) * 0.65;
    const cleavage = (105 + lightness * 75) * piece.side;
    const shear = (22 + lightness * 35) * piece.side;
    const radial = (45 + (95 / (1 + dist / 140))) * lightness;
    const jitter = ((index * 37) % 11) / 10 - 0.5;

    return {
      offset: range.offset,
      count: range.count,
      x: piece.center[0],
      y: piece.center[1],
      z: 0,
      vx: normal[0] * cleavage + tangent[0] * shear + (dx / dist) * radial,
      vy: normal[1] * cleavage + tangent[1] * shear + (dy / dist) * radial - 18 * lightness,
      vz: (piece.side * 40 + jitter * 85) * (0.6 + lightness * 0.6),
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: (-piece.side * 0.95 + jitter * 1.45) * (0.7 + lightness * 1.05),
      vry: (piece.side * 1.25 + jitter * 1.6) * (0.7 + lightness * 1.05),
      vrz: (piece.side * 0.68 + jitter * 1.1) * (0.6 + lightness),
    };
  });

  // Shimmering micro-splinters launched along the primary fracture seam.
  const primaryCracks = cracks.filter((c) => c.primary);
  const splinters: Splinter[] = Array.from({ length: 18 }, (_, index) => {
    const seg = primaryCracks[index % Math.max(1, primaryCracks.length)] ?? cracks[0];
    const t = ((index * 29) % 100) / 100;
    const x = seg ? seg.from[0] + (seg.to[0] - seg.from[0]) * t : impact[0];
    const y = seg ? seg.from[1] + (seg.to[1] - seg.from[1]) * t : impact[1];
    const side = index % 2 === 0 ? 1 : -1;
    const spread = ((index * 19) % 11) / 10 - 0.5;
    const speed = 135 + ((index * 53) % 110);
    return {
      x,
      y,
      vx: normal[0] * side * speed + tangent[0] * spread * 90,
      vy: normal[1] * side * speed + tangent[1] * spread * 90 - 28,
      angle: spread * Math.PI,
      spin: side * (3.6 + (index % 5) * 1.1),
      size: 2.2 + (index % 3) * 1.4,
      color: index % 3 === 0 ? "rgba(182, 214, 255," : index % 3 === 1 ? "rgba(222, 182, 255," : "rgba(242, 236, 255,",
    };
  });

  document.body.append(overlay);
  const started = performance.now();
  let last = started;
  let broke = false;
  let scrolled = false;
  let finished = false;
  let frame = 0;

  const cleanup = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    overlay.remove();
    onComplete();
  };

  const longBuild = crackMs >= 600;

  const tick = (now: number) => {
    const elapsed = now - started;
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;

    fx.setTransform(ratio, 0, 0, ratio, 0, 0);
    fx.clearRect(0, 0, width, height);

    if (!scrolled && elapsed >= actionMs) {
      scrolled = true;
      onScroll();
    }

    if (elapsed < crackMs) {
      const linear = Math.min(1, elapsed / (crackMs * (longBuild ? 0.94 : 0.85)));
      // For long builds, step the crack wave through brief tension pauses so it spider-webs in bursts.
      const progress = longBuild
        ? Math.min(1, linear + 0.045 * Math.sin(linear * Math.PI * 6) * (1 - linear * 0.4))
        : linear;
      drawCracks(fx, outer, cracks, impact, Math.max(0, progress), 1, longBuild);
      frame = requestAnimationFrame(tick);
      return;
    }

    if (!broke) {
      broke = true;
      onBreak();
    }

    const flyTime = elapsed - crackMs;
    const flyDuration = Math.max(1, durationMs - crackMs);
    const t = Math.min(1, flyTime / flyDuration);
    // Smooth exponential ease-out fade after the shards have visibly separated.
    const alpha = t < 0.55 ? 1 : Math.pow(1 - (t - 0.55) / 0.45, 1.8);
    const flash = Math.max(0, 1 - flyTime / 300);

    // Quick crack afterglow fading out right after separation.
    if (flyTime < 160) {
      drawCracks(fx, outer, cracks, impact, 1, 1 - flyTime / 160, longBuild);
    }

    // Step and draw micro-splinters.
    const drag = Math.exp(-0.85 * dt);
    for (const s of splinters) {
      s.vx *= drag;
      s.vy = s.vy * drag + 280 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      const glint = 0.55 + 0.45 * Math.abs(Math.sin(s.angle * 1.5));
      fx.save();
      fx.translate(s.x, s.y);
      fx.rotate(s.angle);
      fx.fillStyle = `${s.color} ${(alpha * glint * 0.9).toFixed(3)})`;
      fx.beginPath();
      fx.moveTo(0, -s.size * 1.4);
      fx.lineTo(s.size * 0.75, 0);
      fx.lineTo(0, s.size * 1.4);
      fx.lineTo(-s.size * 0.75, 0);
      fx.closePath();
      fx.fill();
      fx.restore();
    }

    // Step rigid-body physics for the 3D shards.
    const bodyDrag = Math.exp(-0.65 * dt);
    for (const body of bodies) {
      body.vx *= bodyDrag;
      body.vy = body.vy * bodyDrag + 250 * dt;
      body.vz *= bodyDrag;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.z += body.vz * dt;
      body.rx += body.vrx * dt;
      body.ry += body.vry * dt;
      body.rz += body.vrz * dt;
    }

    // Sort back-to-front so translucent glass stacks cleanly with back-then-front face passes.
    const ordered = [...bodies].sort((a, b) => a.z - b.z);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uAlpha, alpha);
    gl.uniform1f(uFlash, flash);

    for (const body of ordered) {
      gl.uniform3f(uCenter, body.x, body.y, body.z);
      gl.uniformMatrix3fv(uRot, false, rotationMatrix(body.rx, body.ry, body.rz));
      gl.cullFace(gl.FRONT);
      gl.drawArrays(gl.TRIANGLES, body.offset, body.count);
      gl.cullFace(gl.BACK);
      gl.drawArrays(gl.TRIANGLES, body.offset, body.count);
    }

    if (elapsed >= durationMs) {
      cleanup();
    } else {
      frame = requestAnimationFrame(tick);
    }
  };

  frame = requestAnimationFrame(tick);
  return cleanup;
}
