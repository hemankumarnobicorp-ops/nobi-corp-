import * as THREE from "three/webgpu";
import { landPoints } from "../geo/land";
import { PAL, clayMaterial, lineMaterial } from "../materials";
import { DrawTube } from "../engine/core";
import { color, float, abs, normalView, positionViewDirection } from "three/tsl";

const D2R = Math.PI / 180;

/** Stylised dot-matrix globe: instanced points over land, maquette-white core, fresnel halo. */
export class Globe {
  readonly group = new THREE.Group();
  readonly spin = new THREE.Group(); // rotate this one
  readonly radius: number;
  private static lineMat: THREE.Material | null = null;

  constructor(radius: number, candidates: number) {
    this.radius = radius;
    this.group.add(this.spin);

    const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.985, 72, 48), clayMaterial(PAL.clay, 0.9));
    core.castShadow = true;
    core.receiveShadow = true;
    this.spin.add(core);

    const pts = landPoints(candidates);
    const dotGeo = new THREE.CircleGeometry(radius * 0.0105, 6);
    const dotMat = new THREE.MeshBasicNodeMaterial({ color: 0x4a4f5a, side: THREE.DoubleSide });
    const dots = new THREE.InstancedMesh(dotGeo, dotMat, pts.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();
    const z = new THREE.Vector3(0, 0, 1);
    pts.forEach(([lat, lon], i) => {
      this.latLon(lat, lon, radius * 1.002, p);
      q.setFromUnitVectors(z, p.clone().normalize());
      m.compose(p, q, s);
      dots.setMatrixAt(i, m);
    });
    dots.instanceMatrix.needsUpdate = true;
    this.spin.add(dots);

    // Halo
    const haloMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fr: any = (float(1) as any).sub(abs(normalView.dot(positionViewDirection) as any)).pow(3);
    haloMat.colorNode = color(0xffffff);
    haloMat.opacityNode = fr.mul(0.9);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.04, 48, 32), haloMat);
    this.group.add(halo);
  }

  static line() {
    if (!Globe.lineMat) Globe.lineMat = lineMaterial({ freq: 3, speed: 0.6, pulse: 3 });
    return Globe.lineMat;
  }

  /** Local position on (or above) the sphere. lon = 0 faces +z. */
  latLon(lat: number, lon: number, r = this.radius, out = new THREE.Vector3()) {
    const la = lat * D2R,
      lo = lon * D2R;
    return out.set(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo));
  }

  /** Great-circle arc lifted off the surface, as a drawable tube (in spin-local space). */
  arc(a: [number, number], b: [number, number], lift = 0.35, radius = 0.012) {
    const va = this.latLon(a[0], a[1], 1);
    const vb = this.latLon(b[0], b[1], 1);
    const angle = va.angleTo(vb);
    const pts: THREE.Vector3[] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const v = new THREE.Vector3().copy(va).multiplyScalar(Math.sin((1 - t) * angle)).addScaledVector(vb, Math.sin(t * angle));
      v.divideScalar(Math.sin(angle) || 1).normalize();
      const h = this.radius * (1.005 + lift * Math.sin(Math.PI * t) * Math.min(1, angle / 1.2 + 0.25));
      pts.push(v.multiplyScalar(h));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new DrawTube(curve, 96, radius, Globe.line(), 5);
    tube.setProgress(0);
    this.spin.add(tube);
    return { tube, curve };
  }

  /** World position of a lat/lon after the globe's transforms. */
  world(lat: number, lon: number, lift = 0, out = new THREE.Vector3()) {
    this.latLon(lat, lon, this.radius + lift, out);
    return this.spin.localToWorld(out);
  }
}
