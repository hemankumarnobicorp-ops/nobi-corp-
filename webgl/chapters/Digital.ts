import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, DrawTube, frameSubject, smooth, damp, lerp, clamp } from "../engine/core";
import { PAL, lineMaterial } from "../materials";
import { canvasTexture } from "../engine/text";
import { TIERS } from "../engine/quality";
import { shared } from "@/lib/shared";

type CardKind = "web" | "phone" | "search" | "seo";
interface Card {
  kind: CardKind;
  group: THREE.Group;
  plane: THREE.Mesh;
  w: number;
  h: number;
  base: THREE.Vector3;
  rot: THREE.Euler;
}

const K = new THREE.Vector3(0, 3, 0);

/** 05 · Digital Marketing: data particles assemble into concept screens and react to the cursor. */
export class Digital extends Chapter {
  private cards: Card[] = [];
  private count = 0;
  private inst!: THREE.InstancedMesh;
  private home!: Float32Array;
  private seed!: Float32Array;
  private face!: Uint8Array; // 1 = lands on a card face (dissolves into the content)
  private off!: Float32Array;
  private stream: THREE.Vector3[] = [];
  private graph!: DrawTube;
  private bursts: { m: THREE.Mesh; from: THREE.Vector3; t: number }[] = [];
  private burstPool: THREE.Mesh[] = [];
  private bubbles: THREE.Mesh[] = [];
  private beam!: THREE.Mesh;
  private wire!: THREE.LineSegments;
  private amt = [0, 0, 0, 0, 0, 0];
  private tmp = new THREE.Vector3();
  private P = new THREE.Vector3();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "digital", origin);
  }

  build() {
    const lm = lineMaterial({ freq: 3, speed: 0.5 });
    const defs: [CardKind, number, number, number, number, number, number, number][] = [
      ["web", 3.0, 1.9, 0.2, 0.7, -1.3, 0, 0.12],
      ["phone", 1.15, 2.3, 2.75, 0.15, 0.3, 0, -0.32],
      ["search", 1.7, 2.0, -2.2, 0.0, 0.0, 0, 0.35],
      ["seo", 2.6, 1.15, 0.5, -1.75, 0.9, -0.28, 0],
    ];
    for (const [kind, w, h, x, y, z, rx, ry] of defs) {
      const group = new THREE.Group();
      group.position.set(x, y, z).add(K);
      group.rotation.set(rx, ry, 0);
      const tex = canvasTexture(Math.round(w * 220), Math.round(h * 220), (c, W, H) => drawCard(kind, c, W, H));
      const mat = new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, opacity: 0 });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      group.add(plane);
      const frame = new THREE.Mesh(new THREE.TubeGeometry(roundedRect(w + 0.08, h + 0.08, 0.12), 200, 0.012, 5, true), lm);
      group.add(frame);
      this.group.add(group);
      this.cards.push({ kind, group, plane, w, h, base: group.position.clone(), rot: group.rotation.clone() });
      if (kind !== "seo") this.pickables.push(plane);
    }

    // SEO graph: a line chart literally drawn by the thread
    const seo = this.cards[3];
    const gp: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = -1.1 + (i / 24) * 2.2;
      const y = -0.42 + (i / 24) * 0.78 + Math.sin(i * 1.7) * 0.06 + (i > 16 ? (i - 16) * 0.015 : 0);
      gp.push(new THREE.Vector3(x, y, 0.03));
    }
    this.graph = new DrawTube(new THREE.CatmullRomCurve3(gp), 160, 0.022, lineMaterial({ freq: 2, speed: 0.9, pulse: 3.5 }), 6);
    seo.group.add(this.graph);

    // Particles
    this.count = Math.round(2600 * TIERS[this.engine.tier].particles);
    const n = this.count;
    this.home = new Float32Array(n * 3);
    this.seed = new Float32Array(n);
    this.face = new Uint8Array(n);
    this.off = new Float32Array(n * 3);
    const outlinePts: THREE.Vector3[] = [];
    for (const c of this.cards) {
      const curve = roundedRect(c.w + 0.08, c.h + 0.08, 0.12);
      c.group.updateMatrix();
      for (let i = 0; i < 160; i++) outlinePts.push(curve.getPointAt(i / 160).applyMatrix4(c.group.matrix));
    }
    for (let i = 0; i < n; i++) {
      this.seed[i] = Math.random();
      let p: THREE.Vector3;
      const r = Math.random();
      if (r < 0.55) p = outlinePts[Math.floor(Math.random() * outlinePts.length)].clone();
      else if (r < 0.7) {
        p = gp[Math.floor(Math.random() * gp.length)].clone();
        seo.group.updateMatrix();
        p.applyMatrix4(seo.group.matrix);
      } else {
        const c = this.cards[Math.floor(Math.random() * 3)];
        p = new THREE.Vector3((Math.random() - 0.5) * c.w, (Math.random() - 0.5) * c.h, 0.05).applyMatrix4(c.group.matrix);
        this.face[i] = 1;
      }
      p.x += (Math.random() - 0.5) * 0.04;
      p.y += (Math.random() - 0.5) * 0.04;
      this.home.set([p.x, p.y, p.z], i * 3);
    }
    // The stream stays right of the copy column, flowing in from behind the cards.
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3, 6, -14),
      new THREE.Vector3(-0.5, 5, -5),
      new THREE.Vector3(2, 2, 2.5),
      new THREE.Vector3(6, 4.5, 0.5),
      new THREE.Vector3(9, 2.5, -4),
      new THREE.Vector3(13, 4, -12),
    ]);
    for (let i = 0; i <= 512; i++) this.stream.push(streamCurve.getPointAt(i / 512));
    const pm = new THREE.MeshBasicNodeMaterial({ color: 0x4a515d });
    this.inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), pm, n);
    this.inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.inst.frustumCulled = false;
    this.group.add(this.inst);

    // Like bursts
    // White sparks, not red: only the dot is red. They pulse the dot when they reach it.
    const spark = new THREE.MeshBasicNodeMaterial({ color: 0xffffff });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), spark);
      m.visible = false;
      this.burstPool.push(m);
      this.group.add(m);
    }

    // 0 · Ideation bubbles
    const bm = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.12, 20, 14), bm);
      b.userData.s = Math.random();
      b.visible = false;
      this.bubbles.push(b);
      this.group.add(b);
    }
    // 2 · Website wireframe (layout blocks drawn line by line)
    const web = this.cards[0];
    const blocks = [
      [0, 0.82, 2.9, 0.16],
      [-0.55, 0.3, 1.6, 0.7],
      [0.85, 0.3, 1.0, 0.7],
      [-1.0, -0.5, 0.8, 0.6],
      [0, -0.5, 0.8, 0.6],
      [1.0, -0.5, 0.8, 0.6],
    ];
    const wp: number[] = [];
    for (const [x, y, w, h] of blocks) {
      const c = [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ];
      for (let i = 0; i < 4; i++) wp.push(c[i][0], c[i][1], 0.02, c[(i + 1) % 4][0], c[(i + 1) % 4][1], 0.02);
      wp.push(x - w / 2, y - h / 2, 0.02, x + w / 2, y + h / 2, 0.02);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
    this.wire = new THREE.LineSegments(wg, new THREE.LineBasicNodeMaterial({ color: PAL.teal }));
    this.wire.visible = false;
    web.group.add(this.wire);
    // 5 · Direct marketing beam
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 1, 8, 1, true).translate(0, 0.5, 0),
      new THREE.MeshBasicNodeMaterial({ color: 0xfff4f0, transparent: true, opacity: 0.9 })
    );
    this.beam.visible = false;
    this.group.add(this.beam);

    this.linePoints = [this.w(5, 2.0, 10), this.w(2.4, 3.1, 4.5), this.w(0.9, 2.65, 1.9)];
  }

  dot(_t: number, out: THREE.Vector3) {
    out.copy(K).add(new THREE.Vector3(0.9, -0.35, 1.9)).add(this.origin);
    out.y += Math.sin(this.engine.frame.time * 1.4) * 0.05;
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.w(0.3, 3, 0);
    const a = lerp(0.18, -0.08, clamp(t));
    frameSubject(c, new THREE.Vector3(Math.sin(a), 0.13, Math.cos(a)), lerp(11.2, 9.4, smooth(0, 0.6, t)), f.portrait ? 0 : 2.3, f, out, 36);
  }

  onClick(ray: THREE.Raycaster) {
    const hit = ray.intersectObjects(this.pickables, false)[0];
    if (!hit) return false;
    const from = hit.point.clone().sub(this.origin);
    for (let i = 0; i < 8; i++) {
      const m = this.burstPool.find((b) => !b.visible);
      if (!m) break;
      m.visible = true;
      this.bursts.push({ m, from: from.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 0)), t: -i * 0.04 });
    }
    shared.sfx?.("like");
    return true;
  }

  update(t: number, f: Frame) {
    const hv = f.hover;
    this.amt = this.amt.map((a, i) => damp(a, hv === i ? 1 : 0, 5, f.dt));
    const show = smooth(0.25, 0.45, t);

    // Cards: fade in when assembled, tilt toward the cursor, shuffle on hover
    this.cards.forEach((c, i) => {
      const mat = c.plane.material as THREE.MeshBasicNodeMaterial;
      mat.opacity = show * (c.kind === "web" ? 1 - this.amt[2] * 0.85 : 1);
      const shuffle = this.amt[1] * Math.sin(f.time * 2 + i * 1.7) * 0.35;
      c.group.position.copy(c.base).add(new THREE.Vector3(shuffle, Math.sin(f.time * 0.8 + i) * 0.05, this.amt[1] * Math.cos(f.time * 2 + i) * 0.3));
      c.group.rotation.x = c.rot.x + (f.reduced ? 0 : -f.pointer.y * 0.12);
      c.group.rotation.y = c.rot.y + (f.reduced ? 0 : f.pointer.x * 0.16);
    });
    this.graph.setProgress(smooth(0.3, 0.7, t));
    this.graph.scale.y = 1 + this.amt[3] * 0.5;

    // Pointer on the cluster plane (for repulsion)
    let hasP = false;
    if (f.pointerActive && !f.reduced) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(f.pointer, f.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(this.origin.z + K.z + 0.2));
      hasP = !!ray.ray.intersectPlane(plane, this.P);
      if (hasP) this.P.sub(this.origin);
    }

    // Particles: flow along the stream, then assemble; cursor repels them.
    const n = this.count;
    const arr = this.inst.instanceMatrix.array as Float32Array;
    const S = this.stream;
    const time = f.time;
    const promo = this.amt[4];
    for (let i = 0; i < n; i++) {
      const sd = this.seed[i];
      const a = smooth(0.04 + sd * 0.16, 0.24 + sd * 0.16, t);
      const s = (sd + time * 0.045 * (0.6 + sd)) % 1;
      const fi = s * 512;
      const i0 = Math.floor(fi);
      const fr = fi - i0;
      const p0 = S[i0],
        p1 = S[Math.min(512, i0 + 1)];
      const jx = Math.sin(time * 0.7 + sd * 40) * 0.7,
        jy = Math.cos(time * 0.6 + sd * 30) * 0.7,
        jz = Math.sin(time * 0.5 + sd * 20) * 0.7;
      let x = lerp(p0.x + (p1.x - p0.x) * fr + jx, this.home[i * 3], a);
      let y = lerp(p0.y + (p1.y - p0.y) * fr + jy, this.home[i * 3 + 1], a);
      let z = lerp(p0.z + (p1.z - p0.z) * fr + jz, this.home[i * 3 + 2], a);
      if (promo > 0.01) {
        const k = 1 + promo * 0.12 * Math.sin(time * 4 - sd * 6);
        x = K.x + (x - K.x) * k;
        y = K.y + (y - K.y) * k;
      }
      let ox = this.off[i * 3],
        oy = this.off[i * 3 + 1],
        oz = this.off[i * 3 + 2];
      if (hasP) {
        const dx = x + ox - this.P.x,
          dy = y + oy - this.P.y,
          dz = z + oz - this.P.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 1.4 && d > 1e-4) {
          const push = ((1.4 - d) / 1.4) ** 2 * 9 * f.dt;
          ox += (dx / d) * push;
          oy += (dy / d) * push;
          oz += (dz / d) * push * 0.5;
        }
      }
      const spring = 1 - Math.exp(-3 * f.dt);
      ox -= ox * spring;
      oy -= oy * spring;
      oz -= oz * spring;
      this.off[i * 3] = ox;
      this.off[i * 3 + 1] = oy;
      this.off[i * 3 + 2] = oz;
      const o = i * 16;
      // In flight they read as data; once home they settle into fine linework, and the ones
      // that land on a card face dissolve into its content.
      const sc = this.face[i] ? Math.max(0.001, 1 - a) : 1 - a * 0.45;
      arr[o] = arr[o + 5] = arr[o + 10] = sc;
      arr[o + 15] = 1;
      arr[o + 12] = x + ox;
      arr[o + 13] = y + oy;
      arr[o + 14] = z + oz;
    }
    this.inst.instanceMatrix.needsUpdate = true;

    // Like bursts travel back to the dot
    const dotLocal = this.engine.dot.position.clone().sub(this.origin);
    for (let k = this.bursts.length - 1; k >= 0; k--) {
      const b = this.bursts[k];
      b.t += f.dt / 0.9;
      const e = clamp(b.t);
      b.m.position.lerpVectors(b.from, dotLocal, e * e * (3 - 2 * e));
      b.m.position.y += Math.sin(e * Math.PI) * 0.6;
      b.m.scale.setScalar(b.t < 0 ? 0.001 : 1 - e * 0.6);
      if (b.t >= 1) {
        b.m.visible = false;
        this.bursts.splice(k, 1);
        this.engine.pulseDot();
      }
    }

    // Hover metaphors
    const phone = this.cards[1].group.position;
    this.bubbles.forEach((b) => {
      b.visible = this.amt[0] > 0.02;
      if (!b.visible) return;
      const s = (b.userData.s + time * 0.18) % 1;
      b.position.set(phone.x + Math.sin(s * 9 + b.userData.s * 20) * 0.6, phone.y + 1.0 + s * 2.4, phone.z + Math.cos(b.userData.s * 30) * 0.4);
      b.scale.setScalar(this.amt[0] * Math.sin(s * Math.PI));
    });
    this.wire.visible = this.amt[2] > 0.02;
    if (this.wire.visible) this.wire.geometry.setDrawRange(0, Math.floor(this.amt[2] * 60));
    this.beam.visible = this.amt[5] > 0.02;
    if (this.beam.visible) {
      const from = dotLocal;
      const to = phone.clone();
      const d = to.clone().sub(from);
      this.beam.position.copy(from);
      this.beam.scale.set(1, d.length() * this.amt[5], 1);
      this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
  }
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const pts = s.getSpacedPoints(120).map((p) => new THREE.Vector3(p.x, p.y, 0));
  return new THREE.CatmullRomCurve3(pts, true);
}

