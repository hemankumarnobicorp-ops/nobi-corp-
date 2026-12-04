/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import {
  uniform,
  uv,
  time,
  vec2,
  vec3,
  float,
  sin,
  cos,
  mix,
  smoothstep,
  fract,
  color,
  normalView,
  positionViewDirection,
  positionLocal,
  positionWorld,
  cameraPosition,
  screenUV,
  distance,
  abs,
  min,
  max,
  fwidth,
  step,
  Fn,
  vertexColor,
  normalWorld,
} from "three/tsl";

// Brand palette (sRGB hex; three converts to linear)
export const PAL = {
  mist: 0xeef0f7,
  blush: 0xf4e6ea,
  graphite: 0x2a2d34,
  steel: 0x8a909c,
  signal: 0xe3262e,
  teal: 0x20576e,
  ink: 0x0e1014,
  clay: 0xf1f2f6,
  clayShade: 0xe3e5ec,
  blueprint: 0xe4eaf2, // whiteprint paper: keeps the DOM copy legible over the drawing
  blueprintLine: 0x2b5d86,
};

/** Shared global uniforms, written by the engine every frame. */
export const U = {
  velocity: uniform(0),
  night: uniform(0),
  aspect: uniform(1),
  pointerUV: uniform(new THREE.Vector2(0.5, 0.5)),
  ca: uniform(0),
};

const T: any = time;

/** Fresnel rim term (0 facing the camera, 1 at grazing angles). */
const fresnel = (power = 3): any => (float(1) as any).sub(abs(normalView.dot(positionViewDirection) as any)).pow(power);

/**
 * The Line. Brushed graphite with a thin fresnel rim and a live emissive pulse travelling along it
 * (uv.x scrolled by time). Optional wobble driven by scroll velocity.
 */
export function lineMaterial(opts: { freq?: number; speed?: number; pulse?: number; wobble?: number; tint?: number } = {}) {
  const { freq = 6, speed = 0.35, pulse = 2.4, wobble = 0, tint = PAL.graphite } = opts;
  const m = new THREE.MeshStandardNodeMaterial({ color: tint, roughness: 0.32, metalness: 0.55 });
  const along: any = uv().x;
  const band: any = fract(along.mul(freq).sub(T.mul(speed)));
  const peak: any = smoothstep(0.0, 0.035, band).mul(float(1).sub(smoothstep(0.035, 0.16, band)));
  const intensity = uniform(pulse);
  const glow = (U.night as any).mul(1.6).add(1);
  m.emissiveNode = vec3(1, 0.97, 0.95)
    .mul(peak.mul(intensity).mul(glow))
    .add(vec3(0.85, 0.88, 0.95).mul(fresnel(3).mul(0.22)));
  if (wobble > 0) {
    const a: any = along.mul(wobble);
    const amp: any = abs(U.velocity as any).min(1.5).mul(0.07);
    m.positionNode = (positionLocal as any).add(vec3(sin(a.add(T.mul(2.1))), cos(a.mul(1.3).add(T.mul(1.7))), 0).mul(amp));
  }
  (m as any).userData.pulse = intensity;
  return m;
}

/** The red dot: glossy lacquer with clearcoat and a tiny emissive core. */
export function dotMaterial() {
  const m = new THREE.MeshPhysicalNodeMaterial({
    color: PAL.signal,
    roughness: 0.18,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  const glow = uniform(0);
  const facing: any = float(1).sub(fresnel(1.5));
  m.emissiveNode = color(PAL.signal).mul(facing.mul(0.85).add(0.15).mul((glow as any).mul(1.2).add(0.9)));
  (m as any).userData.glow = glow;
  return m;
}

/** Architect's-maquette clay. */
export function clayMaterial(hex = PAL.clay, rough = 0.86) {
  return new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough, metalness: 0 });
}

/** Hairline edges that make every maquette look drawn by the Line. */
export function edgeMaterial(opacity = 0.42, hex = PAL.graphite) {
  return new THREE.LineBasicNodeMaterial({ color: hex, transparent: true, opacity, depthWrite: false });
}

export function addEdges(mesh: THREE.Mesh, opacity = 0.42, angle = 25, hex = PAL.graphite) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), edgeMaterial(opacity, hex));
  mesh.add(e);
  return e;
}

