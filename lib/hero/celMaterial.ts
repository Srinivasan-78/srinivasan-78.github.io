import {
  BackSide,
  CanvasTexture,
  Color,
  DataTexture,
  type Material,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type Texture,
} from "three";
import { CAP, type HelmetPaint, JOIN, WALL } from "./liveryKit";

/* The helmet's cel look (PROMPT.md §13, "Helmet look"): one look for every
   helmet on the site, to match the clip.
   - MeshToonMaterial with a 3-band gradient map (shadow, mid, highlight)
     and hard steps: NearestFilter, no interpolation between bands.
   - An inverted-hull ink outline: the same mesh drawn again, back faces
     only, pushed out along its normals by the line width.
   - The visor: a flat dark tint with one hard highlight band.
   - No PBR reflections, no environment map. */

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

export function celShell(colour: string, map?: Texture | null) {
  return new MeshToonMaterial({ color: new Color(colour), map: map ?? null, gradientMap: toonRamp() });
}

/** The visor: flat and dark; the toon ramp gives its single hard highlight. */
export function celVisor(colour = "#0F0F10") {
  return new MeshToonMaterial({ color: new Color(colour), gradientMap: toonRamp() });
}

/** A dark toon body with a cel rim light: one stepped fresnel band in a
    lighter graphite along the silhouette edge, so a near-black shape on a
    near-black page still reads (the deep dive's silhouette helmet).
    The scan mesh's normals are noisy, and a fresnel on them breaks the band
    into brush strokes. So the rim uses a smoothed normal: the mesh normal
    blended with the normal of an ellipsoid fitted to the shell (helmet
    space: 1 unit tall, origin at the chin, the GLB's positions are in those
    units), and the step is a short smoothstep, never narrower than a pixel
    (fwidth), so its edge is clean at every size. */
export function celRim(colour: string, rim = "#3e3e42", width = 0.66) {
  const m = new MeshToonMaterial({ color: new Color(colour), gradientMap: toonRamp() });
  m.customProgramCacheKey = () => `s78-rim2-${rim}-${width}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: new Color(rim) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRimN;")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        {
          vec3 s78e = (position - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3);
          vRimN = normalize(normalMatrix * normalize(mix(normalize(objectNormal), normalize(s78e), 0.6)));
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;\nvarying vec3 vRimN;")
      .replace(
        "#include <opaque_fragment>",
        `{
          float s78f = 1.0 - abs(dot(normalize(vRimN), normalize(vViewPosition)));
          float s78a = max(fwidth(s78f), 0.03);
          outgoingLight = mix(outgoingLight, uRim, smoothstep(${width.toFixed(3)} - s78a, ${width.toFixed(3)} + s78a, s78f));
        }
        #include <opaque_fragment>`,
      );
  };
  return m;
}

/** One uniform for every outline material: the line width in view units.
    Set by the rig each frame from INK and its scale. */
export const outlineUniform = { value: 0.005 };

/** The ink outline (inverted hull): the mesh again, back faces only,
    pushed out by uInk. Pass it through the same reveal mask.
    - The push follows a smoothed normal: the mesh normal blended with the
      shell's fitted ellipsoid (as celRim does). On the scan's noisy normals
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
   - the gloss: a cel "lacquer" looked up by the surface's facing (a
     matcap, glossMap below): hard shadow bands, hard highlights and a
     pearl flip at the edges. It is unlit and not tone mapped, so a
     livery's colours reach the screen as they were mixed. */
export const HELMET_PAINT = {
  /** Visor centre and half-size, helmet units; exponent of its superellipse. */
  visor: { x: 0, y: 0.4975, rx: 0.4, ry: 0.21, power: 3 },
  /** The shell's middle: directions from here place the paint. */
  middle: [0, 0.5, -0.03],
} as const;

/** A painted livery: its two charts and the shader's share of it. */
export type HelmetLivery = { wall: Texture; cap: Texture; paint: HelmetPaint };

let gloss: CanvasTexture | null = null;
/** The lacquer, drawn once as a disc of facing directions (right is right,
    up is up, the rim is the silhouette). Red: highlights. Green: shade,
    half is unchanged. Blue: the light along the edge. */
