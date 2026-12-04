/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import { uniform } from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Chapter, Frame, Pose, frameSubject, smooth, damp, clamp } from "../engine/core";
import { lineMaterial, wipeMaterial, wipeEdgeMaterial } from "../materials";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

const SPACING = 11;
const C = {
  plate: 0xd6d3cc, wall: 0xece8e1, steel: 0x8d949c, teal: 0x20576e, stone: 0xd9d4cb, graphite: 0x3a3e46,
  card: 0xb98e5e, amber: 0xd9a441, walnut: 0x5e412b, walnutL: 0x7a5638, linen: 0xe3dccf, white: 0xf6f4ef,
  glass: 0xcfe3e8, green: 0x6e8f6b, green2: 0x7f9f70, grass: 0x8daa7f, hedge: 0x5e7f5a, water: 0x5f8fa3,
  oak: 0xb08d66, blush: 0xe9d3d8, gold: 0xc8a86b, warm: 0xf2d9a6, concrete: 0xb9b5ae, bark: 0x6b4a33,
};

/** Merges a room's primitives into one mesh (vertex colours) plus one edge set. */
class RoomBuilder {
  geos: THREE.BufferGeometry[] = [];
  edges: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  private e = new THREE.Euler();

  add(g: THREE.BufferGeometry, col: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, edge = true) {
    this.m.makeRotationFromEuler(this.e.set(rx, ry, rz)).setPosition(x, y, z);
    g.applyMatrix4(this.m);
    const ng = g.index ? g.toNonIndexed() : g;
    const n = ng.attributes.position.count;
    const c = new THREE.Color(col);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
    ng.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    if (!ng.attributes.uv) ng.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.geos.push(ng);
    if (edge) this.edges.push(new THREE.EdgesGeometry(g, 28));
  }
  box(w: number, h: number, d: number, col: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz);
  }
  cyl(rt: number, rb: number, h: number, col: number, x: number, y: number, z: number, seg = 18, rz = 0, rx = 0) {
    this.add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z, rx, 0, rz);
  }
  sph(r: number, col: number, x: number, y: number, z: number, sy = 1) {
    const g = new THREE.SphereGeometry(r, 18, 12);
    g.scale(1, sy, 1);
    this.add(g, col, x, y, z, 0, 0, 0, false);
  }
  shell(floor: number, walls = true) {
    this.box(6.4, 0.2, 6.4, C.plate, 0, 0.1, 0);
    this.box(6, 0.02, 6, floor, 0, 0.21, 0);
    if (walls) {
      this.box(6.4, 3, 0.16, C.wall, 0, 1.7, -3.12);
      this.box(0.16, 3, 6.4, C.wall, -3.12, 1.7, 0);
    }
  }
  build(wipe: any, lens: any) {
    const mesh = new THREE.Mesh(mergeGeometries(this.geos), wipeMaterial(wipe, lens, { useVertexColor: true }));
    mesh.castShadow = mesh.receiveShadow = true;
    const lines = new THREE.LineSegments(mergeGeometries(this.edges), wipeEdgeMaterial(wipe, lens));
    lines.renderOrder = 2;
    const g = new THREE.Group();
    g.add(mesh, lines);
    return g;
  }
}

const FL = 0.22; // floor level

