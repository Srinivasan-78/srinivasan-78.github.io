/* The visor dive's pictures (PROMPT.md §10 section 6; v15 "the visor dive
   must feel real"): the glass on the #78 helmet, and the one full-screen
   quad the camera passes through on its way to the wheel. Plain three.js;
   components/gl/VisorDive.tsx mounts it and HeadRig places it.

   Two meshes share one set of uniforms and one picture, pit(): a pit
   straight at night, drawn from nothing but its perspective (rows of
   floodlights, a grandstand, a wet road). That picture is what makes the
   cut work:
   - on the helmet it is the reflection in the visor;
   - as the camera arrives the reflection fills the frame, and opens into
     the view ahead. Same lamps, same vanishing point: nothing changes over.

   The glass (a patch on the helmet, depth-tested, so it turns with it):
   dark tint, fresnel, iridium, dust and scratches that show where light
   falls on them, the tear-off and its posts, the key light passing, and
   the five start lights.

   The quad (no depth, over everything): the rings of the eye port in the
   helmet's own space (gasket, shell, padding, each set back from the
   last, so they really do pass the camera one after another, softer the
   nearer they are), the rush, the breath fog, then the cockpit: the port's
   inner edge, the halo, and the wheel drawn round the DOM display.

   Everything is arithmetic on one noise texture, made once. No render
   targets, no extra passes. Colours are written as they appear (sRGB, not
   tone mapped). */
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  Mesh,
  RepeatWrapping,
  ShaderMaterial,
  Vector3,
  Vector4,
} from "three";
import { HELMET_PAINT } from "./celMaterial";

const V = HELMET_PAINT.visor;
const f = (n: number) => n.toFixed(4);

/** The glass stops at the painted strip: this far up the opening, −1 to 1. */
const STRIP = 0.44;
/** Where the camera aims, helmet units: the middle of the glass. */
export const VISOR_AIM = V.y + ((STRIP - 1) / 2) * V.ry;
/** How deep the camera ends up, helmet units (the visor is at 0.49). */
export const VISOR_IN = 0.1;

/* The visor's surface, fitted to the model: z over x and y. */
const FACE = { z: 0.489, x2: 1.048, x4: 3.18, y1: 0.221, y2: 0.465 };
const faceZ = (x: number, y: number) => {
  const d = y - V.y;
  return FACE.z - FACE.x2 * x * x - FACE.x4 * x ** 4 - FACE.y1 * d - FACE.y2 * d * d;
};

/* ------------------------------------------------------------- noise */

/** Red: dust. Green: hairline scratches. Blue: cloud. Alpha: static. */
let noise: DataTexture | null = null;
function noiseTexture() {
  if (noise) return noise;
  const S = 256;
  let seed = 78;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const px = new Float32Array(S * S * 4);
  const at = (x: number, y: number) => ((y & (S - 1)) * S + (x & (S - 1))) * 4;
  for (let i = 0; i < 420; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.5 + rnd() ** 4 * 1.9;
    const a = 0.25 + rnd() * 0.75;
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(Math.floor(x) + dx - x, Math.floor(y) + dy - y);
        const k = at(Math.floor(x) + dx, Math.floor(y) + dy);
        px[k] = Math.max(px[k], a * Math.max(0, 1 - d / r));
      }
  }
  for (let i = 0; i < 70; i++) {
    let x = rnd() * S;
    let y = rnd() * S;
    /* Wipe marks: mostly across, each with a slight bow. */
    let a = (rnd() - 0.5) * 1.1;
    const bow = (rnd() - 0.5) * 0.02;
    const n = 12 + rnd() * 80;
    const v = 0.2 + rnd() * 0.8;
    for (let j = 0; j < n; j++) {
      const k = at(Math.floor(x), Math.floor(y)) + 1;
      px[k] = Math.max(px[k], v * Math.sin((j / n) * Math.PI));
      x += Math.cos(a);
      y += Math.sin(a);
      a += bow;
    }
  }
  for (const [cells, amp] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]] as const) {
    const g = Float32Array.from({ length: cells * cells }, rnd);
    const v = (x: number, y: number) => g[(y % cells) * cells + (x % cells)];
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * cells;
        const w = (y / S) * cells;
        const i = Math.floor(u);
        const j = Math.floor(w);
        const a = (u - i) ** 2 * (3 - 2 * (u - i));
        const b = (w - j) ** 2 * (3 - 2 * (w - j));
        px[at(x, y) + 2] += amp * ((v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b);
      }
  }
  const out = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i += 4) {
    out[i] = px[i] * 255;
    out[i + 1] = px[i + 1] * 255;
    out[i + 2] = Math.min(255, px[i + 2] * 255);
    out[i + 3] = rnd() * 255;
  }
  const t = new DataTexture(out, S, S);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return (noise = t);
}

