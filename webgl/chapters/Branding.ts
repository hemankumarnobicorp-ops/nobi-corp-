/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import {
  uniform, positionLocal, smoothstep, float, mix, abs, fract, max, step, vec3, color, uv, atan, floor, hash, sin, time, clamp as tslClamp,
} from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Chapter, Frame, Pose, DrawTube, DOT_R, frameSubject, smooth, damp, lerp, clamp, resample } from "../engine/core";
import { PAL, clayMaterial, addEdges, lineMaterial } from "../materials";
import { MARKS } from "../geo/marks";

const H = 4.6;
const BASE = 0.25;

interface Finish { a: number; b: number; rough: number; metal: number; win: number; grid: number }
const FINISH: Finish[] = [
  { a: 0x20576e, b: 0x1b2730, rough: 0.28, metal: 0.25, win: 0, grid: 0 }, // default / brand building / strategy
  { a: 0x20576e, b: 0x1b2730, rough: 0.28, metal: 0.25, win: 0, grid: 0 },
  { a: 0x1b2633, b: 0x445669, rough: 0.07, metal: 0.85, win: 1, grid: 0 }, // corporate tower
  { a: 0xf4f7f9, b: 0xd9ecf1, rough: 0.35, metal: 0, win: 0, grid: 1 }, // healthcare / IT
  { a: 0xf4e6ea, b: 0x20576e, rough: 0.4, metal: 0.05, win: 0, grid: 0 }, // promotional
  { a: 0x2a2d34, b: 0x20576e, rough: 0.3, metal: 0.4, win: 0, grid: 0 }, // advertising
  { a: 0x14171c, b: 0x2a2d34, rough: 0.3, metal: 0.3, win: 0, grid: 0 }, // film
];