function factory(b: RoomBuilder) {
  b.shell(C.concrete);
  for (const [x, z] of [[-2.4, -2.2], [2.4, -2.2], [-2.4, 2.2], [2.4, 2.2]]) b.box(0.14, 2.7, 0.14, C.steel, x, FL + 1.35, z);
  for (let i = 0; i < 3; i++) {
    const z = -2.1 + i * 1.6;
    b.box(5.0, 0.06, 1.7, C.stone, 0, 3.15, z + 0.15, 0, -0.45);
    b.box(5.0, 0.72, 0.04, C.glass, 0, 3.15, z + 0.95);
  }
  b.box(1.4, 0.9, 0.8, C.teal, -1.3, FL + 0.45, -1.7);
  b.box(0.3, 0.5, 0.5, C.graphite, -0.4, FL + 0.25, -1.7);
  b.box(0.9, 1.2, 0.9, C.stone, 1.3, FL + 0.6, -1.8);
  b.cyl(0.45, 0.45, 1.6, 0xa9b0b8, 2.1, FL + 0.8, 0.9, 24);
  b.box(4, 0.12, 0.6, 0x4a4f57, -0.4, FL + 0.62, 0.7);
  for (let i = 0; i < 10; i++) b.cyl(0.05, 0.05, 0.62, 0x9aa0a8, -2.2 + i * 0.4, FL + 0.7, 0.7, 10, 0, Math.PI / 2);
  for (const x of [-2.2, -0.4, 1.4]) b.box(0.08, 0.56, 0.5, C.graphite, x, FL + 0.28, 0.7);
  for (const x of [-1.6, -0.3, 0.9]) b.box(0.45, 0.32, 0.4, C.card, x, FL + 0.9, 0.7);
  b.cyl(0.18, 0.2, 1.8, C.graphite, 2.5, 3.6, -2.5);
  b.box(5.4, 0.012, 0.07, C.amber, 0, FL + 0.01, 1.7);
  b.box(5.4, 0.012, 0.07, C.amber, 0, FL + 0.01, -0.4);
}

function warehouse(b: RoomBuilder) {
  b.shell(0xc9c4bb);
  for (const x of [-2.3, 0.1]) {
    for (const z of [-2.6, -1.3, 0, 1.3, 2.6]) for (const dx of [-0.38, 0.38]) b.box(0.06, 2.6, 0.06, C.teal, x + dx, FL + 1.3, z);
    for (const y of [0.45, 1.25, 2.05]) for (const dx of [-0.38, 0.38]) b.box(0.06, 0.07, 5.3, C.amber, x + dx, FL + y, 0);
    for (const y of [0.5, 1.3, 2.1])
      for (let k = 0; k < 4; k++) {
        const z = -2.0 + k * 1.3;
        b.box(0.6, 0.06, 1.0, C.stone, x, FL + y, z);
        b.box(0.5, 0.36 + ((k + y * 3) % 2) * 0.12, 0.8, C.card, x, FL + y + 0.24, z);
      }
  }
  b.box(0.7, 0.55, 1.0, C.amber, 2.1, FL + 0.38, 0.6);
  b.box(0.6, 0.45, 0.5, C.graphite, 2.1, FL + 0.85, 0.75);
  b.box(0.06, 2.0, 0.06, C.graphite, 1.85, FL + 1.0, -0.0);
  b.box(0.06, 2.0, 0.06, C.graphite, 2.35, FL + 1.0, -0.0);
  b.box(0.08, 0.04, 0.9, C.steel, 1.95, FL + 0.12, -0.45);
  b.box(0.08, 0.04, 0.9, C.steel, 2.25, FL + 0.12, -0.45);
  for (const [x, y] of [[2.1, 0.15], [2.1, 0.45]]) b.cyl(0.16, 0.16, 0.12, 0x2a2d34, x - 0.38, FL + y * 0 + 0.16, 0.6 + y * 1.0, 14, Math.PI / 2);
}

