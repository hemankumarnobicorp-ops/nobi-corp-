import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, DrawTube, smooth } from "../engine/core";
import { lineMaterial } from "../materials";
import { textPlane } from "../engine/text";
import { copy } from "@/content/copy";

/** 02 · Manifesto. The thread spirals around the camera, weaving in front of and behind giant words. */
export class Manifesto extends Chapter {
  private spiral!: DrawTube;
  private words: THREE.Mesh[] = [];

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "manifesto", origin);
  }

  async build() {
    const pts: THREE.Vector3[] = [];
    const turns = 4.2;
    const n = 260;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = t * Math.PI * 2 * turns + 0.6;
      const r = 2.9 - Math.sin(t * Math.PI) * 0.4;
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.82, 10 - t * 26));
    }
    this.spiral = new DrawTube(new THREE.CatmullRomCurve3(pts), 900, 0.03, lineMaterial({ freq: 9, speed: 0.5 }), 6);
    this.spiral.castShadow = true;
    const pivot = new THREE.Group();
    pivot.position.y = 2.2;
    pivot.add(this.spiral);
    this.group.add(pivot);

    const layout: [number, number, number, number][] = [
      // Left-hand words stay high: the DOM copy owns the lower left.
      [-2.9, 4.0, 3.5, 1.3],
      [2.9, 3.7, -2.5, 1.3],
      [-2.7, 3.9, -8.5, 1.2],
      [3.3, 2.75, -13, 1.45],
    ];
    const words = copy.manifesto.words;
    for (let i = 0; i < words.length; i++) {
      const [x, y, z, h] = layout[i];
      const m = await textPlane(words[i].toUpperCase(), h);
      m.position.set(x, y, z);
      m.userData.y = y;
      m.rotation.y = x > 0 ? -0.22 : 0.22;
      this.words.push(m);
      this.group.add(m);
    }

    this.linePoints = [this.w(1.5, 1.2, 5), this.w(0.9, 1.75, -5), this.w(0, 2.2, -15.5)];
  }

  pose(t: number, out: Pose, f: Frame) {
    const z = 10.5 - t * 23;
    const sway = Math.sin(t * Math.PI) * 0.6;
    out.pos.set(sway, 2.35, z).add(this.origin);
    out.target.set(sway * 0.4, 2.2, z - 9).add(this.origin);
    out.fov = f.portrait ? 52 : 42;
  }

  update(t: number, f: Frame) {
    this.spiral.setProgress(0.12 + smooth(-0.3, 0.75, t) * 0.88);
    this.spiral.rotation.z = Math.sin(f.time * 0.2) * 0.05 + t * 0.6;
    this.words.forEach((w, i) => {
      const k = smooth(-0.35 + i * 0.16, -0.05 + i * 0.16, t);
      w.position.y += (w.userData.y - (1 - k) * 1.2 - w.position.y) * 0.1;
      w.scale.setScalar(0.85 + 0.15 * k);
    });
  }
}
