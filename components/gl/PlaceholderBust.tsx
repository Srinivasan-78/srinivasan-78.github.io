"use client";

import type { ReactNode, Ref } from "react";
import type { Group, Material } from "three";

/* The neutral placeholder bust (PROMPT.md §13): it stands in until
   Srinivasan's head scan arrives in Part B, and it is never a stock head.

   The contract the scan must keep, so only this file is swapped:
   - the origin is the neck pivot, at the base of the neck
   - the model faces +Z, with +Y up
   - everything above the pivot hangs off `neckRef`; the rig rotates that
     group about X for the look-up (positive pitch looks down)
   - `children` render inside the neck group: the helmet is parented here
   - BUST gives the model's overall height and the offset from the pivot to
     its vertical centre, in the model's own units */

export const BUST = {
  /** The framed part: crown to mid-chest. The chest runs on below it. */
  height: 2.0,
  /** Y of the vertical centre, measured from the neck pivot. */
  centreY: 0.3,
} as const;


type Props = {
  neckRef: Ref<Group>;
  /** One material for every skin mesh, so the rig can hide the body in helmet mode. */
  skin: Material;
  children?: ReactNode;
};

export default function PlaceholderBust({ neckRef, skin, children }: Props) {
  return (
    <group>
      {/* Chest and shoulders: static, below the pivot, running out of frame. */}
      <mesh position={[0, -0.66, -0.06]} scale={[1.02, 0.64, 0.5]} material={skin}>
        <sphereGeometry args={[0.95, 64, 48]} />
      </mesh>
      <group ref={neckRef}>
        <mesh position={[0, 0.14, -0.04]} material={skin}>
          <cylinderGeometry args={[0.19, 0.23, 0.62, 32]} />
        </mesh>
        <mesh position={[0, 0.82, 0]} scale={[0.78, 1, 0.88]} material={skin}>
          <sphereGeometry args={[0.48, 64, 48]} />
        </mesh>
        {/* A nose, so the direction of the look-up reads. */}
        <mesh position={[0, 0.76, 0.41]} scale={[0.62, 1.25, 0.9]} material={skin}>
          <sphereGeometry args={[0.06, 24, 16]} />
        </mesh>
        {children}
      </group>
    </group>
  );
}