/** Mist → blush daylight, crossfading to an ink night for the Event chapter. */
export function backgroundNode(): any {
  return Fn(() => {
    const p: any = screenUV;
    const k: any = smoothstep(0.2, 1.25, p.x.mul(0.55).add(p.y.oneMinus().mul(0.25)).add(p.y.mul(0.45)));
    const day: any = mix(color(PAL.mist), color(PAL.blush), k.mul(0.85));
    const g: any = float(1).sub(smoothstep(0.0, 0.75, distance(p, vec2(0.8, 0.22))));
    const dayC: any = mix(day, color(0xf8eef0), g.mul(0.55));
    const nightC: any = mix(color(0x0b0d11), color(0x10202b), smoothstep(0.0, 1.0, p.y).mul(0.8));
    return mix(dayC, nightC, U.night);
  })();
}

/** Infinite-feeling architectural floor grid that fades toward the horizon. */
export function groundMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
  const gridLine = (scale: number): any => {
    const p: any = (positionWorld as any).xz.div(scale);
    const g: any = abs(fract(p.sub(0.5)).sub(0.5)).div(fwidth(p));
    return float(1).sub(min(min(g.x, g.y), float(1)));
  };
  const fade: any = float(1).sub(smoothstep(6.0, 42.0, distance(positionWorld, cameraPosition)));
  const lines: any = max(gridLine(1).mul(0.22), gridLine(5).mul(0.5)).mul(fade);
  const baseDay = color(0xe7e9f1);
  const baseNight = color(0x0d1015);
  const base: any = mix(baseDay, baseNight, U.night);
  const lineCol: any = mix(color(PAL.steel), color(0x2f6f8a), U.night);
  m.colorNode = mix(base, lineCol, lines);
  return m;
}

/** Soft additive light shaft (billboard plane, vertical gradient). */
export function shaftMaterial(strength = 0.22) {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const u: any = uv();
  const across: any = float(1).sub(abs(u.x.sub(0.5)).mul(2)).pow(2);
  const along: any = smoothstep(0.0, 0.9, u.y);
  const k = uniform(strength);
  m.colorNode = vec3(1, 0.96, 0.94);
  m.opacityNode = across.mul(along).mul(k).mul(float(1).sub(U.night));
  (m as any).userData.k = k;
  return m;
}

/** Volumetric spotlight cone: brighter at the apex, soft at the edges. */
export function coneMaterial(hex = 0xfff4e6) {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const k = uniform(0);
  const u: any = uv();
  const edge: any = abs(normalView.dot(positionViewDirection) as any).pow(1.6);
  const fall: any = u.y.pow(1.4); // ConeGeometry uv.y: 0 at base, 1 at apex
  m.colorNode = color(hex);
  m.opacityNode = edge.mul(fall).mul(k).mul(0.32);
  (m as any).userData.k = k;
  return m;
}

/**
 * Blueprint ↔ reality material for the Interior chapter. Uses vertex colours for the "real"
 * finish; left of the wipe (screen x < wipe), and outside the cursor lens, it renders as a
 * blueprint (unlit blue with subtle facet shading). The lens shows reality through the drawing.
 */
export function wipeMaterial(wipe: any, lens: any, opts: { useVertexColor?: boolean; real?: number; grid?: boolean } = {}) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7, metalness: 0 });
  const mask = blueprintMask(wipe, lens);
  const real: any = opts.useVertexColor ? vertexColor() : color(opts.real ?? 0xe9e6e1);
  let bp: any = color(PAL.blueprint).mul(float(0.9).add((normalWorld as any).y.mul(0.07)).add((normalWorld as any).x.mul(0.03)));
  if (opts.grid) {
    const p: any = (positionWorld as any).xy.add((positionWorld as any).zz).mul(2.0);
    const g: any = abs(fract(p.sub(0.5)).sub(0.5)).div(fwidth(p));
    const line: any = float(1).sub(min(min(g.x, g.y), float(1)));
    bp = mix(bp, color(0x7fa3c4), line.mul(0.55));
  }
  // Paper is lit like everything else (no emissive: emissive feeds the selective bloom).
  m.colorNode = mix(real, bp, mask);
  m.roughnessNode = mix(float(0.7), float(1), mask);
  return m;
}

export function blueprintMask(wipe: any, lens: any): any {
  const s: any = screenUV;
  const left: any = float(1).sub(step(wipe, s.x));
  const asp: any = vec2(U.aspect, 1);
  const d: any = distance(s.mul(asp), (U.pointerUV as any).mul(asp));
  const inLens: any = float(1).sub(smoothstep(0.1, 0.125, d)).mul(lens);
  return left.mul(float(1).sub(inLens));
}

export function wipeEdgeMaterial(wipe: any, lens: any) {
  const m = new THREE.LineBasicNodeMaterial({ color: PAL.blueprintLine, transparent: true, depthWrite: false });
  m.opacityNode = blueprintMask(wipe, lens).mul(0.9);
  return m;
}