function office(b: RoomBuilder) {
  b.shell(C.walnutL);
  b.box(2.6, 0.012, 1.9, 0x2e6a80, -1.4, FL + 0.01, 1.2);
  b.box(1.9, 0.06, 0.85, C.walnut, 0.5, FL + 0.76, -1.5);
  b.box(0.06, 0.74, 0.8, C.graphite, -0.4, FL + 0.37, -1.5);
  b.box(0.06, 0.74, 0.8, C.graphite, 1.4, FL + 0.37, -1.5);
  b.box(0.7, 0.42, 0.03, C.graphite, 0.5, FL + 1.04, -1.75);
  b.box(0.55, 0.08, 0.55, C.graphite, 0.5, FL + 0.5, -0.65);
  b.box(0.55, 0.62, 0.06, C.graphite, 0.5, FL + 0.84, -0.4);
  b.cyl(0.03, 0.03, 0.46, C.steel, 0.5, FL + 0.23, -0.65, 8);
  b.box(2.0, 0.42, 0.85, C.linen, -2.4, FL + 0.21, 1.2, Math.PI / 2);
  b.box(2.0, 0.5, 0.18, C.linen, -2.85, FL + 0.6, 1.2, Math.PI / 2);
  b.box(1.0, 0.36, 0.6, C.walnut, -1.2, FL + 0.18, 1.2);
  b.box(0.05, 2.7, 3.0, C.glass, 2.7, FL + 1.35, -1.4);
  b.box(0.08, 2.7, 0.08, C.graphite, 2.7, FL + 1.35, 0.1);
  b.cyl(0.2, 0.16, 0.42, C.stone, 2.3, FL + 0.21, 2.3);
  b.sph(0.42, C.green, 2.3, FL + 0.85, 2.3, 1.2);
  b.box(2.4, 1.8, 0.32, C.walnut, -1.4, FL + 1.3, -2.85);
  const books = [0xc9b79c, C.teal, 0x8a909c, C.blush, 0xe9e2d6];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 6; i++) b.box(0.22, 0.34, 0.24, books[(i + r) % books.length], -2.4 + i * 0.38, FL + 0.66 + r * 0.55, -2.68);
  b.cyl(0.01, 0.01, 0.9, C.graphite, 0.5, 2.8, -1.5, 6);
  b.sph(0.18, C.warm, 0.5, 2.25, -1.5, 0.7);
}

function showroom(b: RoomBuilder) {
  b.shell(0xe5e1da);
  const plinths: [number, number, number, number][] = [
    [-1.6, -0.6, 0.8, 0.9],
    [0.2, 0.4, 0.7, 0.6],
    [1.8, -0.9, 0.9, 1.1],
    [-0.6, 1.8, 0.7, 0.5],
  ];
  for (const [x, z, s, h] of plinths) b.box(s, h, s, 0xf4f3f0, x, FL + h / 2, z);
  b.sph(0.28, C.teal, -1.6, FL + 0.9 + 0.28, -0.6);
  b.box(0.36, 0.36, 0.36, C.graphite, 0.2, FL + 0.6 + 0.18, 0.4, 0.5);
  b.cyl(0.2, 0.2, 0.5, C.blush, 1.8, FL + 1.1 + 0.25, -0.9, 24);
  b.add(new THREE.TorusGeometry(0.22, 0.06, 12, 32), C.gold, -0.6, FL + 0.5 + 0.28, 1.8, 0, 0.4, 0);
  for (let r = 0; r < 3; r++) {
    b.box(3.6, 0.05, 0.4, C.walnut, 0.6, FL + 0.9 + r * 0.6, -2.82);
    for (let i = 0; i < 5; i++) b.box(0.22, 0.26, 0.22, [C.teal, C.stone, C.graphite, C.blush, C.gold][(i + r) % 5], -0.9 + i * 0.75, FL + 1.06 + r * 0.6, -2.8);
  }
  b.box(1.8, 1.0, 0.6, C.walnut, -2.0, FL + 0.5, 1.6, Math.PI / 2);
  b.box(0.04, 0.9, 1.7, C.teal, -1.68, FL + 0.48, 1.6);
  b.cyl(0.14, 0.14, 0.03, C.warm, -1.6, 2.9, -0.6, 16);
  b.cyl(0.14, 0.14, 0.03, C.warm, 1.8, 2.9, -0.9, 16);
}

function guest(b: RoomBuilder) {
  b.shell(C.oak);
  b.box(2.8, 0.012, 2.0, C.blush, -0.3, FL + 0.01, 0.4);
  b.box(1.9, 1.1, 0.1, 0xd9cbb8, -0.6, FL + 0.75, -2.98);
  b.box(1.8, 0.34, 2.2, C.walnut, -0.6, FL + 0.17, -1.8);
  b.box(1.7, 0.22, 2.05, C.white, -0.6, FL + 0.45, -1.8);
  b.box(0.6, 0.14, 0.38, C.linen, -1.0, FL + 0.62, -2.6);
  b.box(0.6, 0.14, 0.38, C.linen, -0.2, FL + 0.62, -2.6);
  b.box(1.74, 0.05, 0.7, C.teal, -0.6, FL + 0.58, -1.05);
  for (const x of [-1.85, 0.65]) {
    b.box(0.45, 0.5, 0.42, C.walnut, x, FL + 0.25, -2.6);
    b.cyl(0.05, 0.08, 0.3, C.stone, x, FL + 0.65, -2.6, 12);
    b.cyl(0.14, 0.18, 0.22, C.warm, x, FL + 0.9, -2.6, 16);
  }
  b.box(0.9, 0.45, 0.85, C.teal, 1.8, FL + 0.28, 1.4, -0.5);
  b.box(0.9, 0.55, 0.16, C.teal, 2.0, FL + 0.6, 1.75, -0.5);
  b.box(0.04, 1.6, 2.2, C.glass, -3.02, FL + 1.5, 0.6);
  b.box(0.06, 1.7, 0.06, C.white, -3.0, FL + 1.5, 0.6);
  b.box(0.7, 1.9, 0.5, C.walnutL, 2.5, FL + 0.95, -2.7);
}