/* ------------------------------------------------------------ uniforms */

/** Shared by both meshes; HeadRig writes them each frame. */
export function visorUniforms() {
  return {
    uNoise: { value: noiseTexture() },
    /** The helmet's box on the canvas, device px: left, bottom, width, height. */
    uBox: { value: new Vector4(0, 0, 1, 1) },
    uSweep: { value: -1 },
    uLamps: { value: 0 },
    uClear: { value: 0 },
    uFocus: { value: 0 },
    uTravel: { value: 0 },
    uRush: { value: 0 },
    uFog: { value: 0 },
    uPort: { value: 0 },
    uCockpit: { value: 0 },
    uLand: { value: 0 },
    /** The camera, helmet units. */
    uCam: { value: new Vector3(0, 0.5, 3.4) },
    /** Clip space to a ray in helmet space: across, up, ahead. */
    uRayX: { value: new Vector3() },
    uRayY: { value: new Vector3() },
    uRayZ: { value: new Vector3() },
    /** The pinned stage in clip space: centre, half-size. */
    uStage: { value: new Vector4(0, 0, 1, 1) },
    /** The display, in half-heights of the stage from its centre: centre, half-size. */
    uPanel: { value: new Vector4(0, 0, 0.8, 0.5) },
    uAspect: { value: 1.6 },
  };
}
export type VisorUniforms = ReturnType<typeof visorUniforms>;

/* ------------------------------------------------------------- shaders */

