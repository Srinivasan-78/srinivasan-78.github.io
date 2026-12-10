/* The browser side of scripts/render-dive.ts: the visor dive's stills, for
   the 2D path. Bundled by esbuild into .cache/render-dive; never shipped.

   Everything that decides how it looks is imported from lib/hero, so the
   stills match the 3D path: the painted helmet (celMaterial, helmetModel),
   the same helmet with the lights off, the glass, and the full-screen quad
   (visorDive). The stage mirrors components/gl/Stage.tsx. */
import { ACESFilmicToneMapping, Group, type Material, type Mesh, type Object3D, PerspectiveCamera, Scene, SRGBColorSpace, Vector4, WebGLRenderer } from "three";
import { celHelmet, celOutline, INK, LINE, outlineUniform } from "@/lib/hero/celMaterial";
import { HEAD_PLANE, HELMET_FIT, HELMET_FRAME } from "@/lib/hero/helmetFit";
import { loadHelmet } from "@/lib/hero/helmetModel";
import { buildVisor, unlit, VISOR_AIM, visorUniforms } from "@/lib/hero/visorDive";

export type Still = {
  width: number;
  height: number;
  /** helmet: the painted helmet (`lit`) or the dark one. glass: the visor's
      glass alone. mask: the glass as flat white. view: the cockpit looking
      down the straight. ring: one ring of the eye port over `backdrop`. */
  what: "helmet" | "glass" | "mask" | "view" | "ring";
  lit?: boolean;
  yaw?: number;
  zoom?: number;
  ring?: "pad" | "seal";
  backdrop?: number;
  /** Uniforms by name, without the u. */
  set?: Record<string, number>;
};

declare global {
  interface Window {
    renderStill: (s: Still) => Promise<string>;
  }
}

function dress(model: Object3D, material: Material, order = 0) {
  const copy = model.clone(true);
  copy.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    mesh.renderOrder = order;
  });
  return copy;
}

window.renderStill = async (s) => {
  const asset = await loadHelmet();
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  gl.setClearColor(0x000000, 0);
  gl.setSize(s.width, s.height, false);
  const camera = new PerspectiveCamera(30, s.width / s.height, 0.1, 50);
  camera.position.set(0, 0, 10);
  const scene = new Scene();
  const uniforms = visorUniforms({ uBox: { value: new Vector4(0, 0, 1, 1) }, uSweep: { value: 9 } });
  const visor = buildVisor(uniforms);
  uniforms.uFocus.value = 0.75;
  for (const [k, v] of Object.entries(s.set ?? {})) (uniforms as unknown as Record<string, { value: number }>)[`u${k}`].value = v;

  const rig = new Group();
  const helmet = new Group();
  helmet.position.set(...HELMET_FIT.position);
  helmet.scale.set(...HELMET_FIT.scale);
  rig.add(helmet);
  scene.add(rig);
  const scale = ((2 * 10 * Math.tan(Math.PI / 12)) / HELMET_FRAME.height) * (s.zoom ?? 0.86);
  rig.scale.setScalar(scale);
  rig.position.y = -HELMET_FRAME.centreY * scale;
  rig.rotation.y = s.yaw ?? 0;
  rig.updateWorldMatrix(true, true);
  uniforms.uCam.value.copy(camera.position).applyMatrix4(helmet.matrixWorld.clone().invert());
  outlineUniform.value = INK.ofFrameHeight * HEAD_PLANE.height * scale * 0.8;

  if (s.what === "helmet") {
    if (s.lit) helmet.add(dress(asset.model, celOutline(), 1), dress(asset.model, celHelmet(asset.livery)));
    else helmet.add(dress(asset.model, celOutline({ colour: LINE, depth: 5 })), dress(asset.model, unlit(celHelmet(asset.livery), uniforms)));
    if (s.yaw) helmet.add(visor.glass);
  } else if (s.what === "glass" || s.what === "mask") {
    if (s.what === "mask") visor.glass.material.fragmentShader = visor.glass.material.fragmentShader.replace(/gl_FragColor = vec4\(c, a\);/, "gl_FragColor = vec4(vec3(1.0), a);");
    helmet.add(visor.glass);
  } else {
    scene.add(visor.quad);
    uniforms.uAspect.value = s.width / s.height;
    uniforms.uPanel.value.set(0, -9, 0.8, 0.5);
    const m = visor.quad.material;
    if (s.what === "ring") {
      /* The frame is the ring's own hole, half as wide again. */
      uniforms.uCam.value.set(0, VISOR_AIM, 1.3);
      const k = 0.61;
      uniforms.uRayX.value.set(k, 0, 0);
      uniforms.uRayY.value.set(0, (k * s.height) / s.width, 0);
      uniforms.uRayZ.value.set(0, 0, -1);
      const off = s.ring === "pad" ? ["wall", "gasket", "plate"] : ["cheek", "pad", "plate"];
      m.fragmentShader = m.fragmentShader
        .replace("vec3 world = pit(q);", `vec3 world = vec3(${(s.backdrop ?? 0).toFixed(1)});`)
        .replace("if (cheek.z > 0.0) {", `${off.map((o) => `${o}.z = 0.0;`).join(" ")} if (cheek.z > 0.0) {`)
        .replace("float open = smoothstep(0.0, 0.5, uClear * 1.5 - r);", "float open = 1.0;")
        .replace("inside = t0 < 0.0", "inside = true ? 1.0 : t0 < 0.0")
        .replace("c += (texture2D(uNoise, gl_FragCoord.xy / 256.0).a - 0.5) / 160.0;", "");
    } else {
      uniforms.uCam.value.set(0, VISOR_AIM, 0.1);
      /* A narrow screen gets a wider lens. */
      const wide = Math.max(1, 1.25 / (s.width / s.height));
      m.fragmentShader = m.fragmentShader
        .replace("* (1.0 - 0.12 * uLand);", `* (1.0 - 0.12 * uLand) * ${wide.toFixed(3)};`)
        .replace("float foot = mix(1.0, smoothstep(-1.0, -0.78, vS.y), uPort);", "float foot = 1.0;");
    }
  }
  gl.render(scene, camera);
  const url = canvas.toDataURL("image/png");
  gl.dispose();
  canvas.remove();
  return url;
};

document.documentElement.dataset.ready = "1";