/** 04 · Branding: the Brand Forge. Clay → brand as the thread wraps the monolith. */
export class Branding extends Chapter {
  private table = new THREE.Group();
  private mono!: THREE.Mesh;
  private wrapTube!: DrawTube;
  private wrapH = uniform(-H / 2);
  private colA = uniform(new THREE.Color(FINISH[0].a));
  private colB = uniform(new THREE.Color(FINISH[0].b));
  private rough = uniform(0.28);
  private metal = uniform(0.25);
  private win = uniform(0);
  private grid = uniform(0);
  private marks: THREE.Group[] = [];
  private markAmt: number[] = [];
  private film = new THREE.Group();
  private billboards = new THREE.Group();
  private bbAmt = 0;
  private promoRing!: THREE.Mesh;
  private spin = 0;
  private tmpC = new THREE.Color();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "branding", origin);
  }

  build() {
    this.group.add(this.table);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.32, BASE, 96), clayMaterial(PAL.clay, 0.8));
    disc.position.y = BASE / 2;
    disc.castShadow = disc.receiveShadow = true;
    addEdges(disc, 0.35, 30);
    this.table.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.006, 6, 160), lineMaterial({ freq: 3 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = BASE + 0.005;
    this.table.add(ring);

    // Monolith with the clay → brand material
    const m = new THREE.MeshStandardNodeMaterial();
    const yl: any = (positionLocal as any).y;
    const below: any = float(1).sub(smoothstep((this.wrapH as any).sub(0.025), (this.wrapH as any).add(0.025), yl));
    const k: any = tslClamp(yl.add(H / 2).div(H), 0, 1);
    let brand: any = mix(this.colA, this.colB, k);
    const wx: any = abs(fract((positionLocal as any).x.mul(5.5).add((positionLocal as any).z.mul(5.5))).sub(0.5));
    const wy: any = abs(fract(yl.mul(5)).sub(0.5));
    const winLines: any = step(0.4, max(wx, wy));
    brand = mix(brand, brand.mul(1.9).add(0.05), winLines.mul(this.win));
    const gx: any = abs(fract((positionLocal as any).x.mul(8).add((positionLocal as any).z.mul(8))).sub(0.5));
    const gy: any = abs(fract(yl.mul(8)).sub(0.5));
    const gridLines: any = step(0.45, max(gx, gy));
    brand = mix(brand, color(PAL.teal), gridLines.mul(this.grid).mul(0.6));
    m.colorNode = mix(color(PAL.clay), brand, below);
    m.roughnessNode = mix(float(0.86), this.rough, below);
    m.metalnessNode = mix(float(0), this.metal, below);
    const seam: any = float(1).sub(smoothstep(0.0, 0.05, abs(yl.sub(this.wrapH))));
    m.emissiveNode = vec3(1, 0.97, 0.95).mul(seam.mul(1.4));
    this.mono = new THREE.Mesh(new THREE.BoxGeometry(1.5, H, 0.7), m);
    this.mono.position.y = BASE + H / 2;
    this.mono.castShadow = this.mono.receiveShadow = true;
    addEdges(this.mono, 0.4);
    this.table.add(this.mono);

    // The thread wraps the monolith like a spool
    const pts: THREE.Vector3[] = [];
    const turns = 11;
    for (let i = 0; i <= 600; i++) {
      const t = i / 600;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.98, -H / 2 + t * H, Math.sin(a) * 0.6));
    }
    this.wrapTube = new DrawTube(new THREE.CatmullRomCurve3(pts), 1400, 0.018, lineMaterial({ freq: 30, speed: 0.6 }), 5);
    this.mono.add(this.wrapTube);

    // Invented monoline marks, one per scroll step, on the monolith's face
    const markMat = new THREE.MeshStandardNodeMaterial({ color: 0xf6f7fa, roughness: 0.35, metalness: 0.1 });
    markMat.emissiveNode = vec3(0.35, 0.36, 0.38);
    for (const mk of MARKS) {
      const v = resample(mk.pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), 0.06);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, false, "centripetal"), 260, 0.045, 6), markMat);
      const g = new THREE.Group();
      g.add(tube);
      g.scale.setScalar(0.001);
      g.position.set(0, 0.95, 0.36);
      this.mono.add(g);
      this.marks.push(g);
      this.markAmt.push(0);
    }

    this.buildFilm();
    this.buildBillboards();
    this.promoRing = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.012, 6, 160), lineMaterial({ freq: 8, speed: 1.2, pulse: 4 }));
    this.promoRing.rotation.x = Math.PI / 2;
    this.promoRing.position.y = 0.05;
    this.group.add(this.promoRing);

    this.linePoints = [this.w(5, 1.4, 10), this.w(2.2, 3.2, 4), this.w(0, BASE + H + DOT_R + 0.02, 0)];
  }

  private buildFilm() {
    const R = 3.85,
      N = 16;
    const band = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true });
    const u: any = uv();
    const holes: any = step(0.42, abs(fract(u.x.mul(N * 7)).sub(0.5))).oneMinus();
    const edge: any = step(u.y, 0.11).add(step(0.89, u.y));
    band.colorNode = color(0x14161b);
    band.opacityNode = float(1).sub(holes.mul(edge).mul(step(0.03, u.y)).mul(step(u.y, 0.97)));
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.05, 160, 1, true), band);
    this.film.add(ring);

    const geos: THREE.BufferGeometry[] = [];
    for (let i = 0; i < N; i++) {
      const g = new THREE.PlaneGeometry(1.32, 0.58);
      const a = (i / N) * Math.PI * 2;
      g.rotateY(a + Math.PI);
      g.translate(Math.sin(a) * (R - 0.02), 0, Math.cos(a) * (R - 0.02));
      geos.push(g);
    }
    const frames = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const p: any = positionLocal;
    const id: any = floor(atan(p.x, p.z).div(Math.PI * 2).add(0.5).mul(N).add(0.5));
    const seed: any = hash(id);
    const fu: any = uv();
    const top: any = mix(color(0x2c3e50), color(0xd99a7a), seed);
    const bottom: any = mix(color(0xf4e6ea), color(0x20576e), hash(id.add(7)));
    const sky: any = mix(bottom, top, fu.y);
    const hz: any = float(0.32).add(sin(fu.x.mul(seed.mul(18).add(4)).add(id)).mul(0.06));
    const ground: any = step(fu.y, hz);
    const streak: any = smoothstep(0.0, 0.04, fract(fu.x.sub((time as any).mul(seed.mul(0.12).add(0.04))))).oneMinus().mul(0.6);
    const sun: any = float(1).sub(smoothstep(0.0, 0.12, fu.sub(vec3(seed, 0.6, 0).xy).length())).mul(0.8);
    frames.colorNode = mix(sky.add(streak).add(sun), color(0x15181d), ground.mul(0.9));
    const fm = new THREE.Mesh(mergeGeometries(geos), frames);
    this.film.add(fm);
    this.film.position.y = 6.2;
    this.film.scale.setScalar(0.001);
    this.group.add(this.film);
  }

  private buildBillboards() {
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, side: THREE.DoubleSide });
    const u: any = uv();
    mat.colorNode = mix(color(PAL.teal), color(0xf4f5f8), step(0.82, fract(u.y.mul(4))).mul(step(0.1, u.x)).mul(step(u.x, 0.7)));
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), mat);
      const piv = new THREE.Group();
      piv.rotation.y = (i / 4) * Math.PI * 2;
      b.position.set(0, 1.4 + i * 0.85, 2.5);
      piv.add(b);
      this.billboards.add(piv);
    }
    this.billboards.scale.setScalar(0.001);
    this.group.add(this.billboards);
  }

  dot(_t: number, out: THREE.Vector3) {
    out.set(0, BASE + H + DOT_R + 0.02, 0);
    return !!this.table.localToWorld(out);
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.w(0, 2.7, 0);
    const a = lerp(0.62, -0.42, clamp(t));
    const dir = new THREE.Vector3(Math.sin(a), 0.14, Math.cos(a));
    frameSubject(c, dir, lerp(12.6, 11.2, smooth(0, 0.6, t)), f.portrait ? 0 : -3.3, f, out, 35);
    const w = smooth(0.6, 0.97, t);
    if (w > 0) {
      const inPos = this.w(Math.sin(a) * 1.4, 6.0, Math.cos(a) * 1.4);
      const inTarget = this.w(-Math.sin(a) * 3.8, 6.25, -Math.cos(a) * 3.8);
      out.pos.lerp(inPos, w);
      out.target.lerp(inTarget, w);
      out.fov = lerp(out.fov, 58, w);
    }
  }

  update(t: number, f: Frame) {
    const hv = f.hover;
    // Turntable
    this.spin += f.dt * (0.08 + (hv === 4 ? 0.9 : 0));
    this.table.rotation.y = t * Math.PI * 1.15 + this.spin;

    // Wrap: clay becomes brand from the bottom up
    const wrap = smooth(0.02, 0.62, t);
    this.wrapH.value = -H / 2 - 0.05 + wrap * (H + 0.1);
    this.wrapTube.setProgress(wrap);

    // Finish follows the hovered service
    const fin = FINISH[hv ?? 0] ?? FINISH[0];
    const lam = 4;
    this.colA.value.lerp(this.tmpC.setHex(fin.a), 1 - Math.exp(-lam * f.dt));
    this.colB.value.lerp(this.tmpC.setHex(fin.b), 1 - Math.exp(-lam * f.dt));
    this.rough.value = damp(this.rough.value, fin.rough, lam, f.dt);
    this.metal.value = damp(this.metal.value, fin.metal, lam, f.dt);
    this.win.value = damp(this.win.value, fin.win, lam, f.dt);
    this.grid.value = damp(this.grid.value, fin.grid, lam, f.dt);

    // One mark per step; strategy hover cycles them quickly
    const step = hv === 1 ? Math.floor(f.time * 2.5) % MARKS.length : Math.floor(clamp((t - 0.12) / 0.5, 0, 0.999) * MARKS.length);
    const markY = 0.95;
    this.marks.forEach((g, i) => {
      const on = i === step && this.wrapH.value > markY - 0.4 && t > 0.08 ? 1 : 0;
      this.markAmt[i] = damp(this.markAmt[i], on, 9, f.dt);
      const s = 0.42 * this.markAmt[i];
      g.scale.setScalar(Math.max(0.001, s));
      g.rotation.z = (1 - this.markAmt[i]) * 1.2;
      g.visible = s > 0.002;
    });
    this.mono.scale.setScalar(1 + (hv === 0 ? 0.03 * Math.sin(f.time * 4) : 0));

    // Film strip ring at the end (or on Film Production hover)
    const film = Math.max(smooth(0.55, 0.78, t), hv === 6 ? 1 : 0);
    this.film.scale.setScalar(Math.max(0.001, film));
    this.film.rotation.y = f.time * 0.12;
    this.film.visible = film > 0.01;

    this.bbAmt = damp(this.bbAmt, hv === 5 ? 1 : 0, 5, f.dt);
    this.billboards.scale.setScalar(Math.max(0.001, this.bbAmt));
    this.billboards.rotation.y = f.time * 0.5;
    this.billboards.visible = this.bbAmt > 0.01;
    this.promoRing.scale.setScalar(Math.max(0.001, hv === 4 ? 1 : 0.001 + this.promoRing.scale.x * 0.9));
  }
}