const PIT = /* glsl */ `
uniform sampler2D uNoise;
uniform float uTravel;
uniform float uRush;
uniform float uFocus;
uniform float uLamps;

/* One row of floodlights running away down the straight. q: the view
   direction over its forward part; at: the row's place across and up; w: a
   lamp's half-width; gap: metres between lamps; on: how much of the gap is
   lit. */
float row(vec2 q, vec2 at, float w, float gap, float on, float soft) {
  float R = length(at);
  vec2 n = at / R;
  float a = max(dot(q, n), 0.002);
  float b = abs(q.x * n.y - q.y * n.x);
  float z = R / a;
  float hw = w / z;
  float px = fwidth(b) + 1e-4;
  float e = hw * 0.3 + soft * 0.03 + px;
  float across = (1.0 - smoothstep(hw - e, hw + e, b)) * min(1.0, hw / px + 0.25);
  float u = (z + uTravel) / gap;
  float du = fwidth(u);
  float l = on + (1.0 - on) * 0.86 * uRush;
  float s = abs(fract(u) - 0.5) * 2.0;
  float le = 0.05 + du + soft * 0.3;
  float along = mix(1.0 - smoothstep(l - le, l + le, s), l, smoothstep(0.3, 0.9, du));
  float halo = exp(-pow(b / (hw * 3.2 + 0.015 + soft * 0.05), 2.0)) * 0.22;
  return (across * along + halo * mix(along, l, 0.6)) * exp(-z * 0.045) * step(0.0021, dot(q, n));
}

/* The pit straight at night. */
vec3 pit(vec2 q) {
  float soft = 1.0 - uFocus;
  vec2 s = vec2(abs(q.x), q.y);
  vec3 c = vec3(0.020, 0.021, 0.024);
  c += vec3(0.050, 0.055, 0.064) * exp(-abs(q.y) * 5.0);
  c += vec3(0.20, 0.205, 0.21) * exp(-dot(q, q) * 26.0);
  float up = smoothstep(-0.01, 0.02, q.y);
  /* Floodlights both sides, and the pit wall's smaller ones under them. */
  float l = 1.25 * row(s, vec2(1.5, 1.05), 0.12, 3.4, 0.42, soft);
  l += 0.5 * row(s, vec2(2.7, 0.42), 0.05, 1.5, 0.5, soft);
  c += vec3(1.0, 0.985, 0.955) * l * up;
  /* Gantries across, one every twelve metres. */
  float gz = 1.75 / max(q.y, 0.04);
  float gu = fract((gz + uTravel) / 12.0);
  float gw = fwidth(gz / 12.0);
  float bar = smoothstep(0.03 + gw, 0.0, abs(gu - 0.5)) * (1.0 - smoothstep(0.15, 0.4, gw));
  c += vec3(0.34, 0.345, 0.36) * bar * up * step(s.x * gz, 2.1) * exp(-gz * 0.05);
  /* The grandstand: a wall of small lights. */
  float z = 3.4 / max(s.x, 0.05);
  vec2 g = vec2((z + uTravel) * 1.6, q.y * z * 4.2);
  vec2 cell = floor(g);
  float rnd = fract(sin(dot(cell + step(0.0, q.x) * 7.0, vec2(12.9898, 78.233))) * 43758.5453);
  float spot = 1.0 - smoothstep(0.1, 0.42, length(fract(g) - 0.5));
  float stand = spot * step(0.62, rnd) * rnd * smoothstep(1.0, 2.0, g.y) * (1.0 - smoothstep(7.0, 9.0, g.y));
  c += vec3(0.46, 0.47, 0.49) * stand * exp(-z * 0.16) * (1.0 - smoothstep(0.4, 1.0, fwidth(g.x))) * (1.0 - 0.8 * uRush);
  /* The wet road gives it all back, stretched. */
  vec2 m = vec2(s.x * 1.04, -q.y * 1.15);
  float wet = row(m, vec2(1.5, 1.05), 0.3, 3.4, 0.7, 0.5);
  float road = 1.0 - smoothstep(-0.02, 0.0, q.y);
  c += vec3(0.74, 0.76, 0.8) * wet * 0.17 * road;
  float edge = abs(s.x - 1.15 * -q.y);
  c += vec3(0.32) * road * (1.0 - smoothstep(0.0, 0.03 * -q.y + fwidth(edge) * 1.5, edge)) * smoothstep(0.02, 0.2, -q.y);
  /* The start lights. */
  vec2 k = (q - vec2(0.0, 0.17)) / 0.085;
  float i = clamp(floor(k.x + 0.5), -2.0, 2.0);
  float d = length(vec2(k.x - i, k.y));
  float lit = clamp(uLamps - (i + 2.0), 0.0, 1.0);
  vec2 bx = abs(k) - vec2(2.5, 0.5);
  float pod = 1.0 - smoothstep(0.0, 0.12, max(bx.x, bx.y));
  float gone = smoothstep(0.02, 0.3, uLamps);
  c = mix(c, vec3(0.03), pod * 0.85 * gone);
  c += vec3(1.0, 0.13, 0.10) * lit * (1.0 - smoothstep(0.26, 0.40, d)) + vec3(0.9, 0.06, 0.06) * lit * exp(-d * d * 2.2) * 0.55;
  return c;
}

float egg(vec2 p, vec2 r) {
  p = abs(p) / r;
  return pow(p.x * p.x * p.x + p.y * p.y * p.y, 0.33333);
}
/* The glass: 1 at its edge. The visor's outline below, square-shouldered
   with rounded corners where it meets the strip. */
float lens(vec2 p) {
  vec2 k = abs(vec2(p.x / 0.394, (p.y - ${f(VISOR_AIM)}) / ${f(((STRIP + 1) / 2) * V.ry)}));
  k *= k * k;
  return max(egg(p - vec2(0.0, ${f(V.y)}), vec2(${f(V.rx)}, ${f(V.ry)})), pow(k.x * k.x + k.y * k.y, 0.166667));
}
vec3 faceN(vec2 p) {
  return normalize(vec3(2.096 * p.x + 12.72 * p.x * p.x * p.x, 0.05 + 1.15 * (p.y - ${f(V.y)}), 1.0));
}
vec2 mirror(vec3 R) {
  return R.xy / (0.5 + max(R.z, 0.0)) * 1.5;
}
/* Iridium: steel blue face on, through violet to gold as it turns away. */
vec3 film(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c = mix(vec3(0.93, 0.66, 0.34), vec3(0.62, 0.38, 0.72), smoothstep(0.0, 0.42, t));
  return mix(c, vec3(0.36, 0.56, 0.86), smoothstep(0.38, 0.85, t));
}`;