function landscape(b: RoomBuilder) {
  b.box(6.4, 0.2, 6.4, C.plate, 0, 0.1, 0);
  b.box(6, 0.03, 6, C.grass, 0, 0.215, 0);
  b.box(2.2, 0.03, 1.4, C.water, 1.2, 0.235, -1.1);
  for (let i = 0; i < 7; i++) b.box(0.5, 0.03, 0.34, C.stone, -2.4 + i * 0.6, 0.24, 1.2 + Math.sin(i) * 0.25, i * 0.2);
  const trees: [number, number, number][] = [[-2.2, -2.2, 0.6], [-0.8, -2.4, 0.5], [2.4, 1.6, 0.55], [-2.4, 0.2, 0.45], [0.4, 2.4, 0.5], [2.5, -2.5, 0.42]];
  trees.forEach(([x, z, r], i) => {
    b.cyl(0.06, 0.08, 0.9, C.bark, x, 0.67, z, 10);
    b.sph(r, i % 2 ? C.green : C.green2, x, 1.15 + r * 0.6, z, 1.1);
  });
  b.box(5.6, 0.5, 0.35, C.hedge, 0, 0.47, -2.9);
  b.box(0.35, 0.5, 4.4, C.hedge, -2.9, 0.47, -0.6);
  b.box(1.2, 0.08, 0.4, C.walnut, -0.6, 0.6, -0.4);
  b.box(0.08, 0.38, 0.4, C.graphite, -1.1, 0.41, -0.4);
  b.box(0.08, 0.38, 0.4, C.graphite, -0.1, 0.41, -0.4);
  for (const [x, z] of [[0.3, 0.4], [2.3, 0.4], [0.3, -2.0], [2.3, -2.0]]) b.box(0.1, 2.2, 0.1, C.walnut, x, 1.32, z);
  for (let i = 0; i < 8; i++) b.box(2.3, 0.06, 0.08, C.walnut, 1.3, 2.45, -2.0 + i * 0.34);
  for (const [x, z] of [[-1.6, 2.6], [2.7, -0.6]]) {
    b.cyl(0.03, 0.03, 1.4, C.graphite, x, 0.92, z, 8);
    b.sph(0.1, C.warm, x, 1.66, z);
  }
}

const BUILDERS = [factory, warehouse, office, showroom, guest, landscape];

