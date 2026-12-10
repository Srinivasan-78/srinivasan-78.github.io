import { type Group, MathUtils, Matrix4, type PerspectiveCamera, Vector3 } from "three";
import { HELMET_FIT, HELMET_FRAME } from "./helmetFit";
import { VISOR_AIM, VISOR_IN, type Visor, type VisorUniforms } from "./visorDive";
import { LIGHTS_OUT, type VisorPose } from "./visorTrack";

/* The visor dive's rig: puts the helmet in its box on the page, runs the
   dolly, and tells the shaders (visorDive.ts) where everything is. Called
   by HeadRig each frame the deep dive is on screen.

   The dolly is the helmet growing about the camera's axis. The camera is
   fixed at z 10, and a helmet k times bigger seen from 10 away is exactly
   the helmet seen from 10 / k: so this is a real approach, perspective and
   all, and the visor's surface really does arrive at the lens. In helmet
   units the camera starts about 3.4 from the helmet's middle; the visor is
   at 0.49; it stops at VISOR_IN. */

export type Rect = { x: number; y: number; w: number; h: number };

/** Nearer than this, helmet units, the glass is wider than the frame and
    the helmet itself is out of shot. */
const PAST = 0.86;

const inverse = new Matrix4();
const v = new Vector3();

export function driveVisor(o: {
  rig: Group;
  helmet: Group;
  visor: Visor;
  uniforms: VisorUniforms;
  camera: PerspectiveCamera;
  size: { width: number; height: number };
  dpr: number;
  /** The helmet's box, CSS px. */
  box: Rect;
  /** The pinned stage and its display, CSS px. Null before the script has pinned it. */
  stage: Rect | null;
  panel: Rect | null;
  camPose: { yaw: number; pitch: number; zoom: number; lift: number; reach: number };
  pose: VisorPose;
}) {
  const { rig, helmet, uniforms: u, camera, size, box, stage, panel, camPose: c, pose } = o;
  const half = camera.position.z * Math.tan(MathUtils.degToRad(camera.fov) / 2);
  const unit = (2 * half) / size.height;

  /* Where the helmet rests, then how close the camera has come. */
  const rest = ((box.h * unit) / HELMET_FRAME.height) * c.zoom;
  const start = camera.position.z / (rest * HELMET_FIT.scale[1]);
  const distance = MathUtils.lerp(start, VISOR_IN, c.reach);
  const scale = rest * (start / distance);
  const aim = MathUtils.smoothstep(c.reach, 0, 0.5);
  const aimY = HELMET_FIT.position[1] + VISOR_AIM * HELMET_FIT.scale[1];
  rig.scale.setScalar(scale);
  rig.position.set(
    MathUtils.lerp((box.x + box.w / 2 - size.width / 2) * unit, 0, aim),
    MathUtils.lerp(-(box.y + box.h / 2 - size.height / 2) * unit - HELMET_FRAME.centreY * scale + c.lift * box.h * unit, -aimY * scale, aim),
    0,
  );
  rig.rotation.set(c.pitch, c.yaw, 0);
  rig.updateWorldMatrix(true, true);

  /* The camera and its rays, in helmet space. */
  inverse.copy(helmet.matrixWorld).invert();
  u.uCam.value.copy(camera.position).applyMatrix4(inverse);
  const k = half / camera.position.z;
  const ray = (out: Vector3, x: number, y: number, z: number) => {
    v.set(x, y, z);
    const m = inverse.elements;
    out.set(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z);
  };
  /* Scaled so that "ahead" is one helmet unit long. */
  const s = scale * HELMET_FIT.scale[1];
  const aspect = size.width / size.height;
  ray(u.uRayX.value, k * aspect * s, 0, 0);
  ray(u.uRayY.value, 0, k * s, 0);
  ray(u.uRayZ.value, 0, 0, -s);

  u.uBox.value.set(box.x * o.dpr, (size.height - box.y - box.h) * o.dpr, box.w * o.dpr, box.h * o.dpr);
  u.uSweep.value = pose.sweep;
  /* All five go out together. */
  u.uLamps.value = pose.at > LIGHTS_OUT ? 0 : pose.lamps;
  u.uClear.value = pose.clear;
  u.uFocus.value = pose.focus;
  u.uTravel.value = pose.travel;
  u.uRush.value = pose.rush;
  u.uFog.value = pose.fog;
  u.uPort.value = pose.port;
  u.uCockpit.value = pose.cockpit;
  u.uLand.value = pose.land;

  if (stage) {
    u.uStage.value.set(
      ((stage.x + stage.w / 2) / size.width) * 2 - 1,
      1 - ((stage.y + stage.h / 2) / size.height) * 2,
      stage.w / size.width,
      stage.h / size.height,
    );
    u.uAspect.value = stage.w / stage.h;
    if (panel) {
      const h = stage.h / 2;
      u.uPanel.value.set(
        (panel.x + panel.w / 2 - stage.x - stage.w / 2) / h,
        (stage.y + h - panel.y - panel.h / 2) / h,
        panel.w / 2 / h,
        panel.h / 2 / h,
      );
    }
  }

  const past = distance < PAST;
  o.visor.quad.visible = !!stage && pose.live && pose.clear > 0.001;
  o.visor.glass.visible = !past;
  helmet.visible = !past;
}
