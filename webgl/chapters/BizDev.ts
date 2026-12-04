import * as THREE from "three/webgpu";
import { Chapter, Frame, Pose, DrawTube, frameSubject, smooth, damp, lerp, clamp } from "../engine/core";
import { PAL, clayMaterial, addEdges, lineMaterial } from "../materials";
import { Globe } from "./Globe";
import { offices } from "@/content/offices";

type LL = [number, number];
const CHENNAI: LL = [offices[0].lat, offices[0].lon];
const ORLANDO: LL = [offices[1].lat, offices[1].lon];
// Unlabelled network nodes: an abstract distribution network, not claims of presence.
const NODES_IN: LL[] = [[19.07, 72.88], [12.97, 77.59], [17.38, 78.48], [22.57, 88.36], [28.6, 77.2], [6.9, 79.86], [25.2, 55.3], [1.35, 103.8]];
const NODES_US: LL[] = [[25.76, -80.19], [33.75, -84.39], [29.76, -95.37], [40.71, -74.0], [35.23, -80.84], [27.95, -82.46]];

/** 03 · Business Development: the thread becomes trade routes growing a network. */
export class BizDev extends Chapter {
  globe!: Globe;
  private center = new THREE.Vector3(0, 4.2, 0);
  private arcs: { tube: DrawTube; delay: number; node: THREE.Object3D }[] = [];
  private metas: { group: THREE.Group; amt: number; tick: (amt: number, f: Frame) => void }[] = [];
  private spinBase = -1.45;

  constructor(engine: Chapter["engine"], origin: THREE.Vector3) {
    super(engine, "bizdev", origin);
  }

  build() {
    const cand = this.engine.tier === "LOW" ? 9000 : this.engine.tier === "MEDIUM" ? 13000 : 18000;
    const g = (this.globe = new Globe(3.6, cand));
    g.group.position.copy(this.center);
    this.group.add(g.group);

    // Office pins
    for (const o of [CHENNAI, ORLANDO]) this.pin(o, 0.42);

    // Trade routes: arcs from each office to its network, each growing a maquette building.
    let k = 0;
    const route = (from: LL, list: LL[]) =>
      list.forEach((to) => {
        const { tube } = g.arc(from, to, 0.28);
        const node = this.building(to, k);
        this.arcs.push({ tube, delay: k * 0.028, node });
        k++;
      });
    route(CHENNAI, NODES_IN);
    route(ORLANDO, NODES_US);
    const main = g.arc(CHENNAI, ORLANDO, 0.42, 0.016);
    this.arcs.push({ tube: main.tube, delay: 0.1, node: new THREE.Object3D() });

    this.buildMetaphors();

    g.spin.rotation.y = this.spinBase;
    this.group.updateMatrixWorld(true);
    const ch = g.world(CHENNAI[0], CHENNAI[1], 0.14);
    this.linePoints = [this.w(-6, 2.2, 10), this.w(-3.5, 3.2, 6), ch.clone()];
  }

