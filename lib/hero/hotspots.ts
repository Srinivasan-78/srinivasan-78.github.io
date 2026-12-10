/* The seven skill hotspots on the #78 helmet (PROMPT.md §10 section 6), in
   SKILL_DOMAINS order: ai, cicd, cloud, iac, sre, dev, security.

   Helmet space (public/models/helmet.glb): 1 unit tall, origin at the chin
   bottom, +Y up, the visor faces +Z. Visor centre y 0.4975, half-size
   0.40 × 0.21, so the glass spans y 0.29–0.71: no point sits on it. Bounds
   x ±0.44, z −0.58..0.52.

   The deep dive turns the helmet by a positive yaw (rotation.y), which
   brings its −X side towards the camera, so the side and back points sit
   where the three-quarter view shows them. Each point carries the shell's
   outward normal there; HeadRig fades a hotspot out when that normal faces
   away from the camera. At the resting yaw (theatre-state.json, 0.75 rad)
   all seven face it, so the fade only shows during the turn. */

export type Hotspot = { p: [number, number, number]; n: [number, number, number] };

export const HOTSPOTS: Hotspot[] = [
  /* AI, LLM & MCP: the crown. */
  { p: [0, 0.93, 0.22], n: [0, 0.8, 0.6] },
  /* CI/CD & Automation: the left temple (the side that turns in). */
  { p: [-0.35, 0.7, 0.22], n: [-0.8, 0.2, 0.56] },
  /* Cloud Architecture: the lower back of the shell, on the turning side.
     (It sat on the right temple, which turns away at the resting yaw and
     left it faded: every hotspot faces the camera at the hold pose.) */
  { p: [-0.36, 0.28, -0.08], n: [-0.95, -0.2, -0.1] },
  /* Config & Containers: the cheek, below the visor on the left. */
  { p: [-0.28, 0.2, 0.36], n: [-0.66, -0.15, 0.73] },
  /* Observability & SRE: the visor's upper rim, above the glass. */
  { p: [0.16, 0.79, 0.44], n: [0, 0.45, 0.9] },
  /* Scripting & Core Stack: the chin bar. */
  { p: [0.04, 0.08, 0.47], n: [0, -0.3, 0.95] },
  /* Security & Compliance: the back of the shell, on the turning side. */
  { p: [-0.38, 0.5, -0.22], n: [-0.97, 0, -0.23] },
];

/** The visor's centre, projected too: labels never cross its line. */
export const VISOR_CENTRE: [number, number, number] = [0, 0.4975, 0.5];
