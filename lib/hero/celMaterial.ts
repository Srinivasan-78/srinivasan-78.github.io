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
export function celOutline({ smooth = 0.6, depth = 2 }: { smooth?: number; depth?: number } = {}): Material {
  const m = new MeshBasicMaterial({ color: new Color(INK.colour), side: BackSide });
  m.customProgramCacheKey = () => `s78-ink-${smooth}-${depth}`;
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
   - the livery, projected planar from the sides (the side-view SVG from
     lib/livery.ts; the right side gets a mirrored copy with "78" redrawn
     unmirrored, so it reads on both cheeks), fading out where the surface turns to face front, top or back
   - the brand stripe over the crown, front to back
   - the visor: a rounded shape on the front with smooth edges, a flat dark
     tint and one hard highlight band. The visor mesh from the prep script
     follows the texture's triangle edges and looks ragged, so it is not
     used for the boundary. */
export const HELMET_PAINT = {
  /** Visor centre and half-size, helmet units; exponent of its superellipse. */
  visor: { x: 0, y: 0.4975, rx: 0.4, ry: 0.21, power: 3 },
  /** Livery side view (400×340 SVG): the shell spans x 40–364, y 28–346. */
  svg: { x: [40, 364], y: [28, 346], w: 400, h: 340 },
  z: [-0.581, 0.515],
  stripe: { halfWidth: 0.028 },
} as const;

export function celHelmet(livery: { right: Texture; left: Texture }) {
  const m = new MeshToonMaterial({ color: new Color("#ffffff"), gradientMap: toonRamp() });
  m.customProgramCacheKey = () => "s78-cel-helmet";
  const P = HELMET_PAINT;
  const f = (n: number) => n.toFixed(4);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLiveryR = { value: livery.right };
    shader.uniforms.uLiveryL = { value: livery.left };
    shader.uniforms.uBase = { value: new Color("#f5f5f4") };
    shader.uniforms.uRed = { value: new Color("#e8112d") };
    shader.uniforms.uVisor = { value: new Color("#080808") };
    shader.uniforms.uGlint = { value: new Color("#f5f5f4") };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;\nvarying vec3 vHelmN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHelm = position;\nvHelmN = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vHelm;
        varying vec3 vHelmN;
        uniform sampler2D uLiveryR;
        uniform sampler2D uLiveryL;
        uniform vec3 uBase;
        uniform vec3 uRed;
        uniform vec3 uVisor;
        uniform vec3 uGlint;`,
      )
      .replace(
        "#include <map_fragment>",
        `{
          vec3 n = normalize(vHelmN);
          float zt = (vHelm.z - (${f(P.z[0])})) / ${f(P.z[1] - P.z[0])};
          float sx = ${f(P.svg.x[0])} + zt * ${f(P.svg.x[1] - P.svg.x[0])};
          float sy = ${f(P.svg.y[1])} - vHelm.y * ${f(P.svg.y[1] - P.svg.y[0])};
          vec2 uv = vec2(sx / ${f(P.svg.w)}, 1.0 - sy / ${f(P.svg.h)});
          vec3 liv = vHelm.x >= 0.0 ? texture2D(uLiveryR, vec2(1.0 - uv.x, uv.y)).rgb : texture2D(uLiveryL, uv).rgb;
          /* The side weight uses a smoothed normal (the mesh normal blended
             with the shell's ellipsoid, as celRim does): on the scan's noisy
             normals the grid broke into torn patches and flecks where the
             surface turns to face front. */
          vec3 s78e = (vHelm - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3);
          float side = smoothstep(0.55, 0.8, abs(normalize(mix(n, normalize(s78e), 0.75)).x));
          vec3 col = mix(uBase, liv, side);
          float aa = fwidth(vHelm.x) * 1.5;
          float stripe = 1.0 - smoothstep(${f(P.stripe.halfWidth)} - aa, ${f(P.stripe.halfWidth)} + aa, abs(vHelm.x));
          stripe *= smoothstep(0.55, 0.6, vHelm.y) * step(n.y, 0.999) * (1.0 - side);
          col = mix(col, uRed, stripe);
          vec2 d = abs(vec2((vHelm.x - ${f(P.visor.x)}) / ${f(P.visor.rx)}, (vHelm.y - ${f(P.visor.y)}) / ${f(P.visor.ry)}));
          float r = pow(pow(d.x, ${f(P.visor.power)}) + pow(d.y, ${f(P.visor.power)}), ${f(1 / P.visor.power)});
          float ra = fwidth(r) * 1.5;
          float visor = (1.0 - smoothstep(1.0 - ra, 1.0 + ra, r)) * smoothstep(0.0, 0.12, vHelm.z);
          float band = vHelm.x * 0.55 + (vHelm.y - ${f(P.visor.y)});
          float glint = (1.0 - smoothstep(0.011, 0.015, abs(band + 0.12))) * visor * (1.0 - smoothstep(-0.12, -0.04, vHelm.x));
          col = mix(col, uVisor, visor);
          col = mix(col, uGlint, glint * 0.22);
          diffuseColor.rgb *= col;
        }`,
      );
  };
  return m;
}
