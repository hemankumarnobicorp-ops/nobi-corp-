import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, DOT_R, frameSubject, smooth, clamp, damp, easeOut, lerp, DrawTube, newPose } from "../engine/core";
import { lineMaterial, shaftMaterial, PAL } from "../materials";
import { Monogram3D } from "./Monogram3D";
import { monogram } from "@/content/monogram";
import { shared } from "@/lib/shared";

const S = 1.25;
const CENTER = new THREE.Vector3(0, 1.85, 0);

/**
 * 01 · Hero. The N floats in the mist; the cursor draws with Nobi's pen; on scroll the dot
 * drops off the logo, bounces on the grid and rolls away while the N unspools into the thread.
 */
export class Hero extends Chapter {
  N!: Monogram3D;
  private tether!: DrawTube;
  private trail!: Trail;
  private shafts: THREE.Mesh[] = [];
  private land = new THREE.Vector3(0.55, DOT_R, 1.0);
  private tmp = new THREE.Vector3();
  private A = newPose();
  private B = newPose();
  private rot = new THREE.Vector2();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "hero", origin);
  }

  build() {
    this.N = new Monogram3D(S);
    this.N.group.position.copy(CENTER);
    this.group.add(this.N.group);

    // Thread from the N's tail down to where the dot lands
    const tail = this.N.tailLocal().add(CENTER);
    const curve = new THREE.CatmullRomCurve3([
      tail,
      tail.clone().add(new THREE.Vector3(0.35, -0.35, 0.3)),
      new THREE.Vector3(0.6, 0.35, 0.85),
      this.land.clone(),
    ]);
    this.tether = new DrawTube(curve, 120, 0.024, lineMaterial({ freq: 2, speed: 0.4 }), 6);
    this.tether.setProgress(0);
    this.group.add(this.tether);

    // Soft volumetric shafts behind the N
    const shaftGeo = new THREE.PlaneGeometry(1.6, 11);
    [
      [-1.2, 4.6, -4, 0.45, 0.16],
      [1.1, 4.8, -3.2, 0.42, 0.22],
      [2.9, 4.4, -5, 0.5, 0.14],
      [4.6, 4.2, -6.5, 0.46, 0.12],
    ].forEach(([x, y, z, rz, k]) => {
      const m = new THREE.Mesh(shaftGeo, shaftMaterial(k));
      m.position.set(x, y, z);
      m.rotation.z = rz;
      m.renderOrder = 2;
      this.shafts.push(m);
      this.group.add(m);
    });

    this.trail = new Trail();
    this.group.add(this.trail.mesh);

    this.linePoints = [this.land.clone(), new THREE.Vector3(0.25, DOT_R, -3.6), new THREE.Vector3(-0.3, 0.9, -9.5)];
  }

  /** Projected bounds of the N's logo box (CSS px) for the preloader handoff. */
  screenRect() {
    const cam = this.engine.camera;
    const f = this.engine.frame;
    const [vx, vy, vw, vh] = [-0.8, -1.12, 1.6, 2.24];
    const pts = [
      [vx, -vy],
      [vx + vw, -vy],
      [vx, -(vy + vh)],
      [vx + vw, -(vy + vh)],
    ].map(([x, y]) => this.N.group.localToWorld(new THREE.Vector3(x * S, y * S, 0)).project(cam));
    const xs = pts.map((p) => (p.x * 0.5 + 0.5) * f.width);
    const ys = pts.map((p) => (-p.y * 0.5 + 0.5) * f.height);
    const x = Math.min(...xs),
      y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }

  private nDot(out: THREE.Vector3) {
    return this.N.group.localToWorld(this.N.dotLocal(out));
  }

  dot(t: number, out: THREE.Vector3) {
    if (t < 0.14) return !!this.nDot(out);
    if (t < 0.42) {
      const s = (t - 0.14) / 0.28;
      const p0 = this.nDot(this.tmp);
      out.x = lerp(p0.x, this.land.x, easeOut(s));
      out.z = lerp(p0.z, this.land.z, easeOut(s));
      if (s < 0.62) out.y = lerp(p0.y, DOT_R, (s / 0.62) ** 2);
      else {
        const k = (s - 0.62) / 0.38;
        out.y = DOT_R + 0.55 * 4 * k * (1 - k);
      }
      return true;
    }
    const tw = this.engine.director.tw(0);
    const d = this.engine.director;
    d.curve.getPointAt(lerp(this.uStart, this.uEnd, clamp((t - 0.42) / Math.max(0.05, tw - 0.42))), out);
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    // Idle: the N sits right of centre, the headline owns the left.
    frameSubject(CENTER.clone().add(this.origin), new THREE.Vector3(0, 0.03, 1), 7.9, f.portrait ? 0 : 2.1, f, this.A, 35);
    if (f.portrait) this.A.target.y -= 0.9;
    const w = smooth(0.12, 0.55, t);
    if (w <= 0) {
      out.pos.copy(this.A.pos);
      out.target.copy(this.A.target);
      out.fov = this.A.fov;
      return;
    }
    // Follow the dot as it drops and rolls.
    this.dot(Math.min(t, this.engine.director.tw(0)), this.tmp);
    frameSubject(this.tmp, new THREE.Vector3(-0.35, 0.42, 1), 5.2, f.portrait ? 0 : 0.8, f, this.B, 38);
    out.pos.lerpVectors(this.A.pos, this.B.pos, w);
    out.target.lerpVectors(this.A.target, this.B.target, w);
    out.fov = lerp(this.A.fov, this.B.fov, w);
  }

  update(t: number, f: Frame) {
    const live = f.entered && !f.reduced;
    // Tilt toward the cursor (damped), gentle float.
    const tx = live && t < 0.5 ? f.pointer.x * 0.34 : 0;
    const ty = live && t < 0.5 ? -f.pointer.y * 0.16 : 0;
    this.rot.x = damp(this.rot.x, ty, 3, f.dt);
    this.rot.y = damp(this.rot.y, tx, 3, f.dt);
    this.N.group.rotation.set(this.rot.x, this.rot.y, 0);
    this.N.group.position.y = CENTER.y + (live ? Math.sin(f.time * 0.9) * 0.035 : 0);

    // Unspool: the N's line pays out behind the dot.
    const un = smooth(0.32, 1.05, t);
    this.N.setRange(un, 1);
    this.N.glow.value = this.engine.dotHover;
    this.tether.setProgress(smooth(0.16, 0.4, t));

    // Cursor pen trail (hero only, fine pointers)
    const drawing = live && t < 0.35 && f.pointerActive;
    if (drawing) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(f.pointer, f.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(this.origin.z + 1.6));
      const hit = ray.ray.intersectPlane(plane, this.tmp);
      if (hit) this.trail.push(this.group.worldToLocal(hit.clone()));
    }
    this.trail.update(f.dt);

    const fade = 1 - smooth(0.2, 0.6, t);
    for (const s of this.shafts) ((s.material as THREE.Material).userData.k as { value: number }).value = 0.18 * fade;
    shared.dotScreen.visible = shared.dotScreen.visible && t < 0.6;
  }
}

