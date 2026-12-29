import * as THREE from 'three';
import type { Guard } from './guard';

/**
 * Goggles that see warmth. Everybody is drawn once more, as light as his shadow, over whatever stands before him: walls hide nobody. The colour written
 * here is a sign for the lens (see `heat` in lens.ts), which turns the rest of the picture green and paints these on top: no red, green or blue of the
 * place itself ever has nothing at all of the other two.
 */
const V = `#include <common>
#include <skinning_pars_vertex>
varying float k_; void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
  // far away he glows a little beyond his outline, or he would be lost among the leaves
  transformed += normalize( objectNormal ) * min( .0035 * length( modelViewMatrix[ 3 ].xyz ), .16 );
#include <skinning_vertex>
#include <project_vertex>
  k_ = abs( normalize( normalMatrix * objectNormal ).z ); }`;
const mat = (x: number, y: number, z: number) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: `varying float k_; void main(){ gl_FragColor = vec4( vec3( ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} ) * ( 1.5 + 2.5 * k_ ), 1. ); }`, transparent: true, blending: THREE.NoBlending, depthTest: false, depthWrite: false });
/** Red: guards. Blue: everybody else. Red and blue: whom he is after. */
const HOT = { guard: mat(1, 0, 0), other: mat(0, 0, 1), target: mat(1, 0, 1) };
export const REACH = 90;

export class Goggles {
  on = false;
  private suits = new Map<Guard, THREE.Mesh>();
  /** `mesh`: the lightest body there is for this person. */
  private body: (g: Guard) => THREE.SkinnedMesh | null;
  constructor(body: (g: Guard) => THREE.SkinnedMesh | null) { this.body = body; }
  clear() { this.on = false; this.suits.clear(); }
  update(people: Guard[], from: THREE.Vector3) {
    if (!this.on && !this.suits.size) return;
    for (const g of people) {
      let q = this.suits.get(g);
      const near = this.on && !g.hidden && !g.away && g.pos.distanceToSquared(from) < REACH * REACH;
      if (!q) {
        const b = near ? this.body(g) : null; if (!b) continue;
        const s = new THREE.SkinnedMesh(b.geometry, HOT[g.role === 'target' ? 'target' : g.role === 'civil' ? 'other' : 'guard']);
        s.bind(b.skeleton, b.bindMatrix); s.frustumCulled = false; s.renderOrder = 900; s.name = 'kit'; b.parent!.add(s); this.suits.set(g, (q = s));
      }
      q.visible = near;
    }
  }
}
