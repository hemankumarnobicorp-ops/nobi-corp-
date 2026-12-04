/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import { uniform, color } from "three/tsl";
import type { ChapterKey } from "@/content/services";
import { PAL, clayMaterial, addEdges, lineMaterial, coneMaterial } from "../materials";
import { landPoints } from "../geo/land";

export interface Mini {
  key: ChapterKey;
  group: THREE.Group;
  glow: { value: number };
  lift: number;
}

let dotsCache: [number, number][] | null = null;

/** Miniature dioramas of the five worlds (used by the 360° ring and the contact strip). */
export function makeMini(key: ChapterKey, scale = 1): Mini {
  const g = new THREE.Group();
  const glow = uniform(0);
  const plinthMat = clayMaterial(PAL.clay, 0.8);
  (plinthMat as any).emissiveNode = color(PAL.teal).mul((glow as any).mul(0.9));
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.24, 48), plinthMat);
  plinth.position.y = 0.12;
  plinth.castShadow = plinth.receiveShadow = true;
  addEdges(plinth, 0.4, 30);
  g.add(plinth);
  const clay = clayMaterial(PAL.clay, 0.82);
  const add = (m: THREE.Mesh, edges = true) => {
    m.castShadow = true;
    if (edges) addEdges(m, 0.45);
    g.add(m);
    return m;
  };
  const line = lineMaterial({ freq: 2, speed: 0.6 });

  switch (key) {
    case "bizdev": {
      const s = add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), clay), false);
      s.position.y = 0.95;
      dotsCache ??= landPoints(2600);
      const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 4, 3), new THREE.MeshBasicNodeMaterial({ color: 0x4a4f5a }), dotsCache.length);
      const m = new THREE.Matrix4();
      dotsCache.forEach(([la, lo], i) => {
        const a = (la * Math.PI) / 180,
          b = (lo * Math.PI) / 180;
        m.makeTranslation(0.63 * Math.cos(a) * Math.sin(b), 0.95 + 0.63 * Math.sin(a), 0.63 * Math.cos(a) * Math.cos(b));
        inst.setMatrixAt(i, m);
      });
      g.add(inst);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.008, 6, 60, Math.PI * 0.9), line);
      arc.position.y = 0.95;
      arc.rotation.set(0.5, 0.3, 0.2);
      g.add(arc);
      break;
    }
    case "branding": {
      const disc = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.06, 40), clay));
      disc.position.y = 0.27;
      const mono = add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.1, 0.16), clayMaterial(PAL.teal, 0.3)));
      mono.position.y = 0.85;
      const top = add(new THREE.Mesh(new THREE.BoxGeometry(0.341, 0.4, 0.161), clay), false);
      top.position.y = 1.2;
      break;
    }
    case "digital": {
      const frames: [number, number, number, number, number][] = [
        [-0.35, 0.95, 0.5, 0.7, 0.25],
        [0.25, 1.05, 0.34, 0.62, -0.3],
        [0.0, 0.62, 0.7, 0.4, 0],
      ];
      for (const [x, y, w, h, ry] of frames) {
        const p = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), clayMaterial(0xf7f8fb, 0.5)));
        p.position.set(x, y, 0);
        p.rotation.y = ry;
      }
      break;
    }
    case "events": {
      const st = add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.7), clayMaterial(0x2a2d34, 0.5)));
      st.position.set(0, 0.3, -0.1);
      for (const x of [-0.62, 0.62]) {
        const p = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), clayMaterial(0xa9b0ba, 0.4)), false);
        p.position.set(x, 0.69, -0.3);
      }
      const beam = add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.05), clayMaterial(0xa9b0ba, 0.4)), false);
      beam.position.set(0, 1.14, -0.3);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.8, 24, 1, true), coneMaterial());
      (cone.material as any).userData.k.value = 1.4;
      cone.position.set(0, 0.74, -0.25);
      g.add(cone);
      break;
    }
    case "interiors": {
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), clay));
      base.position.y = 0.49;
      const roof = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0001, 0.68, 0.4, 4, 1), clay));
      roof.position.y = 0.94;
      roof.rotation.y = Math.PI / 4;
      const door = add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.02), clayMaterial(PAL.teal, 0.4)), false);
      door.position.set(0.15, 0.39, 0.41);
      break;
    }
  }
  g.scale.setScalar(scale);
  return { key, group: g, glow, lift: 0 };
}