/** 07 · Interior Design & Fabrication: blueprint → reality, driven by the Line. */
export class Interiors extends Chapter {
  private wipes = BUILDERS.map(() => uniform(1));
  private active = uniform(1);
  private lens = uniform(0);
  private rooms: THREE.Group[] = [];
  private line!: THREE.Mesh;
  private sheet = 0;
  private sx = 0; // continuous room position
  private manual: number | null = null;
  private manualAt = 0;
  private dragging = false;
  private hoverReal = 0;
  private wipeNow = 1;
  private linePoint = new THREE.Vector3();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "interiors", origin);
    this.cursorMode = "lens";
  }

  build() {
    BUILDERS.forEach((fn, k) => {
      const b = new RoomBuilder();
      fn(b);
      const room = b.build(this.wipes[k], this.lens);
      room.position.set((k - 2.5) * SPACING, 0, 0);
      room.rotation.y = 0.0;
      this.rooms.push(room);
      this.group.add(room);
    });
    // Blueprint backdrop + floor that follow the active room
    const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), wipeMaterial(this.active, this.lens, { real: 0xeceef4, grid: true }));
    back.position.set(0, 9, -8);
    (back.material as THREE.MeshStandardNodeMaterial).fog = false;
    this.group.add(back);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), wipeMaterial(this.active, this.lens, { real: 0xe4e2de, grid: true }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.012, 5);
    floor.receiveShadow = true;
    (floor.material as THREE.MeshStandardNodeMaterial).fog = false;
    this.group.add(floor);

    // The wipe line is the thread itself
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 14, 8), lineMaterial({ freq: 2, speed: 0.6, pulse: 3 }));
    this.line.frustumCulled = false;
    this.group.add(this.line);

    this.linePoints = [this.w(-36, 1.5, 9), this.w(-30, 1.6, 4), this.w(-27.5, 1.8, 1)];
  }

  private sheetState(t: number) {
    const tw = this.engine.director.tw(this.index);
    const s = clamp(t / tw, 0, 0.99999) * 6;
    const k = Math.min(5, Math.floor(s));
    const local = s - k;
    const glide = k < 5 ? smooth(0.84, 1, local) : 0;
    return { k, local, x: k + glide, tw };
  }

  dot(t: number, out: THREE.Vector3) {
    if (t <= 0) {
      out.copy(this.w((0 - 2.5) * SPACING, 1.8, 1));
      return true;
    }
    out.copy(this.linePoint);
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const { x } = this.sheetState(Math.max(0, t));
    const c = this.w((x - 2.5) * SPACING + 0.3, 1.15, -0.2);
    frameSubject(c, new THREE.Vector3(-0.42, 0.5, 1), 11.5, f.portrait ? 0 : 1.7, f, out, 35);
  }

  onPointerDown() {
    this.dragging = true;
    this.cursorMode = "drag";
  }
  onPointerUp() {
    this.dragging = false;
    this.cursorMode = "lens";
  }

  update(t: number, f: Frame) {
    const st = this.sheetState(Math.max(0, t));
    if (st.k !== this.sheet) {
      this.sheet = st.k;
      this.manual = null;
      shared.sfx?.("whoosh");
    }
    if (useStore.getState().interiorSheet !== st.k && t >= 0 && t <= 1) useStore.getState().set({ interiorSheet: st.k });

    // Wipe: scroll-driven, overridable by dragging the line; hovering a service reveals reality.
    let w = 1 - smooth(0.1, 0.72, st.local);
    if (this.dragging && !f.reduced) {
      this.manual = clamp(f.pointerUV.x, 0, 1);
      this.manualAt = t;
    }
    if (this.manual != null) {
      if (Math.abs(t - this.manualAt) > 0.03 && !this.dragging) this.manual = null;
      else w = this.manual;
    }
    this.hoverReal = damp(this.hoverReal, f.hover != null ? 1 : 0, 5, f.dt);
    w = w * (1 - this.hoverReal);
    if (t < 0) w = 1;
    this.wipeNow = damp(this.wipeNow, w, this.dragging ? 30 : 12, f.dt);
    shared.wipe = this.wipeNow;
    this.wipes.forEach((u, k) => (u.value = k < st.k ? 0 : k > st.k ? 1 : this.wipeNow));
    this.active.value = this.wipeNow;
    this.lens.value = damp(this.lens.value, f.pointerActive && !this.dragging && !f.reduced && t > 0 ? 1 : 0, 6, f.dt);

    // Place the thread at the wipe's screen position, at the room's depth.
    const cam = f.camera;
    const roomC = this.w((st.k - 2.5) * SPACING, 1.4, 0);
    const dist = cam.position.distanceTo(roomC);
    const ndc = new THREE.Vector3(this.wipeNow * 2 - 1, 0.05, 0.5).unproject(cam);
    const dir = ndc.sub(cam.position).normalize();
    this.linePoint.copy(cam.position).addScaledVector(dir, dist * 0.85);
    this.line.position.copy(this.linePoint).sub(this.origin);
    this.line.quaternion.copy(cam.quaternion);
    this.line.visible = t > 0 && this.wipeNow > 0.004 && this.wipeNow < 0.996;
  }
}