function glossMap() {
  if (gloss) return gloss;
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) throw new Error("helmet: no 2D context");
  x.setTransform(S / 2, 0, 0, -S / 2, S / 2, S / 2);
  const g = x.createLinearGradient(0.3, 1, -0.2, -1);
  g.addColorStop(0, "#009c00");
  g.addColorStop(0.45, "#008200");
  g.addColorStop(1, "#006a00");
  x.fillStyle = g;
  x.fillRect(-1, -1, 2, 2);
  /* Two shadow bands: what the disc leaves when it slides to the light. */
  const crescent = (dx: number, dy: number, r: number, green: string) => {
    x.beginPath();
    x.rect(-1, -1, 2, 2);
    x.arc(dx, dy, r, 0, Math.PI * 2);
    x.fillStyle = green;
    x.fill("evenodd");
  };
  crescent(0.16, 0.3, 0.98, "#004e00");
  crescent(0.22, 0.46, 1.0, "#003600");
  x.globalCompositeOperation = "lighter";
  /* Highlights: crescents that run to a point at both ends. */
  const A = Math.PI / 180;
  const crest = (r: number, w: number, a0: number, a1: number) => {
    const m = ((a0 + a1) / 2) * A;
    const k = (r - w) / Math.cos(((a1 - a0) / 4) * A) ** 2;
    x.beginPath();
    x.arc(0, 0, r, a0 * A, a1 * A);
    x.quadraticCurveTo(Math.cos(m) * k, Math.sin(m) * k, Math.cos(a0 * A) * r, Math.sin(a0 * A) * r);
    x.fillStyle = "#f00";
    x.fill();
  };
  crest(0.85, 0.08, 30, 66);
  crest(0.95, 0.035, 24, 82);
  /* The light along the far edge. */
  x.beginPath();
  x.arc(0, 0, 1, 112 * A, 248 * A);
  x.arc(0.07, 0, 0.93, 248 * A, 112 * A, true);
  x.fillStyle = "#00f";
  x.fill();
  gloss = new CanvasTexture(c);
  return gloss;
}

/** Unlit, so it has no toon ramp: `gradientMap` is never set. */
export type HelmetMaterial = MeshBasicMaterial & { gradientMap?: Texture | null };

