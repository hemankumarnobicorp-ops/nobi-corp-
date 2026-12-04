/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import { uv, time, float, abs, sin, smoothstep, mix, color, fract, vec2, distance, uniform, max } from "three/tsl";
import { Chapter, Frame, Pose, DOT_R, frameSubject, smooth, damp, lerp, clamp } from "../engine/core";
import { PAL, U, clayMaterial, coneMaterial, addEdges } from "../materials";
import { TIERS } from "../engine/quality";
import { shared } from "@/lib/shared";

const UPV = new THREE.Vector3(0, 1, 0);

function trussSegments(a: THREE.Vector3, b: THREE.Vector3, size: number, step: number) {
  const d = b.clone().sub(a);
  const len = d.length();
  d.normalize();
  const ref = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UPV;
  const u = new THREE.Vector3().crossVectors(d, ref).normalize().multiplyScalar(size / 2);
  const v = new THREE.Vector3().crossVectors(d, u).normalize().multiplyScalar(size / 2);
  const corners = [u.clone().add(v), u.clone().sub(v), u.clone().negate().sub(v), u.clone().negate().add(v)];
  const n = Math.max(1, Math.round(len / step));
  const segs: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < n; i++) {
    const p0 = a.clone().addScaledVector(d, (i / n) * len);
    const p1 = a.clone().addScaledVector(d, ((i + 1) / n) * len);
    for (let k = 0; k < 4; k++) {
      segs.push([p0.clone().add(corners[k]), p1.clone().add(corners[k])]);
      const c0 = corners[k],
        c1 = corners[(k + 1) % 4];
      segs.push(i % 2 ? [p0.clone().add(c0), p1.clone().add(c1)] : [p0.clone().add(c1), p1.clone().add(c0)]);
    }
  }
  return segs;
}