  private pin(ll: LL, h: number) {
    const g = this.globe;
    const p = g.latLon(ll[0], ll[1], g.radius);
    const n = p.clone().normalize();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, h, 8), clayMaterial(PAL.graphite, 0.5));
    stem.position.copy(p).addScaledVector(n, h / 2);
    stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 6, 40), clayMaterial(PAL.teal, 0.4));
    ring.position.copy(p).addScaledVector(n, 0.01);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    g.spin.add(stem, ring);
  }

  private building(ll: LL, k: number) {
    const g = this.globe;
    const p = g.latLon(ll[0], ll[1], g.radius);
    const n = p.clone().normalize();
    const holder = new THREE.Group();
    holder.position.copy(p);
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const mat = clayMaterial(PAL.clay, 0.8);
    const kind = k % 3;
    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      addEdges(m, 0.5);
      holder.add(m);
    };
    if (kind === 0) add(new THREE.BoxGeometry(0.12, 0.2, 0.12), 0, 0.1, 0); // store
    else if (kind === 1) add(new THREE.BoxGeometry(0.26, 0.09, 0.14), 0, 0.045, 0); // warehouse
    else {
      add(new THREE.BoxGeometry(0.2, 0.11, 0.14), 0, 0.055, 0); // factory
      add(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 8), 0.06, 0.15, 0.03);
    }
    holder.scale.setScalar(0.001);
    g.spin.add(holder);
    return holder;
  }

  private meta(tick: (amt: number, f: Frame, g: THREE.Group) => void) {
    const group = new THREE.Group();
    group.visible = false;
    this.globe.spin.add(group);
    const m = { group, amt: 0, tick: (a: number, f: Frame) => tick(a, f, group) };
    this.metas.push(m);
    return group;
  }

  private buildMetaphors() {
    const g = this.globe;
    const lineMat = lineMaterial({ freq: 4, speed: 0.8, pulse: 3 });
    const tangentFrame = (ll: LL, lift = 0.03) => {
      const holder = new THREE.Group();
      const p = g.latLon(ll[0], ll[1], g.radius + lift);
      holder.position.copy(p);
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().normalize());
      return holder;
    };

    // 0 · Strategic Business Advisory: a compass rose of lines at Chennai
    {
      const grp = this.meta((a, f, gr) => {
        gr.scale.setScalar(Math.max(0.001, a));
        gr.children[0].rotation.z = f.time * 0.3;
      });
      const h = tangentFrame(CHENNAI);
      const rose = new THREE.Group();
      rose.add(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.006, 6, 80), lineMat));
      rose.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.004, 6, 60), lineMat));
      for (let i = 0; i < 16; i++) {
        const len = i % 4 === 0 ? 1.05 : i % 2 === 0 ? 0.75 : 0.5;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.007, len, 0.007), lineMat);
        bar.position.set(0, len / 2, 0);
        const piv = new THREE.Group();
        piv.rotation.z = (i / 16) * Math.PI * 2;
        piv.add(bar);
        rose.add(piv);
      }
      h.add(rose);
      grp.add(h);
    }

    // 1 · Opening New Sales Channels: fresh arcs shoot out from both offices
    {
      const targets: [LL, LL][] = [
        [CHENNAI, [35.68, 139.69]], [CHENNAI, [51.5, -0.12]], [CHENNAI, [-33.86, 151.2]],
        [ORLANDO, [19.43, -99.13]], [ORLANDO, [-23.55, -46.63]], [ORLANDO, [43.65, -79.38]],
      ];
      const tubes: DrawTube[] = [];
      const grp = this.meta((a, f) => {
        tubes.forEach((t, i) => t.setProgress(a * clamp(((f.time * 0.6 + i * 0.17) % 1.4) / 0.9)));
      });
      for (const [a, b] of targets) {
        const { tube } = g.arc(a, b, 0.45, 0.01);
        g.spin.remove(tube);
        grp.add(tube);
        tubes.push(tube);
      }
    }

    // 2 · Development of Trade Partners: two nodes linked by a handshake pulse
    {
      const a: LL = [25.2, 55.3],
        b: LL = [1.35, 103.8];
      const { tube, curve } = g.arc(a, b, 0.5, 0.012);
      g.spin.remove(tube);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicNodeMaterial({ color: 0xffffff }));
      const rings = [a, b].map((ll) => {
        const h = tangentFrame(ll, 0.01);
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.006, 6, 40), lineMat);
        h.add(r);
        return h;
      });
      const grp = this.meta((amt, f) => {
        tube.setProgress(amt);
        const s = (Math.sin(f.time * 2.2) + 1) / 2;
        curve.getPointAt(s, bead.position);
        bead.scale.setScalar(Math.max(0.001, amt));
        rings.forEach((r, i) => r.scale.setScalar(Math.max(0.001, amt * (1 + 0.5 * Math.abs(Math.sin(f.time * 3 + i))))));
      });
      grp.add(tube, bead, ...rings);
    }

    // 3 · Project Development & Implementation: a structure builds itself at Orlando
    {
      const h = tangentFrame(ORLANDO, 0);
      h.rotateX(Math.PI / 2);
      const floors: THREE.Mesh[] = [];
      const mat = clayMaterial(PAL.clay, 0.7);
      for (let i = 0; i < 7; i++) {
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.34 - i * 0.025, 0.09, 0.34 - i * 0.025), mat);
        fl.position.y = 0.05 + i * 0.1;
        addEdges(fl, 0.6);
        floors.push(fl);
        h.add(fl);
      }
      const grp = this.meta((a) => floors.forEach((fl, i) => fl.scale.setScalar(Math.max(0.001, smooth(i / 8, i / 8 + 0.2, a)))));
      grp.add(h);
    }

    // 4 · Vendor & Resources Management Systems: a scattered cloud organises into a grid
    {
      const n = 36;
      const cubes: { m: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3 }[] = [];
      const mat = clayMaterial(PAL.teal, 0.45);
      const front = g.latLon(CHENNAI[0], CHENNAI[1], g.radius + 1.2);
      const nrm = front.clone().normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), nrm).normalize();
      const up = new THREE.Vector3().crossVectors(nrm, right);
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mat);
        const gx = (i % 6) - 2.5,
          gy = Math.floor(i / 6) - 2.5;
        const to = front.clone().addScaledVector(right, gx * 0.32).addScaledVector(up, gy * 0.32);
        const from = front
          .clone()
          .addScaledVector(right, (Math.random() - 0.5) * 3.4)
          .addScaledVector(up, (Math.random() - 0.5) * 3.4)
          .addScaledVector(nrm, (Math.random() - 0.5) * 1.6);
        cubes.push({ m, from, to });
      }
      const segPos: number[] = [];
      cubes.forEach((_, i) => {
        if (i % 6 < 5) segPos.push(i, i + 1);
        if (i < 30) segPos.push(i, i + 6);
      });
      const lineGeo = new THREE.BufferGeometry();
      const lp = new Float32Array(segPos.length * 3);
      lineGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
      const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicNodeMaterial({ color: PAL.graphite, transparent: true, opacity: 0.6 }));
      lines.frustumCulled = false;
      const grp = this.meta((a, f) => {
        const k = smooth(0.15, 1, a);
        cubes.forEach((c, i) => {
          c.m.position.lerpVectors(c.from, c.to, k);
          c.m.rotation.set((1 - k) * (f.time + i), (1 - k) * (f.time * 0.7 + i), 0);
          c.m.scale.setScalar(Math.max(0.001, a));
        });
        segPos.forEach((ci, j) => {
          const p = cubes[ci].m.position;
          lp[j * 3] = p.x;
          lp[j * 3 + 1] = p.y;
          lp[j * 3 + 2] = p.z;
        });
        (lineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (lines.material as THREE.LineBasicNodeMaterial).opacity = 0.6 * smooth(0.6, 1, a);
      });
      cubes.forEach((c) => grp.add(c.m));
      grp.add(lines);
    }
  }

  dot(_t: number, out: THREE.Vector3) {
    this.globe.world(CHENNAI[0], CHENNAI[1], 0.14, out);
    return true;
  }

  private spinAt(t: number) {
    return this.spinBase + clamp(t, -0.2, 1.1) * 0.95;
  }

  pose(t: number, out: Pose, f: Frame) {
    const c = this.center.clone().add(this.origin);
    const pull = smooth(0, 0.45, t);
    const dist = lerp(13.5, 18.5, pull);
    const orbit = lerp(-0.18, 0.12, clamp(t));
    const dir = new THREE.Vector3(Math.sin(orbit), 0.16, Math.cos(orbit));
    frameSubject(c, dir, dist, f.portrait ? 0 : 4.2, f, out, 35);
  }

  update(t: number, f: Frame) {
    const g = this.globe;
    g.spin.rotation.y = damp(g.spin.rotation.y, this.spinAt(t) + (f.hover === 4 ? -0.15 : 0), 3, f.dt);
    g.group.rotation.z = 0.12;

    for (const a of this.arcs) {
      const p = smooth(0.06 + a.delay, 0.32 + a.delay, t);
      a.tube.setProgress(p);
      a.node.scale.setScalar(Math.max(0.001, smooth(0.85, 1, p) * (1 + 0.04 * Math.sin(f.time * 2))));
    }
    this.metas.forEach((m, i) => {
      m.amt = damp(m.amt, f.hover === i ? 1 : 0, 5, f.dt);
      m.group.visible = m.amt > 0.01;
      if (m.group.visible) m.tick(m.amt, f);
    });
  }
}