export function celHelmet(livery: HelmetLivery, paint: Partial<HelmetPaint> = {}): HelmetMaterial {
  const look = { ...livery.paint, ...paint };
  const m: HelmetMaterial = new MeshBasicMaterial({ toneMapped: false });
  m.customProgramCacheKey = () => "s78-helmet";
  const P = HELMET_PAINT;
  const V = P.visor;
  const f = (n: number) => n.toFixed(4);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uWall: { value: livery.wall },
      uCap: { value: livery.cap },
      uGloss: { value: glossMap() },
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
        vEgg = normalMatrix * normalize((position - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3));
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
        uniform sampler2D uGloss;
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
          /* The livery: longitude and latitude seen from the middle. */
          vec3 d = normalize(vHelm - vec3(${P.middle.map(f).join(", ")}));
          float lat = degrees(asin(clamp(d.y, -1.0, 1.0)));
          float turn = atan(d.x, d.z) / 6.2831853;
          /* Two phases of the same wrap: take the one with no jump here. */
          float other = fract(turn) - 0.5;
          float u = fwidth(turn) <= fwidth(other) + 1e-4 ? turn + 0.5 : other + 1.0;
          vec3 wall = texture2D(uWall, vec2(u, (lat - ${f(WALL.bottom)}) / ${f(WALL.top - WALL.bottom)})).rgb;
          vec2 flat2 = d.xz / max(length(d.xz), 1e-4) * (90.0 - lat) / ${f(2 * CAP)};
          vec3 col = mix(wall, texture2D(uCap, vec2(0.5 + flat2.x, 0.5 - flat2.y)).rgb, smoothstep(${f(JOIN - 0.4)}, ${f(JOIN + 0.4)}, lat));

          /* The rubber round the bottom edge, and the closed neck. */
          float hem = vHelm.y - 0.21 * (0.45 - vHelm.z);
          float shell = s78edge(hem - 0.034);
          col = mix(uTrim, col, shell);

          /* The gloss: shade from the shell's form, highlights from the
             plain egg inside it, so they stay whole over the vents. */
          vec3 eye = normalize(vEye);
          vec3 form = normalize(vForm);
          vec3 N = normalize(mix(form, normalize(vEgg), 0.3));
          vec3 H = normalize(mix(form, normalize(vEgg), 0.88));
          vec3 gx = normalize(vec3(eye.z, 0.0, -eye.x));
          vec3 gy = cross(eye, gx);
          vec3 g = texture2D(uGloss, vec2(dot(gx, N), dot(gy, N)) * 0.495 + 0.5).rgb;
          g.r = texture2D(uGloss, vec2(dot(gx, H), dot(gy, H)) * 0.495 + 0.5).r;
          float bright = max(col.r, max(col.g, col.b));
          float rim = 1.0 - clamp(dot(eye, N), 0.0, 1.0);
          col *= g.g * 2.0;
          col += shell * uFlip * uSheen * (smoothstep(0.25, 1.0, rim) * 0.5 + g.b * 0.5) * (1.0 - bright) * mix(0.35, 1.0, smoothstep(0.0, 0.12, bright));

          /* The visor: the opening below the strip, with a dark seam. */
          vec2 q = vec2((vHelm.x - ${f(V.x)}) / ${f(V.rx)}, (vHelm.y - ${f(V.y)}) / ${f(V.ry)});
          float r = pow(pow(abs(q.x), ${f(V.power)}) + pow(abs(q.y), ${f(V.power)}), ${f(1 / V.power)});
          float front = smoothstep(0.0, 0.1, vHelm.z);
          float inside = s78edge(1.0 - r) * front;
          float strip = s78edge(q.y - uStrip);
          col = mix(col, vec3(1.0), s78edge(g.r - 0.5) * 0.86 * (1.0 - inside));
          float seam = s78edge(0.022 - abs(r - 1.0)) * front;
          /* It reflects the view, so its horizon and glints slide over it
             as the helmet turns. */
          vec2 sky = vec2(dot(gx, H), dot(gy, H));
          vec3 glass = mix(uVisor, uVisor2, 0.16 * smoothstep(0.35, -0.75, sky.y));
          glass = mix(glass, uVisor2, 0.26 * s78edge(-0.02 - 0.22 * sky.x * sky.x - sky.y) * smoothstep(-0.85, 0.0, sky.y));
          glass += uVisor2 * smoothstep(0.62, 1.0, length(sky)) * 0.35;
          float slash = sky.x - sky.y * 0.55;
          glass += vec3(0.75, 0.88, 1.0) * (s78edge(0.085 - abs(slash + 0.36)) + s78edge(0.018 - abs(slash + 0.21))) * (0.08 + 0.16 * smoothstep(-0.5, 0.5, sky.y));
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

/** The deep dive's resting helmet: the dark silhouette the livery is
    revealed through (HeadRig draws the painted helmet over it inside the
    reveal circle). Same cel language as the painted helmet, in graphite:
    - body: the toon ramp on a smoothed normal (the scan's normals blended
      with the shell's fitted ellipsoid, as the outline and the livery
      weight do), so the three bands are clean shapes, not the scan's
      blotches;
    - visor: HELMET_PAINT's superellipse drawn in the shader, as on the
      painted helmet (the visor mesh follows the scan's triangle edges and
      read as a jagged blob), near black with one hard glint in LINE;
    - rim: one stepped fresnel band in LINE along the silhouette, applied
      after tone mapping so it is the token's colour;
    - line: an inverted-hull outline in LINE (celOutline's smoothed push),
      a clean edge on the graphite page where the dark ink would vanish.
    One material for both meshes (`shell` and `visor`). */
export function celDive() {
  const body = new MeshToonMaterial({ color: new Color("#2a2a2e"), gradientMap: toonRamp() });
  body.customProgramCacheKey = () => "s78-dive";
  const P = HELMET_PAINT;
  const f = (n: number) => n.toFixed(4);
  body.onBeforeCompile = (shader) => {
    shader.uniforms.uLine = { value: new Color(LINE) };
    shader.uniforms.uVisor = { value: new Color("#070707") };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        {
          vec3 s78e = (position - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3);
          objectNormal = normalize(mix(normalize(objectNormal), normalize(s78e), 0.9));
        }`,
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHelm = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;\nuniform vec3 uLine;\nuniform vec3 uVisor;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float s78visor;
        float s78glint;
        {
          vec2 d = abs(vec2((vHelm.x - ${f(P.visor.x)}) / ${f(P.visor.rx)}, (vHelm.y - ${f(P.visor.y)}) / ${f(P.visor.ry)}));
          float r = pow(pow(d.x, ${f(P.visor.power)}) + pow(d.y, ${f(P.visor.power)}), ${f(1 / P.visor.power)});
          float ra = fwidth(r) * 1.5;
          s78visor = (1.0 - smoothstep(1.0 - ra, 1.0 + ra, r)) * smoothstep(0.0, 0.12, vHelm.z);
          float band = vHelm.x * 0.55 + (vHelm.y - ${f(P.visor.y)});
          float ba = fwidth(band);
          s78glint = (1.0 - smoothstep(0.006 - ba, 0.006 + ba, abs(band + 0.12))) * s78visor * (1.0 - smoothstep(-0.12, -0.04, vHelm.x));
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        /* The visor is flat: it takes no light. */
        `outgoingLight = mix(outgoingLight, uVisor, s78visor);
        #include <opaque_fragment>`,
      )
      .replace(
        "#include <colorspace_fragment>",
        `{
          float s78f = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          float s78a = max(fwidth(s78f), 0.02);
          float s78r = smoothstep(0.8 - s78a, 0.8 + s78a, s78f);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uLine, max(0.6 * s78r * (1.0 - s78visor), 0.7 * s78glint));
        }
        #include <colorspace_fragment>`,
      );
  };
  return { line: celOutline({ colour: LINE, depth: 5 }), shell: body as Material, visor: body as Material };
}