function instancedSegments(segs: [THREE.Vector3, THREE.Vector3][], radius: number, mat: THREE.Material) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, mat, segs.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  segs.forEach(([a, b], i) => {
    const d = b.clone().sub(a);
    q.setFromUnitVectors(UPV, d.clone().normalize());
    s.set(radius, d.length(), radius);
    m.compose(a, q, s);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.count = 0;
  mesh.frustumCulled = false;
  return mesh;
}

interface Spot {
  light: THREE.SpotLight;
  cone: THREE.Mesh;
  home: THREE.Vector3;
  on: number;
  fired: boolean;
}

/** 06 · Event Management (the night chapter). */
export class Events extends Chapter {
  private truss!: THREE.InstancedMesh;
  private trussTotal = 0;
  private booth = new THREE.Group();
  private boothFrame!: THREE.InstancedMesh;
  private boothTotal = 0;
  private boothGlow = uniform(0);
  private spots: Spot[] = [];
  private follow!: Spot;
  private crowd!: THREE.InstancedMesh;
  private crowdData: { x: number; z: number; ph: number; h: number }[] = [];
  private led = uniform(0);
  private confetti!: THREE.InstancedMesh;
  private conf: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3 }[] = [];
  private show = 0;
  private showFired = false;
  private amt = [0, 0];
  private P = new THREE.Vector3(0, 0.6, -1);
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "events", origin);
    this.cursorMode = "spot";
  }

  build() {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    // Stage
    const stageMat = new THREE.MeshStandardNodeMaterial({ color: 0x1a1d23, roughness: 0.35, metalness: 0.2 });
    const stage = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 4.6), stageMat);
    stage.position.set(0, 0.3, -2.6);
    stage.receiveShadow = true;
    addEdges(stage, 0.35, 30, 0x5b6b7a);
    this.group.add(stage);

    // Truss rig, built line by line
    const H = 5.2;
    const segs = [
      ...trussSegments(V(-5, 0, -1), V(-5, H, -1), 0.3, 0.3),
      ...trussSegments(V(5, 0, -1), V(5, H, -1), 0.3, 0.3),
      ...trussSegments(V(-5, H, -1), V(5, H, -1), 0.3, 0.3),
      ...trussSegments(V(-5, 0, -4.6), V(-5, H, -4.6), 0.3, 0.3),
      ...trussSegments(V(5, 0, -4.6), V(5, H, -4.6), 0.3, 0.3),
      ...trussSegments(V(-5, H, -4.6), V(5, H, -4.6), 0.3, 0.3),
      ...trussSegments(V(-5, H, -1), V(-5, H, -4.6), 0.3, 0.3),
      ...trussSegments(V(5, H, -1), V(5, H, -4.6), 0.3, 0.3),
    ];
    const trussMat = new THREE.MeshStandardNodeMaterial({ color: 0xa9b0ba, roughness: 0.35, metalness: 0.85 });
    trussMat.emissiveNode = color(0x2f6f8a).mul((U.night as any).mul(0.35));
    this.truss = instancedSegments(segs, 0.014, trussMat);
    this.trussTotal = segs.length;
    this.group.add(this.truss);

    // LED wall: abstract line visuals (swap for a Seedance loop later: see ASSETS.md)
    const ledMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const p: any = uv();
    const t: any = time;
    let lines: any = float(0);
    for (let k = 0; k < 5; k++) {
      const y: any = float(0.5).add(sin(p.x.mul(5 + k).add(t.mul(0.35 + k * 0.07)).add(k * 1.3)).mul(0.28));
      lines = max(lines, float(1).sub(smoothstep(0.0, 0.012, abs(p.y.sub(y)))));
    }
    const sweep: any = float(1).sub(smoothstep(0.0, 0.18, abs(fract(t.mul(0.07)).sub(p.x)))).mul(0.25);
    const rp: any = vec2(fract(t.mul(0.05)), float(0.5).add(sin(fract(t.mul(0.05)).mul(5).add(t.mul(0.35))).mul(0.28)));
    const rider: any = float(1).sub(smoothstep(0.0, 0.03, distance(p.mul(vec2(3.2, 1)), rp.mul(vec2(3.2, 1)))));
    const bright: any = (this.led as any).mul(U.night);
    ledMat.colorNode = mix(color(0x06080b), color(0xd8e4ee), lines.mul(0.85).add(sweep))
      .add(color(0xffffff).mul(rider.mul(1.6))) // a white rider: the only red is the dot
      .mul(bright.mul(1.1).add(0.05));
    const led = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 3.3, 64, 1, true, Math.PI - 0.5, 1.0), ledMat);
    led.position.set(0, 2.4, 4.2);
    this.group.add(led);

    // Exhibition booth (stage right)
    this.booth.position.set(8.2, 0, 1.4);
    const bp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 3.2), clayMaterial(0xe9ebf0, 0.6));
    bp.position.y = 0.07;
    const wallMat = new THREE.MeshStandardNodeMaterial({ color: PAL.teal, roughness: 0.4 });
    wallMat.emissiveNode = color(PAL.teal).mul((this.boothGlow as any).mul(1.5));
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 0.1), wallMat);
    wall.position.set(0, 1.39, -1.55);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 3.2), clayMaterial(0xe9ebf0, 0.6));
    side.position.set(-1.85, 1.39, 0);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.6), clayMaterial(0xf4f5f8, 0.4));
    counter.position.set(0.3, 0.64, 0.6);
    [bp, wall, side, counter].forEach((m) => {
      addEdges(m, 0.45, 30, 0x9fb4c4);
      this.booth.add(m);
    });
    const bsegs = [
      ...trussSegments(V(-1.9, 2.75, 1.6), V(1.9, 2.75, 1.6), 0.18, 0.22),
      ...trussSegments(V(1.9, 0.14, 1.6), V(1.9, 2.75, 1.6), 0.18, 0.22),
    ];
    this.boothFrame = instancedSegments(bsegs, 0.01, trussMat);
    this.boothTotal = bsegs.length;
    this.booth.add(this.boothFrame);
    this.group.add(this.booth);

    // Spotlights on the front truss
    const nSpots = TIERS[this.engine.tier].spots;
    for (let k = 0; k < nSpots; k++) {
      const x = lerp(-4, 4, nSpots === 1 ? 0.5 : k / (nSpots - 1));
      const s = this.makeSpot(V(x, H - 0.25, -1), V(x * 0.55, 0.6, -2.6), 0.3);
      this.spots.push(s);
    }
    this.follow = this.makeSpot(V(0, 8, 7.5), V(0, 0.6, -1), 0.16);

    // Crowd
    const nCrowd = Math.round(220 * TIERS[this.engine.tier].particles);
    const crowdMat = new THREE.MeshStandardNodeMaterial({ color: 0x1b1e25, roughness: 0.55, metalness: 0.1 });
    this.crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.55, 4, 10), crowdMat, nCrowd);
    this.crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < nCrowd; i++) {
      let x = 0,
        z = 0;
      do {
        x = (Math.random() - 0.5) * 12.5;
        z = 1.6 + Math.random() * 7.5;
      } while (Math.abs(x + 0.6) < 0.55);
      this.crowdData.push({ x, z, ph: Math.random() * 10, h: 0.92 + Math.random() * 0.18 });
    }
    this.group.add(this.crowd);

    // Confetti for the show moment (no red: the red is the dot's)
    const nConf = 360;
    this.confetti = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.06, 0.1),
      new THREE.MeshStandardNodeMaterial({ roughness: 0.5, side: THREE.DoubleSide }),
      nConf
    );
    const cols = [0xffffff, 0xf4e6ea, 0x20576e, 0xdfe7ee];
    const c = new THREE.Color();
    for (let i = 0; i < nConf; i++) {
      this.confetti.setColorAt(i, c.setHex(cols[i % cols.length]));
      this.conf.push({ p: new THREE.Vector3(0, -10, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() });
    }
    this.confetti.count = 0;
    this.confetti.frustumCulled = false;
    this.group.add(this.confetti);

    this.linePoints = [this.w(-6, 1.4, 12), this.w(-2.2, 1.1, 4.5), this.w(0, 0.6 + DOT_R, -0.45)];
  }

  private makeSpot(pos: THREE.Vector3, target: THREE.Vector3, angle: number): Spot {
    const light = new THREE.SpotLight(0xfff1e0, 0, 22, angle, 0.55, 1.1);
    // Lights live at the scene root so the light count never changes (no shader recompiles).
    light.position.copy(pos).add(this.origin);
    light.target.position.copy(target).add(this.origin);
    this.engine.scene.add(light, light.target);
    const len = 1;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(Math.tan(angle) * len, len, 36, 1, true).translate(0, -len / 2, 0),
      coneMaterial()
    );
    cone.position.copy(pos);
    cone.renderOrder = 4;
    this.group.add(cone);
    return { light, cone, home: target.clone(), on: 0, fired: false };
  }

  private aim(s: Spot, target: THREE.Vector3, k: number) {
    s.light.target.position.copy(target).add(this.origin);
    const d = target.clone().sub(s.cone.position);
    const len = d.length();
    s.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
    s.cone.scale.set(len, len, len);
    (s.cone.material as any).userData.k.value = k;
    s.cone.visible = k > 0.01;
  }

  dot(_t: number, out: THREE.Vector3) {
    out.copy(this.w(0, 0.6 + DOT_R, -0.45));
    out.y += Math.abs(Math.sin(this.engine.frame.time * 2.2)) * 0.04 * this.show;
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.w(1.4, 2.3, -1.6);
    const a = lerp(-0.14, 0.08, clamp(t));
    frameSubject(c, new THREE.Vector3(Math.sin(a), 0.16, Math.cos(a)), lerp(13.5, 11, smooth(0, 0.7, t)), f.portrait ? 0 : 2.6, f, out, 38);
  }

  onPointerDown() {
    this.showFired = false;
  }

  update(t: number, f: Frame) {
    const night = f.night;
    const hv = f.hover;
    this.amt = this.amt.map((a, i) => damp(a, hv === i ? 1 : 0, 5, f.dt));

    // Rig and booth draw themselves line by line
    this.truss.count = Math.floor(this.trussTotal * smooth(-0.15, 0.32, t));
    this.boothFrame.count = Math.floor(this.boothTotal * smooth(0.25, 0.5, t));
    this.boothGlow.value = this.amt[1] * 0.6;

    // Show moment: press and hold
    const held = this.engine.heldFor();
    const showOn = held > 0.3 && t < 0.95;
    this.show = damp(this.show, showOn ? 1 : 0, showOn ? 6 : 1.5, f.dt);
    if (showOn && !this.showFired) {
      this.showFired = true;
      this.spawnConfetti();
      shared.sfx?.("hit");
    }
    this.led.value = damp(this.led.value, smooth(0.15, 0.35, t) * (1 + this.amt[0] * 0.6 + this.show * 0.8), 4, f.dt);

    // Spots switch on one by one, with a hit on each
    const spots = this.spots;
    spots.forEach((s, k) => {
      const on = t > 0.12 + k * 0.055 ? 1 : 0;
      if (on && !s.fired && f.entered && t < 0.9) {
        s.fired = true;
        shared.sfx?.("hit");
      }
      if (!on) s.fired = false;
      s.on = damp(s.on, on, 10, f.dt);
      const tgt = s.home.clone();
      if (this.amt[1] > 0.01 && k >= spots.length - 3) tgt.lerp(new THREE.Vector3(8.2, 1.0, 1.2), this.amt[1]);
      if (this.amt[0] > 0.01) tgt.lerp(new THREE.Vector3(0, 0.6, -1.6), this.amt[0] * 0.6);
      if (this.show > 0.01) {
        tgt.x += Math.sin(f.time * 2.4 + k * 1.3) * 3.2 * this.show;
        tgt.z += Math.cos(f.time * 1.9 + k) * 2 * this.show;
      }
      s.light.intensity = 75 * s.on * night;
      this.aim(s, tgt, s.on * night * (0.9 + this.show * 0.4));
    });

    // Follow spot = the cursor
    const fs = this.follow;
    if (f.pointerActive && !f.reduced) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(f.pointer, f.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(this.origin.y + 0.6));
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(plane, hit)) {
        hit.sub(this.origin);
        hit.x = clamp(hit.x, -7, 10);
        hit.z = clamp(hit.z, -4, 6);
        this.P.lerp(hit, 1 - Math.exp(-10 * f.dt));
      }
    } else {
      this.P.set(Math.sin(f.time * 0.5) * 3.5, 0.6, -1.4 + Math.cos(f.time * 0.4) * 1.2);
    }
    const fOn = smooth(0.08, 0.2, t) * night;
    fs.light.intensity = 140 * fOn;
    this.aim(fs, this.P, fOn * 1.1);

    // Crowd idle
    const n = this.crowd.count;
    for (let i = 0; i < n; i++) {
      const d = this.crowdData[i];
      const bob = Math.sin(f.time * (2 + this.show * 4) + d.ph) * (0.025 + this.show * 0.06);
      this.m4.makeScale(1, d.h, 1).setPosition(d.x, 0.45 * d.h + 0.17 + bob, d.z);
      this.crowd.setMatrixAt(i, this.m4);
    }
    this.crowd.instanceMatrix.needsUpdate = true;

    this.updateConfetti(f.dt);
  }

  private spawnConfetti() {
    this.conf.forEach((c) => {
      c.p.set((Math.random() - 0.5) * 10, 5.2 + Math.random() * 1.5, -1 - Math.random() * 3.6 + Math.random() * 5);
      c.v.set((Math.random() - 0.5) * 1.2, Math.random() * 1.5, (Math.random() - 0.5) * 1.2);
      c.w.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    });
    this.confetti.count = this.conf.length;
  }

  private updateConfetti(dt: number) {
    if (!this.confetti.count) return;
    let alive = 0;
    this.conf.forEach((c, i) => {
      c.v.y -= 2.2 * dt;
      c.v.multiplyScalar(1 - 1.6 * dt);
      c.v.x += Math.sin(c.p.y * 3 + i) * 0.6 * dt;
      c.p.addScaledVector(c.v, dt);
      c.r.x += c.w.x * dt;
      c.r.y += c.w.y * dt;
      if (c.p.y > 0) alive++;
      this.q.setFromEuler(this.e.set(c.r.x, c.r.y, c.r.z));
      this.m4.compose(c.p, this.q, new THREE.Vector3(1, 1, 1));
      this.confetti.setMatrixAt(i, this.m4);
    });
    this.confetti.instanceMatrix.needsUpdate = true;
    if (!alive) this.confetti.count = 0;
  }
}
