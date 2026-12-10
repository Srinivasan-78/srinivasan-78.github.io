import {
  BackSide,
  Color,
  DataTexture,
  type Material,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type Texture,
} from "three";
import { MIDDLE } from "./helmetForm";
import { CAP, type HelmetPaint, JOIN, WALL } from "./liveryChart";

/* The helmet's cel look (PROMPT.md §13, "Helmet look"; v15: full colour):
   one look for every helmet on the site, to match the clip.
   - celHelmet: a painted, lacquered shell. Flat colour, hard shadow bands
     and hard highlights, all in the shader: no lights, no reflections, no
     environment map.
   - celOutline: the ink. The same mesh drawn again, back faces only,
     pushed out along its normals by the line width.
   - toonRamp: three hard bands, for the lit parts inside the helmet
     (interior.ts). */

/** The clip's ink line, as a fraction of the head frame's height: 2.78 px
    on the 1,000 px desktop hold frame, measured by scripts/helmet-svg.ts
    (2.6 px in the 900 px phone frame). Tied to the head's size, so the
    helmet's line matches the drawing's at every viewport. */
export const INK = { colour: "#0F0F10", ofFrameHeight: 2.78 / 1000 } as const;

let ramp: DataTexture | null = null;
/** Shadow, mid, highlight: three hard bands. */
export function toonRamp(): DataTexture {
  if (ramp) return ramp;
  ramp = new DataTexture(new Uint8Array([90, 170, 255]), 3, 1, RedFormat);
  ramp.minFilter = NearestFilter;
  ramp.magFilter = NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
}

/** One uniform for every outline material: the line width in view units.
    Set by the rig each frame from INK and its scale. */
export const outlineUniform = { value: 0.005 };

/** The ink outline (inverted hull): the mesh again, back faces only,
    pushed out by uInk. Pass it through the same reveal mask.
    - The push follows a smoothed normal: the mesh normal blended with the
      shell's fitted ellipsoid. On the scan's noisy normals
      the hull poked through the surface in concave spots (the crown, the
      vents), leaving small ragged ink marks; the smoothed hull stays
      outside. Along the silhouette the two normals agree, so the line's
      weight is unchanged.
    - The hull is drawn a little further from the camera (along the view
      ray, so its screen position and the line's width do not change): a
      fold of the hull that still lies just in front of the shell loses the
      depth test and stays hidden, while the silhouette, with nothing
      behind it, is untouched.
    `smooth` and `depth` are for the helmet shell; another mesh (the
    interior) passes 0 for both. */
export function celOutline({
  smooth = 0.6,
  depth = 2,
  colour = INK.colour,
}: { smooth?: number; depth?: number; colour?: string } = {}): Material {
  /* Not tone mapped: the line is the token's colour exactly. */
  const m = new MeshBasicMaterial({ color: new Color(colour), side: BackSide, toneMapped: colour === INK.colour });
  m.customProgramCacheKey = () => `s78-ink-${smooth}-${depth}-${colour}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uInk = outlineUniform;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uInk;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          vec3 s78e = (position - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3);
          transformed += normalize(mix(normalize(normal), normalize(s78e), ${smooth.toFixed(3)})) * uInk;
        }`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        mvPosition.xyz += normalize(mvPosition.xyz) * (uInk * ${depth.toFixed(3)} * length(modelViewMatrix[0].xyz));
        gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  return m;
}

/* The helmet's painted look, in one material for both meshes. The model's
   UVs are a scan atlas, so everything is placed from the helmet-space
   position (lib/hero/helmetModel.ts bakes it in, 1 unit tall):
   - the livery, from two canvases painted by lib/hero/liveryKit.ts: the
     wall (longitude and latitude, right round the shell) and the cap (the
     crown from above). It covers the whole shell, so the helmet can turn
     all the way round;
   - the visor: a rounded shape on the front with smooth edges, its tint,
     one reflected horizon and two hard glints, under a painted strip. The
     visor mesh from the prep script follows the texture's triangle edges
     and looks ragged, so it is not used for the boundary;
   - the gloss: a cel lacquer, shaped by which way the surface faces
     (right is right, up is up, 1 is the silhouette): two hard shadow
     bands, two hard highlights and a pearl flip at the edges. Every edge
     is a circle's, so it is smooth at any size. It is unlit and not tone
     mapped, so a livery's colours reach the screen as they were mixed. */
export const HELMET_PAINT = {
  /** Visor centre and half-size, helmet units; exponent of its superellipse. */
  visor: { x: 0, y: 0.4975, rx: 0.4, ry: 0.21, power: 3 },
} as const;

/** A painted livery: its two charts and the shader's share of it. */
export type HelmetLivery = { wall: Texture; cap: Texture; paint: HelmetPaint };

/** Unlit, so it has no toon ramp: `gradientMap` is never set. */
export type HelmetMaterial = MeshBasicMaterial & { gradientMap?: Texture | null };

