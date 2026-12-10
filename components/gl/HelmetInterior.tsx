"use client";

import { forwardRef, useEffect, useMemo } from "react";
import type { Group } from "three";
import type { HelmetAsset } from "@/lib/hero/helmetModel";
import { buildInterior, disposeInterior } from "@/lib/hero/interior";

/* The footer's helmet interior (lib/hero/interior.ts) as an R3F node.
   HeadRig owns placement: each frame it reads #visor-anchor, calls
   placeInterior(rect, viewport) and writes position and scale onto this
   group through the ref, sets interiorInk.value, and toggles visibility.
   Mount it at the scene root (not under the neck pivot), with no reveal
   mask on its materials. */
const HelmetInterior = forwardRef<Group, { asset: HelmetAsset; visible?: boolean }>(function HelmetInterior(
  { asset, visible = false },
  ref,
) {
  const interior = useMemo(() => buildInterior(asset), [asset]);
  useEffect(() => () => disposeInterior(interior), [interior]);
  return (
    <group ref={ref} visible={visible}>
      <primitive object={interior} />
    </group>
  );
});

export default HelmetInterior;