/** Concept UI for fictional brands, in the site palette. Clearly marked as concept work. */
function drawCard(kind: CardKind, c: CanvasRenderingContext2D, W: number, H: number) {
  const bg = "#F7F8FB",
    ink = "#2A2D34",
    soft = "#D7DAE3",
    teal = "#20576E",
    blush = "#F4E6EA";
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const bar = (x: number, y: number, w: number, h: number, col = soft) => {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, Math.min(h / 2, 8));
    c.fill();
  };
  const u = W / 100;
  if (kind === "web") {
    bar(4 * u, 4 * u, 12 * u, 3 * u, ink);
    for (let i = 0; i < 4; i++) bar((60 + i * 9) * u, 4.5 * u, 6 * u, 2 * u);
    bar(4 * u, 16 * u, 48 * u, 6 * u, ink);
    bar(4 * u, 25 * u, 40 * u, 6 * u, ink);
    bar(4 * u, 35 * u, 30 * u, 2.4 * u);
    bar(4 * u, 39 * u, 26 * u, 2.4 * u);
    bar(4 * u, 46 * u, 14 * u, 5 * u, teal);
    const g = c.createLinearGradient(56 * u, 14 * u, 96 * u, 52 * u);
    g.addColorStop(0, blush);
    g.addColorStop(1, "#C9D9E2");
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(56 * u, 14 * u, 40 * u, 40 * u * (H / W) * 1.6, 12);
    c.fill();
    for (let i = 0; i < 3; i++) bar((4 + i * 32) * u, H - 26 * u * (H / W) * 1.5, 28 * u, 18 * u * (H / W) * 1.5, "#ECEEF3");
  } else if (kind === "phone") {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(12 * u, 10 * u, 6 * u, 0, Math.PI * 2);
    c.fill();
    bar(22 * u, 7 * u, 40 * u, 3 * u, ink);
    bar(22 * u, 12 * u, 26 * u, 2.4 * u);
    const g = c.createLinearGradient(0, 20 * u, 0, 120 * u);
    g.addColorStop(0, "#C9D9E2");
    g.addColorStop(1, blush);
    c.fillStyle = g;
    c.fillRect(0, 20 * u, W, 100 * u);
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(10 * u, 100 * u);
    c.bezierCurveTo(40 * u, 40 * u, 60 * u, 110 * u, 90 * u, 50 * u);
    c.stroke();
    bar(6 * u, 126 * u, 8 * u, 8 * u, teal);
    bar(18 * u, 126 * u, 8 * u, 8 * u, soft);
    bar(6 * u, 140 * u, 80 * u, 3.5 * u);
    bar(6 * u, 147 * u, 60 * u, 3.5 * u);
    bar(6 * u, 160 * u, 88 * u, 30 * u, "#ECEEF3");
  } else if (kind === "search") {
    bar(6 * u, 6 * u, 88 * u, 9 * u, "#ECEEF3");
    c.strokeStyle = soft;
    c.lineWidth = 2;
    c.strokeRect(6 * u, 6 * u, 88 * u, 9 * u);
    for (let i = 0; i < 5; i++) {
      const y = (24 + i * 21) * u;
      bar(6 * u, y, 30 * u, 2.4 * u, "#8A909C");
      bar(6 * u, y + 4 * u, (i === 0 ? 70 : 55 + ((i * 13) % 25)) * u, 4 * u, i === 0 ? teal : "#3E5A6B");
      bar(6 * u, y + 11 * u, 84 * u, 2.4 * u);
      bar(6 * u, y + 15 * u, 64 * u, 2.4 * u);
    }
  } else {
    c.strokeStyle = soft;
    c.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      c.beginPath();
      c.moveTo(0, (i * H) / 6);
      c.lineTo(W, (i * H) / 6);
      c.stroke();
    }
    bar(4 * u, 6 * u, 18 * u, 4 * u, ink);
  }
  c.fillStyle = "#8A909C";
  c.font = `${Math.round(3.2 * u)}px monospace`;
  c.fillText("CONCEPT", W - 18 * u, H - 3 * u);
}