export function celHelmet(livery: HelmetLivery, paint: Partial<HelmetPaint> = {}): HelmetMaterial {
  const look = { ...livery.paint, ...paint };
  const m: HelmetMaterial = new MeshBasicMaterial({ toneMapped: false });
  m.customProgramCacheKey = () => "s78-helmet";
  const V = HELMET_PAINT.visor;
  const f = (n: number) => n.toFixed(4);
  /* In order: the livery (longitude and latitude from the middle; `u` has
     two phases of the same wrap and takes the one with no jump here); the
     rubber round the bottom edge and the closed neck; the gloss (shade from
     the shell's own form, highlights from the plain egg inside it, so they
     stay whole); then the visor below its strip, with a dark seam. The
     glass reflects the view, so its horizon and glints slide over it as
     the helmet turns. */
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uWall: { value: livery.wall },
      uCap: { value: livery.cap },
      uVisor: { value: new Color(look.visor[0]) },
      uVisor2: { value: new Color(look.visor[1]) },
      uFlip: { value: new Color(look.flip) },
      uTrim: { value: new Color(look.trim ?? "#0b0b0c") },
      uSheen: { value: look.sheen ?? 0.6 },
      uStrip: { value: look.strip ?? 1 },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;\nvarying vec3 vForm;\nvarying vec3 vEgg;\nvarying vec3 vEye;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vHelm = position;
        vForm = normalMatrix * normal;
        vEgg = normalMatrix * normalize(position - vec3(${MIDDLE.map(f).join(", ")}));
        vEye = -mvPosition.xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vHelm;
        varying vec3 vForm;
        varying vec3 vEgg;
        varying vec3 vEye;
        uniform sampler2D uWall;
        uniform sampler2D uCap;
        uniform vec3 uVisor;
        uniform vec3 uVisor2;
        uniform vec3 uFlip;
        uniform vec3 uTrim;
        uniform float uSheen;
        uniform float uStrip;
        float s78edge(float d) { float w = max(fwidth(d), 1e-5); return smoothstep(-w, w, d); }`,
      )
      .replace(
        "#include <map_fragment>",
        `{
          vec3 d = normalize(vHelm - vec3(${MIDDLE.map(f).join(", ")}));
          float lat = degrees(asin(clamp(d.y, -1.0, 1.0)));
          float turn = atan(d.x, d.z) / 6.2831853;
          float other = fract(turn) - 0.5;
          float u = fwidth(turn) <= fwidth(other) + 1e-4 ? turn + 0.5 : other + 1.0;
          vec3 wall = texture2D(uWall, vec2(u, (lat - ${f(WALL.bottom)}) / ${f(WALL.top - WALL.bottom)})).rgb;
          vec2 flat2 = d.xz / max(length(d.xz), 1e-4) * (90.0 - lat) / ${f(2 * CAP)};
          vec3 col = mix(wall, texture2D(uCap, vec2(0.5 + flat2.x, 0.5 - flat2.y)).rgb, smoothstep(${f(JOIN - 0.4)}, ${f(JOIN + 0.4)}, lat));
          float hem = vHelm.y - 0.21 * (0.45 - vHelm.z);
          float shell = s78edge(hem - 0.034);
          col = mix(uTrim, col, shell);
          vec3 eye = normalize(vEye);
          vec3 form = normalize(vForm);
          vec3 N = normalize(mix(form, normalize(vEgg), 0.3));
          vec3 H = normalize(mix(form, normalize(vEgg), 0.88));
          vec3 gx = normalize(vec3(eye.z, 0.0, -eye.x));
          vec3 gy = cross(eye, gx);
          vec2 p = vec2(dot(gx, N), dot(gy, N));
          vec2 h = vec2(dot(gx, H), dot(gy, H));
          float lit = 1.02 + 0.05 * p.x + 0.19 * p.y;
          lit = mix(lit, 0.69, s78edge(length(p - vec2(0.16, 0.3)) - 0.98));
          lit = mix(lit, 0.47, s78edge(length(p - vec2(0.22, 0.46)) - 1.0));
          float side = s78edge(length(p - vec2(0.2, 0.0)) - 1.06);
          float shine = max(
            s78edge(min(0.89 - length(h), 1.586 - length(h - vec2(1.104, 2.166)))),
            s78edge(min(0.965 - length(h), length(h + vec2(0.371, 0.385)) - 1.47)));
          float bright = max(col.r, max(col.g, col.b));
          float rim = 1.0 - clamp(dot(eye, N), 0.0, 1.0);
          col *= lit;
          col += shell * uFlip * uSheen * (smoothstep(0.25, 1.0, rim) * 0.5 + side * 0.5) * (1.0 - bright) * mix(0.35, 1.0, smoothstep(0.0, 0.12, bright));
          vec2 q = vec2((vHelm.x - ${f(V.x)}) / ${f(V.rx)}, (vHelm.y - ${f(V.y)}) / ${f(V.ry)});
          float r = pow(pow(abs(q.x), ${f(V.power)}) + pow(abs(q.y), ${f(V.power)}), ${f(1 / V.power)});
          float front = smoothstep(0.0, 0.1, vHelm.z);
          float inside = s78edge(1.0 - r) * front;
          float strip = s78edge(q.y - uStrip);
          col = mix(col, vec3(1.0), shine * 0.86 * (1.0 - inside));
          float seam = s78edge(0.022 - abs(r - 1.0)) * front;
          vec3 glass = mix(uVisor, uVisor2, 0.1 * smoothstep(0.35, -0.75, h.y));
          glass = mix(glass, uVisor2, 0.2 * s78edge(-0.02 - 0.22 * h.x * h.x - h.y) * smoothstep(-0.85, 0.0, h.y));
          glass += uVisor2 * smoothstep(0.62, 1.0, length(h)) * 0.35;
          float slash = h.x - h.y * 0.55;
          glass += vec3(0.75, 0.88, 1.0) * (s78edge(0.085 - abs(slash + 0.36)) + s78edge(0.018 - abs(slash + 0.21))) * (0.08 + 0.16 * smoothstep(-0.5, 0.5, h.y));
          col = mix(col, glass, inside * (1.0 - strip));
          col = mix(col, vec3(0.0015), max(seam, inside * s78edge(0.03 - abs(q.y - uStrip)) * step(uStrip, 0.99)));
          diffuseColor.rgb = col;
        }`,
      );
  };
  return m;
}

/** The site's hairline, --line (off-white at 14 %), composited over the
    graphite page (#0F0F10): the deep dive's rim and outline colour. */
export const LINE = "#2f2f30";
