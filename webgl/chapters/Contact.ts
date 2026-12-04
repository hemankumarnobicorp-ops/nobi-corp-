import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, damp, smooth, frameSubject } from "../engine/core";
import { clayMaterial, addEdges } from "../materials";
import { makeMini, type Mini } from "./Minis";
import { verticals } from "@/content/services";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

const SHELF = new THREE.Vector3(0, 1.0, 0);
const GAP = 2.05;

/**
 * Contact. The five worlds as maquettes on a shelf. Picking a service chip in the form (or
 * clicking a maquette) lifts it into the light. The dot leaves the Line and settles by the form.
 */
export class Contact extends Chapter {
  private minis: Mini[] = [];
  private hovered = -1;
  private formNdc = new THREE.Vector2(0.2, 0.4);
  private hasForm = false;
  private tmp = new THREE.Vector3();

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "contact", origin);
  }

  build() {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(GAP * 5 + 0.8, 0.16, 1.9), clayMaterial(0xe6e8ee, 0.85));
    shelf.position.copy(SHELF).setY(SHELF.y - 0.08);
    shelf.castShadow = shelf.receiveShadow = true;
    addEdges(shelf, 0.35);
    this.group.add(shelf);
    for (const x of [-GAP * 2.4, GAP * 2.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, SHELF.y - 0.16, 1.4), clayMaterial(0xd9dce4, 0.85));
      leg.position.set(x, (SHELF.y - 0.16) / 2, 0);
      leg.castShadow = true;
      this.group.add(leg);
    }
    verticals.forEach((v, k) => {
      const m = makeMini(v.chapter, 0.78);
      m.group.position.set(SHELF.x + (k - 2) * GAP, SHELF.y, SHELF.z);
      m.group.rotation.y = -0.35;
      m.group.userData.k = k;
      this.group.add(m.group);
      this.minis.push(m);
      this.pickables.push(m.group);
    });
    this.linePoints = [this.w(2, 3.5, 12), this.w(-1, 2.6, 6), this.w(-3, 2.2, 1.8)];
  }

  private measureForm(f: Frame) {
    const el = document.querySelector<HTMLElement>("[data-dot-target]");
    const r = el?.getBoundingClientRect();
    this.hasForm = !!r && r.width > 0 && r.bottom > 0 && r.top < f.height;
    if (!r || !this.hasForm) return;
    // Just outside the form's top-left corner.
    const x = r.left - 22,
      y = r.top + 22;
    this.formNdc.set((x / f.width) * 2 - 1, -(y / f.height) * 2 + 1);
  }

  dot(t: number, out: THREE.Vector3, f: Frame) {
    this.measureForm(f);
    const end = this.engine.director.curve.getPointAt(this.uEnd, this.tmp);
    if (!this.hasForm || f.portrait) return !!out.copy(end);
    // Unproject the screen point at a fixed depth in front of the camera.
    const cam = f.camera;
    out.set(this.formNdc.x, this.formNdc.y, 0.5).unproject(cam).sub(cam.position).normalize();
    out.multiplyScalar(9).add(cam.position);
    out.lerp(end, 1 - smooth(0.02, 0.2, t)); // the page ends near t = 0.4
    return true;
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.tmp.copy(SHELF).add(this.origin);
    c.y += 1.1;
    const dir = new THREE.Vector3(0.12, 0.32 - t * 0.08, 1);
    frameSubject(c, dir, 15, -2.9, f, out, 34);
  }

  onClick(ray: THREE.Raycaster) {
    const k = this.pick(ray);
    if (k < 0) return false;
    const { selected, set } = useStore.getState();
    const key = verticals[k].chapter;
    set({ selected: selected.includes(key) ? selected.filter((x) => x !== key) : [...selected, key] });
    shared.sfx?.("tick");
    return true;
  }

  private pick(ray: THREE.Raycaster) {
    const hit = ray.intersectObjects(this.pickables, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && o.userData.k == null) o = o.parent;
    return o ? (o.userData.k as number) : -1;
  }

  update(t: number, f: Frame) {
    let hov = -1;
    if (f.pointerActive && t > -0.1 && t < 1.2) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(f.pointer, f.camera);
      hov = this.pick(ray);
    }
    this.hovered = hov;
    this.cursorMode = hov >= 0 ? "view" : "default";
    const sel = useStore.getState().selected;
    this.minis.forEach((m, k) => {
      const on = sel.includes(verticals[k].chapter) ? 1 : k === hov ? 0.4 : 0;
      m.lift = damp(m.lift, on, 5, f.dt);
      m.glow.value = m.lift;
      m.group.position.y = SHELF.y + m.lift * 0.45 + Math.sin(f.time * 1.4 + k) * 0.03 * m.lift;
      m.group.rotation.y = -0.35 + m.lift * Math.sin(f.time * 0.8) * 0.4;
    });
  }
}