/** The look of the glass over a reflection already in hand. */
const GLASS = /* glsl */ `
uniform vec4 uBox;
uniform float uSweep;
float keyAt() {
  return (gl_FragCoord.x - uBox.x) / uBox.z + 0.22 * ((gl_FragCoord.y - uBox.y) / uBox.w - 0.5) - uSweep;
}
vec3 glass(vec3 P, vec3 N, vec3 E, vec3 env) {
  float nv = clamp(dot(N, E), 0.0, 1.0);
  float edge = pow(1.0 - nv, 3.0);
  vec3 n = texture2D(uNoise, P.xy * 2.3 + 0.31).rgb;
  vec3 ir = film(nv * 1.1 - 0.28 + (n.b - 0.5) * 0.3 - (P.y - ${f(VISOR_AIM)}) * 0.9);
  vec3 c = vec3(0.010, 0.012, 0.016) + env * mix(vec3(1.0), ir * 1.5, 0.4) * mix(0.82, 1.15, edge);
  /* The sheen: the film's own colour, strongest where the plate turns away, and the sky's light down its brow. */
  float brow = smoothstep(-0.10, 0.16, P.y - ${f(VISOR_AIM)});
  c += ir * (0.016 + 0.30 * edge + 0.085 * brow * brow);
  /* The key light crossing: a tall softbox with a hard leading edge. */
  float x = keyAt() + N.x * 0.07;
  float key = smoothstep(-0.085, -0.03, x) * (1.0 - smoothstep(0.0, 0.006, x)) + 0.4 * exp(-pow((x + 0.15) / 0.02, 2.0));
  c += vec3(0.9, 0.93, 1.0) * key * 0.55;
  /* Dust and wipe marks, where there is light to show them. */
  float lum = dot(c, vec3(0.3, 0.6, 0.1));
  vec2 fine = texture2D(uNoise, P.xy * 4.7).rg;
  c += (n.r * 0.5 + fine.r * 0.4) * (0.018 + 0.34 * lum + 0.2 * key);
  c += (n.g * 0.6 + fine.g * 0.5) * (0.014 + 0.4 * lum + 0.35 * key);
  return c;
}`;

const PATCH_VERT = /* glsl */ `
varying vec3 vP;
varying vec3 vE;
uniform vec3 uCam;
void main() {
  vP = position;
  vE = uCam - position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const PATCH_FRAG = /* glsl */ `
varying vec3 vP;
varying vec3 vE;
${PIT}
${GLASS}
void main() {
  vec3 N = faceN(vP.xy);
  vec3 E = normalize(vE);
  float r = lens(vP.xy);
  vec3 c = glass(vP, N, E, pit(mirror(reflect(-E, N))));
  float w = fwidth(r);
  /* The edge of the plate: a dark seam, and the light its bevel catches. */
  float lip = smoothstep(0.018 + w, 0.0, abs(r - 0.965)) * (0.35 + 0.65 * smoothstep(-0.4, 0.6, N.y - N.x * 0.5));
  c += vec3(0.30, 0.32, 0.35) * lip * 0.55;
  c = mix(c, vec3(0.012), smoothstep(0.975 - w, 0.985 + w, r));
  /* The tear-off: its film's edge, a post at each end, the pull tab. */
  vec2 t = vP.xy - vec2(0.0, 0.448);
  float sheet = egg(t, vec2(0.362, 0.118));
  float sw = fwidth(sheet);
  c += vec3(0.5, 0.52, 0.55) * smoothstep(sw * 1.4, 0.0, abs(sheet - 1.0)) * 0.13;
  c += vec3(0.02) * step(sheet, 1.0);
  vec2 post = vec2(abs(t.x) - 0.352, t.y);
  float pd = length(post * vec2(0.55, 1.0));
  float pw = fwidth(pd);
  c = mix(c, vec3(0.05) + 0.22 * smoothstep(-0.006, 0.008, post.y), 1.0 - smoothstep(0.0095 - pw, 0.0095 + pw, pd));
  vec2 tab = abs(vec2(t.x - 0.318, t.y - 0.004)) - vec2(0.040, 0.0185);
  float td = length(max(tab, 0.0)) + min(max(tab.x, tab.y), 0.0) - 0.006;
  float aw = fwidth(td);
  float ta = 1.0 - smoothstep(-aw, aw, td);
  c = mix(c, c * 1.15 + vec3(0.055, 0.058, 0.062), ta);
  c += vec3(0.4) * smoothstep(aw * 1.6, 0.0, abs(td)) * 0.22 * step(0.28, t.x);
  float a = 1.0 - smoothstep(0.995 - w, 0.995 + w, r);
  gl_FragColor = vec4(c, a);
}`;

const QUAD_VERT = /* glsl */ `
uniform vec4 uStage;
uniform vec3 uRayX;
uniform vec3 uRayY;
uniform vec3 uRayZ;
varying vec2 vS;
varying vec3 vRay;
void main() {
  vS = position.xy;
  vec2 c = uStage.xy + position.xy * uStage.zw;
  vRay = uRayX * c.x + uRayY * c.y + uRayZ;
  gl_Position = vec4(c, 0.0, 1.0);
}`;

const QUAD_FRAG = /* glsl */ `
varying vec2 vS;
varying vec3 vRay;
uniform vec3 uCam;
uniform float uClear;
uniform float uFog;
uniform float uPort;
uniform float uCockpit;
uniform float uLand;
uniform float uAspect;
uniform vec4 uPanel;
${PIT}
${GLASS}

