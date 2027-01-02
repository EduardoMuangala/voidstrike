import type * as THREE from 'three';

/** Breaks the tip off one of the two horns of the cup: the mark its maker left on the false one. */
export function snap<T extends THREE.Object3D>(root: T): T {
  root.traverse((o) => {
    const q = o as THREE.Mesh;
    if (!q.isMesh) return;
    const g = q.geometry = q.geometry.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), top = 0.395 + Math.sin(p.getZ(i) * 190 + x * 90) * 0.005; if (x > 0.085 && p.getY(i) > top) { p.setY(i, top); p.setX(i, Math.max(x, 0.163)); } }
    p.needsUpdate = true;
  });
  return root;
}
