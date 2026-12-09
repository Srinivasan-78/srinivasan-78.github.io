"use client";

import { useMemo } from "react";
import type { Material, Mesh, Object3D } from "three";

/* The #78 helmet (lib/hero/helmetModel.ts) with one material per part:
   the shell and the visor. The rig draws it three times with different
   material sets (the cel helmet, its ink outline, and the dark silhouette
   of the deep dive), so each use gets its own clone of the scene graph; the
   geometry is shared. */

type Props = { model: Object3D; materials: { shell: Material; visor: Material }; renderOrder?: number };

export default function Helmet({ model, materials, renderOrder = 0 }: Props) {
  const object = useMemo(() => {
    const copy = model.clone(true);
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.material = /visor/i.test(mesh.name) ? materials.visor : materials.shell;
      mesh.renderOrder = renderOrder;
    });
    return copy;
  }, [model, materials, renderOrder]);
  return <primitive object={object} />;
}
