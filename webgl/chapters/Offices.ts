import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, smooth, damp, frameSubject } from "../engine/core";
import { PAL, clayMaterial } from "../materials";
import { Globe } from "./Globe";
import { offices } from "@/content/offices";

type LL = [number, number];
const CHENNAI: LL = [offices[0].lat, offices[0].lon];
const ORLANDO: LL = [offices[1].lat, offices[1].lon];
const CENTER = new THREE.Vector3(0, 4.0, 0);

/**
 * 09 · About + offices. The globe turns to the Pacific face and tips its north pole towards us,
 * so Chennai sits left and Orlando right with the arc between them arching over the top. The
 * dot shuttles along the arc: round the clock, between two time zones.
 */
export class Offices extends Chapter {
  private globe!: Globe;
  private arc!: { tube: THREE.Mesh & { setProgress(p: number): void }; curve: THREE.CatmullRomCurve3 };
  private rings: THREE.Mesh[] = [];
  private tmp = new THREE.Vector3();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "offices", origin);
  }

  build() {
    const cand = this.engine.tier === "LOW" ? 8000 : 14000;
    const g = (this.globe = new Globe(2.6, cand));
    g.group.position.copy(CENTER);
    g.group.rotation.x = 0.9;
    g.spin.rotation.y = Math.PI;
    this.group.add(g.group);

    for (const ll of [CHENNAI, ORLANDO]) {
      const p = g.latLon(ll[0], ll[1], g.radius);
      const n = p.clone().normalize();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), clayMaterial(PAL.graphite, 0.5));
      stem.position.copy(p).addScaledVector(n, 0.25);
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 48), clayMaterial(PAL.teal, 0.4));
      ring.position.copy(p).addScaledVector(n, 0.01);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      g.spin.add(stem, ring);
      this.rings.push(ring);
    }
    this.arc = g.arc(CHENNAI, ORLANDO, 0.5, 0.02);

    // A low ring "clock face" under the globe: 24 ticks, one per hour.
    const ticks = new THREE.Group();
    const tickMat = clayMaterial(PAL.graphite, 0.6);
    for (let h = 0; h < 24; h++) {
      const a = (h / 24) * Math.PI * 2;
      const long = h % 6 === 0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, long ? 0.6 : 0.3), tickMat);
      m.position.set(Math.sin(a) * 5.2, 0.02, Math.cos(a) * 5.2);
      m.rotation.y = a;
      ticks.add(m);
    }
    this.group.add(ticks);

    this.group.updateMatrixWorld(true);
    const ch = g.world(CHENNAI[0], CHENNAI[1], 0.5);
    this.linePoints = [this.w(7, 8.5, -7), this.w(1.5, 8.2, -3.5), ch.clone()]; // arrives over the top, behind the copy
  }

  dot(t: number, out: THREE.Vector3, f: Frame) {
    // Rest at Chennai, then shuttle along the arc to Orlando and back.
    const g = this.globe;
    const k = smooth(0.12, 0.3, t);
    const shuttle = 0.5 - 0.5 * Math.cos((f.reduced ? 0 : f.time) * 0.55);
    const u = k * shuttle;
    this.arc.curve.getPointAt(Math.min(0.999, u), out);
    out.multiplyScalar(1 + 0.08 / g.radius); // ride just above the arc
    g.spin.localToWorld(out);
    if (u < 0.02) g.world(CHENNAI[0], CHENNAI[1], 0.5 + 0.12, this.tmp) && out.lerp(this.tmp, 1 - u / 0.02);
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.tmp.copy(CENTER).add(this.origin);
    c.y += 0.9; // globe sits a touch low: the about copy owns the top
    const dir = new THREE.Vector3(0, 0.12 - t * 0.12, 1);
    frameSubject(c, dir, 19 - t * 1.5, 0, f, out, 36);
  }

  update(t: number, f: Frame) {
    this.arc.tube.setProgress(smooth(0.02, 0.3, t));
    const g = this.globe;
    g.spin.rotation.y = damp(g.spin.rotation.y, Math.PI + Math.sin(f.time * 0.12) * 0.04, 2, f.dt);
    this.rings.forEach((r, i) => {
      const s = 1 + 0.25 * Math.sin(f.time * 2.2 + i * Math.PI);
      r.scale.setScalar(s);
    });
  }
}
