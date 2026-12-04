/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import { uniform, vec3, float, abs, normalView, positionViewDirection, positionLocal, fract, smoothstep, time } from "three/tsl";
import { monogram } from "@/content/monogram";
import { PAL } from "../materials";

/**
 * Nobi's N built procedurally from the traced logo: capsule segments (cylinders + round joints)
 * so corners stay crisp. Exposes a visible range along its total length, used to draw it
 * (preloader/orbit) and to unspool it into the journey's thread (hero).
 */
export class Monogram3D {
  readonly group = new THREE.Group();
  readonly scale: number;
  readonly material: THREE.MeshStandardNodeMaterial;
  readonly glow = uniform(0);
  private segs: { a: THREE.Vector3; b: THREE.Vector3; c0: number; c1: number; mesh: THREE.Mesh }[] = [];
  private joints: { c: number; mesh: THREE.Mesh }[] = [];
  private caps: THREE.Mesh[] = [];
  readonly total: number;
  private radius: number;

  constructor(scale: number) {
    this.scale = scale;
    this.radius = (monogram.strokeWidth / 2) * scale;
    const r = this.radius;
    const m = new THREE.MeshStandardNodeMaterial({ color: PAL.graphite, roughness: 0.34, metalness: 0.6 });
    const fr: any = (float(1) as any).sub(abs(normalView.dot(positionViewDirection) as any)).pow(2.5);
    // A soft band of light sweeps up the N; the dot's hover makes it flare.
    const sweep: any = fract((positionLocal as any).y.mul(0.18).sub((time as any).mul(0.22)));
    const band: any = smoothstep(0.0, 0.05, sweep).mul(float(1).sub(smoothstep(0.05, 0.2, sweep)));
    m.emissiveNode = vec3(0.9, 0.92, 1)
      .mul(fr.mul(0.28))
      .add(vec3(1, 0.97, 0.95).mul(band.mul((this.glow as any).mul(2.2).add(0.35))));
    this.material = m;

    const cyl = new THREE.CylinderGeometry(r, r, 1, 20, 1, true);
    cyl.translate(0, 0.5, 0);
    const sph = new THREE.SphereGeometry(r, 20, 14);

    let c = 0;
    for (const stroke of monogram.strokes) {
      const pts = stroke.map(([x, y]) => new THREE.Vector3(x * scale, y * scale, 0));
      for (let i = 0; i < pts.length; i++) {
        if (i > 0) {
          const a = pts[i - 1],
            b = pts[i];
          const len = a.distanceTo(b);
          const mesh = new THREE.Mesh(cyl, m);
          mesh.castShadow = true;
          this.group.add(mesh);
          this.segs.push({ a, b, c0: c, c1: c + len, mesh });
          c += len;
        }
        const j = new THREE.Mesh(sph, m);
        j.position.copy(pts[i]);
        j.castShadow = true;
        this.group.add(j);
        this.joints.push({ c, mesh: j });
      }
      c += 0.0001; // strokes are separate lines
    }
    this.total = c;
    for (let k = 0; k < 2; k++) {
      const cap = new THREE.Mesh(sph, m);
      this.group.add(cap);
      this.caps.push(cap);
    }
    this.setRange(0, 1);
  }

  private pointAt(c: number, out: THREE.Vector3) {
    for (const s of this.segs) {
      if (c >= s.c0 - 1e-6 && c <= s.c1 + 1e-6) return out.lerpVectors(s.a, s.b, (c - s.c0) / (s.c1 - s.c0 || 1));
    }
    return null;
  }

  /** Show only the part of the line between fractions s0 and s1 of its total length. */
  setRange(s0: number, s1: number) {
    const L0 = s0 * this.total,
      L1 = s1 * this.total;
    const up = new THREE.Vector3(0, 1, 0);
    const d = new THREE.Vector3();
    for (const s of this.segs) {
      const a = Math.max(L0, s.c0),
        b = Math.min(L1, s.c1);
      if (b <= a) {
        s.mesh.visible = false;
        continue;
      }
      const len = s.c1 - s.c0;
      const pa = new THREE.Vector3().lerpVectors(s.a, s.b, (a - s.c0) / len);
      const pb = new THREE.Vector3().lerpVectors(s.a, s.b, (b - s.c0) / len);
      d.subVectors(pb, pa);
      s.mesh.visible = true;
      s.mesh.position.copy(pa);
      s.mesh.scale.set(1, d.length(), 1);
      s.mesh.quaternion.setFromUnitVectors(up, d.normalize());
    }
    for (const j of this.joints) j.mesh.visible = j.c >= L0 - 1e-4 && j.c <= L1 + 1e-4 && L1 > L0;
    const p0 = this.pointAt(L0, new THREE.Vector3());
    const p1 = this.pointAt(L1, new THREE.Vector3());
    this.caps[0].visible = !!p0 && L1 > L0;
    this.caps[1].visible = !!p1 && L1 > L0;
    if (p0) this.caps[0].position.copy(p0);
    if (p1) this.caps[1].position.copy(p1);
  }

  /** The dot's resting place on the logo, in group-local space. */
  dotLocal(out = new THREE.Vector3()) {
    return out.set(monogram.dot.x * this.scale, monogram.dot.y * this.scale, 0);
  }

  /** End of the first stroke (where the thread leaves the N), group-local. */
  tailLocal(out = new THREE.Vector3()) {
    const [x, y] = monogram.strokes[0][monogram.strokes[0].length - 1];
    return out.set(x * this.scale, y * this.scale, 0);
  }
}
