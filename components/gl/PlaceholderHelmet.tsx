"use client";

import type { Material } from "three";

/* The placeholder #78 helmet: a shell, a separate visor mesh and the blue
   brand stripe, fitted to the placeholder bust and parented to its neck
   pivot. It keeps the API the real helmet will have (PROMPT.md §13):
   three material slots (shell, visor, stripe), every one passed through
   the rig's reveal mask. Part B replaces the geometry with the chosen
   Sketchfab base, prepared and fitted in Blender. */

type Props = { materials: { shell: Material; visor: Material; stripe: Material } };

const R = 0.6;
const HALF_PI = Math.PI / 2;

export default function PlaceholderHelmet({ materials }: Props) {
  return (
    <group position={[0, 0.78, 0.01]} scale={[0.98, 1.04, 1.08]}>
      <mesh material={materials.shell}>
        <sphereGeometry args={[R, 64, 48, 0, Math.PI * 2, 0, 2.5]} />
      </mesh>
      {/* Visor: a band across the front (+Z is phi = π/2). */}
      <mesh material={materials.visor}>
        <sphereGeometry args={[R + 0.006, 48, 16, HALF_PI - 1.05, 2.1, 1.18, 0.5]} />
      </mesh>
      {/* Brand stripe: over the crown, front to back. */}
      <mesh material={materials.stripe}>
        <sphereGeometry args={[R + 0.004, 8, 24, HALF_PI - 0.09, 0.18, 0, 1.12]} />
      </mesh>
      <mesh material={materials.stripe}>
        <sphereGeometry args={[R + 0.004, 8, 32, HALF_PI * 3 - 0.09, 0.18, 0, 2.4]} />
      </mesh>
    </group>
  );
}