/** A decaying ribbon from the last 40 pointer samples: drawing with Nobi's pen. */
class Trail {
  readonly mesh: THREE.Mesh;
  private pts: { p: THREE.Vector3; age: number }[] = [];
  private pos: Float32Array;
  private geo: THREE.BufferGeometry;
  private max = 40;
  private life = 1.1;

  constructor() {
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.max * 2 * 3);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < this.max - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo.setIndex(idx);
    const mat = new THREE.MeshBasicNodeMaterial({ color: PAL.graphite, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  push(p: THREE.Vector3) {
    const last = this.pts[this.pts.length - 1];
    if (last && last.p.distanceTo(p) < 0.025) return;
    this.pts.push({ p: p.clone(), age: 0 });
    if (this.pts.length > this.max) this.pts.shift();
  }

  update(dt: number) {
    for (const q of this.pts) q.age += dt;
    while (this.pts.length && this.pts[0].age > this.life) this.pts.shift();
    const n = this.pts.length;
    const pos = this.pos;
    for (let i = 0; i < this.max; i++) {
      const k = Math.min(i, n - 1);
      if (n < 2) {
        pos.fill(0);
        break;
      }
      const p = this.pts[k].p;
      const a = this.pts[Math.max(0, k - 1)].p,
        b = this.pts[Math.min(n - 1, k + 1)].p;
      let tx = b.x - a.x,
        ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const life = 1 - this.pts[k].age / this.life;
      const w = i < n ? 0.016 * life * Math.sqrt(k / Math.max(1, n - 1)) : 0;
      pos[i * 6 + 0] = p.x - ty * w;
      pos[i * 6 + 1] = p.y + tx * w;
      pos[i * 6 + 2] = p.z;
      pos[i * 6 + 3] = p.x + ty * w;
      pos[i * 6 + 4] = p.y - tx * w;
      pos[i * 6 + 5] = p.z;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.mesh.visible = n > 1;
  }
}

export { monogram };