/* The ray's distance to the visor's surface, set back into the helmet. */
float meet(float back) {
  float y = uCam.y - ${f(V.y)};
  float a = 1.5 * vRay.x * vRay.x + 0.465 * vRay.y * vRay.y;
  float b = vRay.z + 3.0 * uCam.x * vRay.x + 0.221 * vRay.y + 0.93 * y * vRay.y;
  float c = uCam.z - ${f(FACE.z)} + back + 1.5 * uCam.x * uCam.x + 0.221 * y + 0.465 * y * y;
  float k = b * b - 4.0 * a * c;
  /* 0: already through it. -1: the ray goes by outside. */
  return c <= 0.0 ? 0.0 : k < 0.0 || b >= 0.0 ? -1.0 : 2.0 * c / (-b + sqrt(k));
}
/* One ring of the port: x how far past its hole (under 1 is the hole), y
   how soft it is from here, z 1 while it is still ahead. */
vec3 ring(float back, vec2 hole) {
  float t = meet(back);
  if (t <= 0.0) return vec3(0.0);
  vec3 P = uCam + vRay * t;
  float s = egg(P.xy - vec2(0.0, ${f(VISOR_AIM)}), hole);
  float d = max(uCam.z - P.z, 0.01);
  return vec3(s, clamp(0.028 / d, 0.004, 0.34), 1.0);
}
float hash(float n) {
  return fract(sin(n * 78.233) * 43758.5453);
}
/* Lights drawn out into lines from the vanishing point. */
float lines(float turn, float far, float cells, float seed) {
  float u = turn * cells;
  float id = floor(u);
  float h = hash(id + seed);
  float t = fract(far * 0.42 + h * 9.0 - uTravel * (0.035 + 0.03 * hash(id + seed + 31.0)));
  float tail = smoothstep(0.0, 0.55, t) * (1.0 - smoothstep(0.62, 0.7, t));
  float thin = 1.0 - smoothstep(0.04, 0.10 + 0.22 * h * h, abs(u - id - 0.5));
  return tail * thin * step(0.52, hash(id + seed + 7.0)) * (0.35 + 0.65 * h);
}
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float meld(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

void main() {
  vec2 p = vec2(vS.x * uAspect, vS.y);
  float rad = length(p);
  vec4 n = texture2D(uNoise, vS * vec2(uAspect, 1.0) * 0.42 + 0.5);

  /* What the camera is looking at: the reflection, then the view. The
     view's horizon rises as we drop onto the wheel. */
  float t0 = meet(0.0);
  vec3 P = uCam + vRay * max(t0, 0.0);
  vec3 N = faceN(P.xy);
  vec3 E = normalize(-vRay);
  vec2 view = (p - vec2(0.0, 0.56 * uLand)) * mix(0.62, 0.98, uRush) * (1.0 - 0.12 * uLand);
  vec2 q = t0 > 0.0 ? mix(mirror(reflect(-E, N)), view, smoothstep(0.1, 1.0, uClear)) : view;
  vec3 world = pit(q);

  /* The rush: light drawn out from the vanishing point, split at the edges. */
  if (uRush > 0.002) {
    float turn = atan(q.y, q.x) * 0.159155;
    float out1 = length(q);
    float far = log(out1 + 0.02);
    float split = 0.05 * uRush;
    vec3 st = vec3(lines(turn, far - split, 96.0, 1.0), lines(turn, far, 96.0, 1.0), lines(turn, far + split, 96.0, 1.0));
    st += vec3(0.8, 0.9, 1.0) * lines(turn, far, 230.0, 3.0) * 0.6;
    world += st * uRush * smoothstep(0.10, 0.75, out1) * 0.9;
  }

  /* Looking in: the port's rings round the view, under the glass. */
  vec3 c = world;
  float inside = 1.0;
  if (uCam.z > 0.2) {
    vec3 cheek = ring(0.235, vec2(0.338, 0.117));
    vec3 pad = ring(0.150, vec2(0.350, 0.125));
    vec3 wall = ring(0.070, vec2(0.368, 0.136));
    vec3 gasket = ring(0.020, vec2(0.377, 0.142));
    vec3 plate = ring(0.0, vec2(0.393, 0.1505));
    float turn = atan(p.y, p.x);
    /* Lamps going by light the lips from ahead, top first. */
    float lamp = 0.55 + 0.45 * sin(uTravel * 0.8 + turn * 2.0);
    float above = 0.25 + 0.75 * smoothstep(-0.6, 0.9, p.y / max(rad, 0.05));
    float knit = texture2D(uNoise, vec2(turn * 2.4, pad.x * 2.2)).a - 0.5;
    if (cheek.z > 0.0) {
      float w = max(cheek.x - 1.0, 0.0) / 0.34;
      vec3 foam = vec3(0.034, 0.034, 0.037) + vec3(0.12) * exp(-w * 8.0) * above * lamp;
      c = mix(c, foam, smoothstep(1.0 - cheek.y, 1.0 + cheek.y, cheek.x));
    }
    if (pad.z > 0.0) {
      /* A padded roll: rounded, knitted, stitched. */
      float w = max(pad.x - 1.0, 0.0) / 0.34;
      float round1 = sin(clamp(w, 0.0, 1.0) * 3.14159);
      vec3 cloth = vec3(0.045, 0.046, 0.050) + vec3(0.085, 0.087, 0.092) * round1 * above;
      cloth *= 1.0 + 0.5 * knit * (1.0 - smoothstep(0.0, 0.12, pad.y));
      cloth += vec3(0.30, 0.31, 0.33) * exp(-w * 9.0) * above * lamp;
      cloth += 0.10 * smoothstep(0.03 + pad.y, 0.0, abs(w - 0.62)) * step(0.3, fract(turn * 20.0)) * above;
      c = mix(c, cloth, smoothstep(1.0 - pad.y, 1.0 + pad.y, pad.x));
    }
    if (wall.z > 0.0) {
      /* The shell's cut edge: carbon under lacquer. */
      float w = max(wall.x - 1.0, 0.0) / 0.12;
      vec3 shell = vec3(0.020, 0.021, 0.024) + vec3(0.16, 0.165, 0.175) * exp(-w * 4.0) * above * (0.4 + 0.6 * lamp);
      c = mix(c, shell, smoothstep(1.0 - wall.y, 1.0 + wall.y, wall.x));
    }
    if (gasket.z > 0.0) {
      /* The rubber seal: black, with one wet line of light round it. */
      float w = (gasket.x - 1.0) / 0.075;
      float line = exp(-pow((w - 0.4) / (0.2 + gasket.y * 4.0), 2.0)) / (1.0 + gasket.y * 9.0);
      vec3 rubber = vec3(0.012) + vec3(0.62, 0.64, 0.68) * line * above * (0.4 + 0.6 * lamp);
      c = mix(c, rubber, smoothstep(1.0 - gasket.y, 1.0 + gasket.y, gasket.x));
    }
    /* The glass over it all, clearing from the middle out. */
    float r = t0 > 0.0 ? lens(P.xy) : 0.0;
    float open = smoothstep(0.0, 0.5, uClear * 1.5 - r);
    vec3 plateC = glass(P, N, E, world);
    c = mix(plateC, c + plateC * 0.10 * (1.0 - uClear), open);
    /* The plate's own thickness, catching the light in three colours. */
    if (plate.z > 0.0) {
      vec3 at3 = abs(vec3(plate.x) - 1.0 - vec3(-0.012, 0.0, 0.012)) / (0.010 + plate.y * 0.5);
      c += exp(-at3 * at3) * vec3(0.55, 0.6, 0.66) * above * uClear / (1.0 + plate.y * 7.0);
    }
    float w = fwidth(r) + 0.001;
    inside = t0 < 0.0 ? 0.0 : t0 > 0.0 ? 1.0 - smoothstep(0.975 - w, 0.975 + w, r) : 1.0;
    inside *= smoothstep(0.0, 0.12, uClear);
  }

  /* Breath on the inside of the glass: it blooms low, and clears inwards. */
  if (uFog > 0.002) {
    float bloom = exp(-(p.x * p.x * 0.5 + (p.y + 0.42) * (p.y + 0.42) * 1.0));
    float wet = texture2D(uNoise, vS * vec2(uAspect, 1.0) * 1.3).b - 0.5;
    float f = smoothstep(1.05 - uFog, 1.55 - uFog, bloom + (n.b - 0.5) * 0.28 + wet * 0.12);
    float bead = texture2D(uNoise, vS * vec2(uAspect, 1.0) * 2.6).r;
    c = mix(c, vec3(0.27, 0.28, 0.295) + world * 0.4, f * 0.6) + vec3(0.12) * bead * f;
  }

  /* The cockpit: the halo out of focus overhead, then the wheel. */
  if (uCockpit > 0.002) {
    vec2 h = vec2(p.x, p.y + 0.30 * (1.0 - uLand) - 0.5 * (1.0 - uCockpit));
    float arch = abs(length(vec2(h.x / 2.3, (h.y - 0.10) / 0.70)) - 1.0) * 0.70 - 0.040 + 2.0 * smoothstep(0.3, -0.1, h.y);
    float post = box(h - vec2(0.0, 0.0), vec2(0.020 + 0.022 * clamp(0.8 - h.y, 0.0, 1.6), 0.78), 0.02);
    float halo = meld(arch, post, 0.06);
    float ha = (1.0 - smoothstep(-0.016, 0.020, halo)) * uCockpit;
    float lit = smoothstep(-0.040, 0.0, arch) * smoothstep(0.30, 0.75, h.y);
    vec3 carbon = vec3(0.022, 0.022, 0.025) + vec3(0.13, 0.135, 0.145) * lit * (0.6 + 0.4 * sin(uTravel * 0.9 + p.x * 3.0));
    c = mix(c, carbon, ha);
    /* The eyes drop to the display: what is round it dims. */
    c *= 1.0 - 0.5 * uLand * smoothstep(0.6, -0.1, p.y);

    float show = smoothstep(0.0, 0.2, uLand);
    vec2 u = (p - uPanel.xy) / uPanel.w;
    float A = uPanel.z / uPanel.w;
    vec2 m = vec2(abs(u.x), u.y);
    float body = box(u - vec2(0.0, -0.13), vec2(A + 0.17, 1.27), 0.22);
    vec2 gp = vec2(m.x - (A + 0.33) - 0.07 * (m.y + 0.1) * (m.y + 0.1), m.y - 0.02);
    float grip = box(gp, vec2(0.165, 0.90), 0.165);
    float wheel = meld(body, grip, 0.14);
    float ww = fwidth(u.y) * 1.2;
    float wa = (1.0 - smoothstep(-ww, ww, wheel)) * show;
    c *= 1.0 - 0.7 * exp(-max(wheel, 0.0) * 3.0) * show;
    if (wa > 0.0) {
      /* Form from the outline: rounded over the last tenth, lit from ahead. */
      vec2 up2 = vec2(0.0, 0.02);
      float over = meld(box(u + up2 - vec2(0.0, -0.13), vec2(A + 0.17, 1.27), 0.22), box(gp + up2, vec2(0.165, 0.90), 0.165), 0.14);
      float face = clamp((over - wheel) / 0.02, -1.0, 1.0);
      float bevel = smoothstep(-0.11, -0.01, wheel);
      vec2 cloth2 = u * 30.0;
      float weave = mod(floor(cloth2.x) + floor(cloth2.y), 2.0);
      vec3 w3 = vec3(0.047, 0.048, 0.052) + 0.010 * weave + 0.018 * u.y;
      float isGrip = smoothstep(A + 0.185, A + 0.20, m.x);
      w3 = mix(w3, vec3(0.036, 0.036, 0.039) + 0.012 * smoothstep(0.25, 0.45, abs(fract(u.y * 17.0) - 0.5)), isGrip);
      w3 += vec3(0.07) * isGrip * smoothstep(0.02, 0.0, abs(gp.x + 0.02)) * step(0.5, fract(u.y * 24.0));
      w3 += vec3(0.40, 0.41, 0.43) * bevel * max(face, 0.0);
      w3 *= 1.0 - 0.6 * bevel * max(-face, 0.0);
      /* The display's own frame. */
      float bez = box(u, vec2(A + 0.018, 1.018), 0.11);
      w3 = mix(w3, vec3(0.012), 1.0 - smoothstep(0.0, 0.02, bez));
      w3 += vec3(0.18) * smoothstep(ww * 1.5, 0.0, abs(bez - 0.026)) * (0.4 + 0.6 * smoothstep(-1.0, 1.0, u.y));
      /* Buttons either side of it. */
      vec2 b1 = vec2(m.x - (A + 0.10), abs(abs(u.y + 0.02) - 0.40) - 0.19);
      float bd = length(b1);
      w3 = mix(w3, vec3(0.02), 1.0 - smoothstep(0.066, 0.066 + ww, bd));
      w3 = mix(w3, vec3(0.13) + vec3(0.12) * smoothstep(-0.05, 0.05, b1.y), 1.0 - smoothstep(0.047, 0.047 + ww, bd));
      /* Three rotaries under it. */
      vec2 rr = vec2(u.x - clamp(floor(u.x / 0.56 + 0.5), -1.0, 1.0) * 0.56, u.y + 1.205);
      float rd = length(rr);
      float ra = atan(rr.y, rr.x);
      w3 += vec3(0.28) * smoothstep(0.35, 0.2, abs(fract(ra * 2.2282) - 0.5)) * smoothstep(0.008, 0.0, abs(rd - 0.142));
      float knurl = 0.112 + 0.005 * cos(ra * 20.0);
      w3 = mix(w3, vec3(0.085) + vec3(0.08) * smoothstep(-0.1, 0.1, rr.y), 1.0 - smoothstep(knurl - ww, knurl + ww, rd));
      w3 = mix(w3, vec3(0.045), 1.0 - smoothstep(0.074, 0.074 + ww, rd));
      w3 += vec3(0.75) * (1.0 - smoothstep(0.009, 0.009 + ww, abs(rr.x + rr.y * 0.4))) * step(rd, 0.104) * step(0.02, rr.y);
      c = mix(c, w3, wa);
    }
  }

  /* The port's inner edge, round the view from inside. */
  if (uPort > 0.002) {
    float s = egg(vec2(vS.x, vS.y + 0.02), mix(vec2(1.7), vec2(1.09, 1.13), uPort));
    float lip = exp(-pow((s - 0.93) / 0.045, 2.0));
    c = mix(c, vec3(0.016, 0.016, 0.018), smoothstep(0.84, 1.03, s) * 0.97);
    c += vec3(0.075) * lip * (0.2 + 0.8 * smoothstep(-0.5, 0.8, vS.y));
  }

  c *= 1.0 - 0.45 * uRush * smoothstep(0.55, 1.5, rad);
  /* No banding in the dark, and no seam into the page below. */
  c += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 160.0;
  float foot = mix(1.0, smoothstep(-1.0, -0.78, vS.y), uPort);
  gl_FragColor = vec4(c, inside * foot);
}`;

/** A painted helmet with the lights off: the livery a tenth as bright, the
    pit's lights in its lacquer, and an edge of light from above and behind.
    Wraps the material it is given; its shader is otherwise its own. */
export function unlit<M extends Material>(material: M, uniforms: VisorUniforms): M {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${key()}-s78unlit`;
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    const { uNoise, uTravel, uRush, uFocus, uLamps } = uniforms;
    Object.assign(shader.uniforms, { uNoise, uTravel, uRush, uFocus, uLamps });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vDarkN;\nvarying vec3 vDarkE;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvDarkN = normalMatrix * normal;\nvDarkE = -mvPosition.xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDarkN;\nvarying vec3 vDarkE;\n${PIT}`)
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        {
          vec3 N = normalize(vDarkN);
          vec3 E = normalize(vDarkE);
          float rim = 1.0 - max(dot(N, E), 0.0);
          float over = smoothstep(-0.35, 0.9, N.y);
          vec3 dark = pow(gl_FragColor.rgb, vec3(0.8)) * 0.115;
          dark += pit(mirror(reflect(-E, N))) * (0.05 + 0.5 * rim * rim * rim);
          dark += vec3(0.30, 0.315, 0.34) * smoothstep(0.5, 1.0, rim) * (0.12 + 0.88 * over);
          gl_FragColor.rgb = dark;
        }`,
      );
  };
  return material;
}

