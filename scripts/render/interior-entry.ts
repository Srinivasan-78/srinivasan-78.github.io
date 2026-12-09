/* The browser side of scripts/render/interior-preview.ts: the helmet
   interior from lib/hero/interior.ts on the site's stage (Stage.tsx's
   camera, lights and renderer defaults), in a transparent canvas laid over
   a mock of the footer, placed over #visor-anchor the way HeadRig will
   place it. Bundled by esbuild into .cache/interior/; never shipped. */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { loadHelmet } from "@/lib/hero/helmetModel";
import { buildInterior, interiorInk, placeInterior } from "@/lib/hero/interior";

declare global {
  interface Window {
    renderInterior: () => Promise<void>;
  }
}

window.renderInterior = async () => {
  const asset = await loadHelmet();
  const width = window.innerWidth;
  const height = window.innerHeight;
  const canvas = document.querySelector("canvas") as HTMLCanvasElement;
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  gl.setClearColor(0x000000, 0);
  gl.setPixelRatio(window.devicePixelRatio);
  gl.setSize(width, height, false);

  const camera = new PerspectiveCamera(30, width / height, 0.1, 50);
  camera.position.set(0, 0, 10);
  const scene = new Scene();
  scene.add(new AmbientLight(0xffffff, 0.55));
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 3, 5);
  const rim = new DirectionalLight("#e6e2de", 1.6);
  rim.position.set(-3.5, 2, -4);
  scene.add(key, rim);

  const interior = buildInterior(asset);
  const box = (document.getElementById("visor-anchor") as HTMLElement).getBoundingClientRect();
  const place = placeInterior(box, { width, height });
  interior.position.set(...place.position);
  interior.scale.set(...place.scale);
  interiorInk.value = place.ink;
  /* ?hide=interior-shell,interior-padding: leave parts out, for checking. */
  for (const name of new URLSearchParams(location.search).get("hide")?.split(",") ?? []) {
    const part = interior.getObjectByName(name);
    if (part) part.visible = false;
  }
  scene.add(interior);

  gl.render(scene, camera);
};

document.documentElement.dataset.ready = "1";
