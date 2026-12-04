import * as THREE from "three/webgpu";
import gsap from "gsap";
import { CHAPTERS } from "@/lib/chapters";
import { Chapter, Frame, Pose, newPose, clamp, easeInOut, smooth, lerp, damp, DrawTube } from "./core";
import { lineMaterial } from "../materials";

/**
 * Maps everything to one drive parameter V = chapterIndex + localProgress, then derives the
 * camera pose, the red dot's position and how much of the master Line has been drawn.
 */
export class Director {
  chapters: Chapter[] = [];
  curve!: THREE.CatmullRomCurve3;
  thread!: DrawTube;
  private arcLen: number[] = [];
  private tops: number[] = [];
  private spans: number[] = [];
  private tws: number[] = [];
  measured = false;

  V = 0;
  private proxy = { v: 0 };
  private tween: gsap.core.Tween | null = null;
  private tweenTarget = 0;

  private A = newPose();
  private B = newPose();
  readonly pose = newPose();
  readonly dotTarget = new THREE.Vector3();
  threadU = 0;
  night = 0;

  private _p = new THREE.Vector3();
  private _q = new THREE.Vector3();

  build(scene: THREE.Scene) {
    const pts: THREE.Vector3[] = [];
    const idx: [number, number][] = [];
    for (const ch of this.chapters) {
      const s = pts.length;
      pts.push(...ch.linePoints);
      idx.push([s, pts.length - 1]);
    }
    this.curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    // Arc-length fraction for each control point, so the dot and the tube share one parameter.
    const divs = 4000;
    const lengths = this.curve.getLengths(divs);
    const total = lengths[divs];
    this.arcLen = lengths.map((l) => l / total);
    const uOf = (k: number) => this.arcLen[Math.round((k / (pts.length - 1)) * divs)];
    this.chapters.forEach((ch, i) => {
      ch.uStart = uOf(idx[i][0]);
      ch.uEnd = uOf(idx[i][1]);
    });
    const segs = Math.min(9000, Math.round(total * 14));
    const mat = lineMaterial({ freq: total / 9, speed: 0.45, pulse: 2.6, wobble: total / 1.4 });
    this.thread = new DrawTube(this.curve, segs, 0.024, mat, 6);
    this.thread.castShadow = true;
    this.thread.setProgress(0);
    scene.add(this.thread);
  }

  /** Read each chapter section's scroll position (home page only). */
  measure() {
    const secs = document.querySelectorAll<HTMLElement>("main [data-chapter]");
    if (!secs.length) {
      this.measured = false;
      return;
    }
    const y0 = window.scrollY;
    const map = new Map<string, number>();
    secs.forEach((s) => map.set(s.dataset.chapter!, s.getBoundingClientRect().top + y0));
    const vh = window.innerHeight;
    const end = document.documentElement.scrollHeight - vh;
    this.tops = CHAPTERS.map((id) => map.get(id) ?? NaN);
    if (this.tops.some((x) => Number.isNaN(x))) {
      this.measured = false;
      return;
    }
    const n = CHAPTERS.length;
    this.spans = this.tops.map((t, i) => Math.max(1, (i < n - 1 ? this.tops[i + 1] : end) - t));
    this.tws = this.spans.map((s, i) => (i === n - 1 ? 1 : clamp(1 - vh / s, 0.35, 0.88)));
    this.measured = true;
  }

  tw(i: number) {
    return this.tws[i] ?? 0.7;
  }

  scrollV(y: number) {
    const n = CHAPTERS.length;
    for (let i = n - 1; i >= 0; i--) {
      if (y >= this.tops[i]) return Math.min(n - 1 + 0.999, i + clamp((y - this.tops[i]) / this.spans[i], 0, 0.999));
    }
    return 0;
  }

  /** Advance V toward its target: damped while scrolling, a long flight for jumps. */
  step(target: number, dt: number, reduced: boolean) {
    if (reduced) {
      this.tween?.kill();
      this.tween = null;
      this.V = target;
      return;
    }
    const gap = Math.abs(target - this.V);
    if (this.tween) {
      if (Math.abs(target - this.tweenTarget) > 0.25) this.flyTo(target);
      this.V = this.proxy.v;
      return;
    }
    if (gap > 0.9) {
      this.flyTo(target);
      return;
    }
    this.V = damp(this.V, target, 7, dt);
  }

  private flyTo(target: number) {
    this.tween?.kill();
    this.proxy.v = this.V;
    this.tweenTarget = target;
    const dist = Math.abs(target - this.V);
    this.tween = gsap.to(this.proxy, {
      v: target,
      duration: clamp(0.9 + dist * 0.35, 1.2, 3.4),
      ease: "power3.inOut",
      onComplete: () => {
        this.tween = null;
      },
    });
  }

  get flying() {
    return !!this.tween;
  }

  /** Evaluate the camera pose, dot target, thread progress and night amount for this.V. */
  evaluate(f: Frame) {
    const n = this.chapters.length;
    const V = clamp(this.V, 0, n - 1 + 0.999);
    const i = Math.floor(V);
    const t = V - i;
    const ch = this.chapters[i];
    const tw = this.tw(i);
    ch.pose(t, this.A, f);
    const out = this.pose;
    let dotU: number;

    if (t > tw && i < n - 1) {
      const nx = this.chapters[i + 1];
      const raw = (t - tw) / (1 - tw);
      let w = easeInOut(raw);
      if (f.reduced) w = raw < 0.5 ? 0 : 1;
      nx.pose(0, this.B, f);
      out.pos.lerpVectors(this.A.pos, this.B.pos, w);
      out.target.lerpVectors(this.A.target, this.B.target, w);
      out.fov = lerp(this.A.fov, this.B.fov, w);
      const lift = Math.min(7, this.A.pos.distanceTo(this.B.pos) * 0.12);
      out.pos.y += Math.sin(Math.PI * w) * lift;

      // Dot travels the master Line between worlds, blending out of/into chapter-specific motion.
      dotU = lerp(ch.uEnd, nx.uStart, easeInOut(raw));
      this.curve.getPointAt(clamp(dotU), this.dotTarget);
      const sOff = this.bodyDot(i, tw, f, this._p).sub(this.curve.getPointAt(ch.uEnd, this._q));
      const eOff = this.bodyDot(i + 1, 0, f, this._p.clone()).sub(this.curve.getPointAt(nx.uStart, this._q));
      this.dotTarget.addScaledVector(sOff, 1 - smooth(0, 0.6, raw)).addScaledVector(eOff, smooth(0.4, 1, raw));
    } else {
      out.pos.copy(this.A.pos);
      out.target.copy(this.A.target);
      out.fov = this.A.fov;
      dotU = lerp(ch.uStart, ch.uEnd, clamp(t / tw));
      this.bodyDot(i, t, f, this.dotTarget);
    }
    this.threadU = Math.max(0, dotU);

    // Night: up through the Digital → Events transition, down through Events → Interiors.
    const ev = 5;
    let night = 0;
    if (i === ev - 1) night = smooth(0.35, 0.95, (t - this.tw(i)) / (1 - this.tw(i)));
    else if (i === ev) night = t <= this.tw(i) ? 1 : 1 - smooth(0.05, 0.6, (t - this.tw(i)) / (1 - this.tw(i)));
    this.night = night;
    return { i, t };
  }

  private bodyDot(i: number, t: number, f: Frame, out: THREE.Vector3) {
    const ch = this.chapters[i];
    if (ch.dot(t, out, f)) return out;
    const tw = this.tw(i);
    return this.curve.getPointAt(clamp(lerp(ch.uStart, ch.uEnd, clamp(t / tw))), out);
  }
}