/* --------------------------------------------------------------- build */

/** The glass: a patch of the visor's surface, a hair proud of the shell. */
function patchGeometry() {
  const X = 44;
  const Y = 22;
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= Y; j++) {
    const v = -1 + ((STRIP + 1) * j) / Y;
    const half = V.rx * Math.cbrt(Math.max(0, 1 - Math.abs(v) ** 3));
    for (let i = 0; i <= X; i++) {
      const x = V.x + half * ((2 * i) / X - 1);
      const y = V.y + v * V.ry;
      const r = Math.cbrt((Math.abs(x - V.x) / V.rx) ** 3 + Math.abs(v) ** 3);
      pos.push(x, y, faceZ(x, y) + 0.014 - 0.01 * r ** 6);
      if (i < X && j < Y) {
        const a = j * (X + 1) + i;
        index.push(a, a + 1, a + X + 2, a, a + X + 2, a + X + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  return g;
}

export function buildVisor(uniforms: VisorUniforms) {
  const glass = new Mesh(
    patchGeometry(),
    new ShaderMaterial({ uniforms, vertexShader: PATCH_VERT, fragmentShader: PATCH_FRAG, transparent: true, depthWrite: false, toneMapped: false }),
  );
  glass.renderOrder = 2;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const quad = new Mesh(
    g,
    new ShaderMaterial({ uniforms, vertexShader: QUAD_VERT, fragmentShader: QUAD_FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  quad.renderOrder = 10;
  quad.frustumCulled = false;
  return { glass, quad };
}
export type Visor = ReturnType<typeof buildVisor>;

/** The noise stays: the next rig (a change of 3D tier) uses it again. */
export function disposeVisor(v: Visor) {
  for (const m of [v.glass, v.quad]) {
    m.geometry.dispose();
    m.material.dispose();
  }
}
