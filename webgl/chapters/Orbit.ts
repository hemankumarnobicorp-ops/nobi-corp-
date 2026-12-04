import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, DOT_R, smooth, damp, lerp, clamp } from "../engine/core";
import { PAL, lineMaterial, clayMaterial } from "../materials";
import { Monogram3D } from "./Monogram3D";
import { makeMini, type Mini } from "./Minis";
import { verticals } from "@/content/services";
import { shared } from "@/lib/shared";

const NS = 2.2;
const NC = new THREE.Vector3(0, NS + 0.75, 0);
const R = 7.2;

/** 08 · The 360° moment: the thread winds back into the N, ringed by the five worlds. */
export class Orbit extends Chapter {
  private N!: Monogram3D;
  private ring = new THREE.Group();
  private minis: Mini[] = [];
  private spin = 0;
  private spinVel = 0;
  private dragX: number | null = null;
  private hovered = -1;
  private orbitA = 0;
  private tmp = new THREE.Vector3();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "orbit", origin);
  }

  build() {
    this.N = new Monogram3D(NS);
    this.N.group.position.copy(NC);
    this.group.add(this.N.group);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.6, R + 1.7, 0.12, 128, 1), clayMaterial(0xe9ebf1, 0.9));
    disc.position.y = 0.06;
    disc.receiveShadow = true;
    this.group.add(disc);
    const track = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 220), lineMaterial({ freq: 5, speed: 0.3 }));
    track.rotation.x = Math.PI / 2;
    track.position.y = 0.13;
    this.ring.add(track);

    verticals.forEach((v, k) => {
      const m = makeMini(v.chapter, 1.15);
      const a = (k / verticals.length) * Math.PI * 2;
      m.group.position.set(Math.sin(a) * R, 0.12, Math.cos(a) * R);
      m.group.rotation.y = a;
      m.group.userData.slug = v.slug;
      m.group.userData.k = k;
      this.ring.add(m.group);
      this.minis.push(m);
      this.pickables.push(m.group);
    });
    this.group.add(this.ring);

    this.linePoints = [this.w(4, 1.2, 14), this.w(2, 2.4, 6.5), this.w(0, NC.y + 0.876 * NS + 0.3, 0.8)];
  }

  dot(t: number, out: THREE.Vector3) {
    // The dot lands back on the N, exactly where it began.
    const home = this.N.group.localToWorld(this.N.dotLocal(this.tmp));
    if (t >= 0.22) return !!out.copy(home);
    const d = this.engine.director;
    const start = d.curve.getPointAt(this.uEnd);
    const k = smooth(0.02, 0.22, t);
    out.lerpVectors(start, home, k);
    out.y += Math.sin(k * Math.PI) * 0.6;
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const a = smooth(0.1, 0.78, t) * Math.PI * 2;
    this.orbitA = a;
    const dist = f.portrait ? 21 : 15.5;
    const h = lerp(5.6, 6.6, Math.sin(a / 2));
    out.pos.set(Math.sin(a) * dist, h, Math.cos(a) * dist).add(this.origin);
    out.target.copy(NC).add(this.origin);
    out.target.y -= f.portrait ? 1.6 : 0.3;
    if (!f.portrait) {
      // Keep the N right of centre so the copy has the left.
      const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
      out.target.addScaledVector(right, -2.4);
      out.pos.addScaledVector(right, -2.4);
    }
    out.fov = 38;
  }

  onPointerDown(f: Frame) {
    if (this.dragEnabled()) {
      this.dragX = f.pointerPx.x;
      this.spinVel = 0;
    }
  }
  onPointerUp() {
    this.dragX = null;
  }

  private dragEnabled() {
    const t = this.engine.director.V - this.index;
    return t > 0.72 && t < 1;
  }

  onClick(ray: THREE.Raycaster) {
    const hit = ray.intersectObjects(this.pickables, true)[0];
    if (!hit) return false;
    let o: THREE.Object3D | null = hit.object;
    while (o && o.userData.slug == null) o = o.parent;
    if (!o) return false;
    shared.navigate?.(`/services/${o.userData.slug}`);
    return true;
  }

  update(t: number, f: Frame) {
    this.N.setRange(0, smooth(-0.25, 0.25, t));
    this.N.glow.value = this.engine.dotHover;
    this.N.group.rotation.y = Math.sin(f.time * 0.3) * 0.08;
    shared.orbitDeg = clamp((this.orbitA / (Math.PI * 2)) * 360, 0, 360);

    // Drag the ring with inertia once the orbit is complete
    if (this.dragX != null) {
      const dx = f.pointerPx.x - this.dragX;
      this.dragX = f.pointerPx.x;
      this.spinVel = (dx / f.width) * 6 / Math.max(f.dt, 1 / 120);
    } else this.spinVel = damp(this.spinVel, 0, 1.6, f.dt);
    this.spin += this.spinVel * f.dt + f.dt * 0.04;
    this.ring.rotation.y = this.spin;

    // Hover a diorama: it lifts and glows
    let hov = -1;
    if (f.pointerActive && t > 0 && t < 1) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(f.pointer, f.camera);
      const hit = ray.intersectObjects(this.pickables, true)[0];
      let o: THREE.Object3D | null = hit?.object ?? null;
      while (o && o.userData.k == null) o = o.parent;
      hov = o ? (o.userData.k as number) : -1;
    }
    if (hov !== this.hovered && hov >= 0) shared.sfx?.("tick");
    this.hovered = hov;
    this.cursorMode = hov >= 0 ? "view" : this.dragEnabled() ? "drag" : "default";
    this.minis.forEach((m, k) => {
      const on = k === hov ? 1 : 0;
      m.lift = damp(m.lift, on, 6, f.dt);
      m.glow.value = m.lift * 0.6;
      m.group.position.y = 0.12 + m.lift * 0.35;
      m.group.children.forEach((c, i) => i > 0 && (c.rotation.y += f.dt * 0.2 * (1 + m.lift * 3)));
    });
    void PAL;
    void DOT_R;
  }
}
