import * as THREE from "three/webgpu";
import type { ChapterId } from "@/lib/chapters";
import type { CursorMode, Tier } from "@/lib/store";
import type { Engine } from "./Engine";

export interface Pose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

export const newPose = (): Pose => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 35 });

export interface Frame {
  time: number;
  dt: number;
  V: number;
  velocity: number; // smoothed scroll velocity, roughly -1..1
  pointer: THREE.Vector2; // NDC
  pointerUV: THREE.Vector2; // 0..1, top-left origin
  pointerPx: THREE.Vector2;
  pointerDown: boolean;
  pointerActive: boolean; // has moved recently (fine pointers)
  portrait: boolean;
  aspect: number;
  width: number;
  height: number;
  hover: number | null; // hovered service index in this chapter
  reduced: boolean;
  tier: Tier;
  camera: THREE.PerspectiveCamera;
  entered: boolean;
  night: number;
}

export const DOT_R = 0.125;
export const UP = new THREE.Vector3(0, 1, 0);

/** Base class for every chapter world. */
export abstract class Chapter {
  readonly group = new THREE.Group();
  /** World-space points the master Line passes through in this world (at least two). */
  linePoints: THREE.Vector3[] = [];
  uStart = 0;
  uEnd = 0;
  index = 0;
  cursorMode: CursorMode = "default";
  /** Interactive meshes for raycasting (clicks, hovers). */
  pickables: THREE.Object3D[] = [];

  constructor(
    public engine: Engine,
    public id: ChapterId,
    public origin: THREE.Vector3
  ) {
    this.group.position.copy(origin);
    this.group.name = id;
  }

  /** Build geometry. Called once at init. */
  abstract build(): void | Promise<void>;
  /** Camera pose at local progress t (0..1). */
  abstract pose(t: number, out: Pose, f: Frame): void;
  /** Optional custom dot position (world). Return false to ride the master Line. */
  dot(_t: number, _out: THREE.Vector3, _f: Frame): boolean {
    return false;
  }
  /** Animate. t may be slightly negative (pre-roll) or above 1 (post-roll). */
  update(_t: number, _f: Frame): void {}
  onClick(_ray: THREE.Raycaster, _f: Frame): boolean {
    return false;
  }
  onPointerDown(_f: Frame): void {}
  onPointerUp(_f: Frame): void {}

  /** World position from a point local to this chapter. */
  w(x: number, y: number, z: number) {
    return new THREE.Vector3(x, y, z).add(this.origin);
  }
}

// ── Math helpers ──────────────────────────────────────────────
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const dampV = (a: THREE.Vector3, b: THREE.Vector3, lambda: number, dt: number) =>
  a.lerp(b, 1 - Math.exp(-lambda * dt));

const _r = new THREE.Vector3();
const _d = new THREE.Vector3();

/**
 * Frame a subject: camera sits `dist` along `dir` from it; `side` shifts the framing so the
 * subject appears right of centre (positive) to leave room for a DOM panel. Portrait framing
 * centres the subject in the upper half and pulls back.
 */
export function frameSubject(
  subject: THREE.Vector3,
  dir: THREE.Vector3,
  dist: number,
  side: number,
  f: Frame,
  out: Pose,
  fov = 35
) {
  _d.copy(dir).normalize();
  _r.crossVectors(UP, _d).normalize(); // camera's right
  let s = side;
  let dd = dist;
  let lift = 0;
  if (f.portrait) {
    s = 0;
    dd = dist * (1.25 + 0.5 * (1 - Math.min(1, f.aspect / 0.75)));
    lift = -dd * 0.075;
  }
  out.target.copy(subject).addScaledVector(_r, -s);
  out.target.y += lift;
  out.pos.copy(subject).addScaledVector(_d, dd).addScaledVector(_r, -s);
  out.pos.y += lift;
  out.fov = fov;
}

/** Sample a polyline into evenly spaced points (for drawing straight-edged paths with tubes). */
export function resample(points: THREE.Vector3[], step: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i],
      b = points[i + 1];
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / step));
    for (let k = 0; k < n; k++) out.push(a.clone().lerp(b, k / n));
  }
  out.push(points[points.length - 1].clone());
  return out;
}

/** Tube with a reveal API: setProgress(0..1) animates the draw range. */
export class DrawTube extends THREE.Mesh {
  segs: number;
  radial: number;
  constructor(curve: THREE.Curve<THREE.Vector3>, segs: number, radius: number, material: THREE.Material, radial = 6) {
    super(new THREE.TubeGeometry(curve, segs, radius, radial, false), material);
    this.segs = segs;
    this.radial = radial;
    this.frustumCulled = false;
  }
  setProgress(p: number) {
    const n = Math.floor(clamp(p) * this.segs) * this.radial * 6;
    this.geometry.setDrawRange(0, n);
    this.visible = n > 0;
  }
}
