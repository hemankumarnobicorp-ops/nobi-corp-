/**
 * Eight invented, abstract monoline marks (concept art for the Branding chapter, never real
 * logos). Each is one continuous polyline in [-1, 1]. Replace with Recraft vector marks later
 * (see ASSETS.md).
 */
type P = [number, number];

const circle = (cx: number, cy: number, r: number, a0: number, a1: number, n = 28): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

export const MARKS: { name: string; pts: P[] }[] = [
  {
    name: "Orbit",
    pts: Array.from({ length: 70 }, (_, i) => {
      const t = i / 69;
      const a = -Math.PI / 2 + t * Math.PI * 4;
      const r = 0.18 + t * 0.72;
      return [Math.cos(a) * r, Math.sin(a) * r] as P;
    }),
  },
  {
    name: "Care",
    pts: [
      [-0.3, 0.9], [0.3, 0.9], [0.3, 0.3], [0.9, 0.3], [0.9, -0.3], [0.3, -0.3], [0.3, -0.9], [-0.3, -0.9],
      [-0.3, -0.3], [-0.9, -0.3], [-0.9, 0.3], [-0.3, 0.3], [-0.3, 0.88],
    ],
  },
  {
    name: "Circuit",
    pts: [
      [-0.95, -0.65], [-0.35, -0.65], [-0.35, 0.15], [0.25, 0.15], [0.25, -0.3], [0.62, -0.3],
      ...circle(0.8, -0.3, 0.18, Math.PI, Math.PI * 3, 20),
    ],
  },
  {
    name: "Industry",
    pts: [
      [-0.9, -0.7], [-0.9, 0.1], [-0.4, 0.6], [-0.4, 0.1], [0.1, 0.6], [0.1, 0.1], [0.6, 0.6], [0.6, -0.7], [-0.88, -0.7],
    ],
  },
  {
    name: "Retail",
    pts: [
      [-0.7, -0.8], [0.7, -0.8], [0.6, 0.35], [0.32, 0.35], ...circle(0, 0.35, 0.32, 0, Math.PI, 16),
      [-0.6, 0.35], [-0.7, -0.78],
    ],
  },
  {
    name: "Stay",
    pts: [
      [-0.9, -0.05], [0, 0.8], [0.9, -0.05], [0.9, -0.35],
      ...Array.from({ length: 30 }, (_, i) => {
        const x = 0.9 - (i / 29) * 1.8;
        return [x, -0.55 + Math.sin(x * 7) * 0.12] as P;
      }),
    ],
  },
  {
    name: "Loop",
    pts: Array.from({ length: 81 }, (_, i) => {
      const a = (i / 80) * Math.PI * 2;
      const d = 1 + Math.sin(a) ** 2;
      return [(0.95 * Math.cos(a)) / d, (0.95 * Math.sin(a) * Math.cos(a)) / d] as P;
    }),
  },
  {
    name: "Peak",
    pts: [
      [-0.95, -0.6], [-0.35, 0.25], [0.02, -0.12], [0.42, 0.6], [0.95, -0.6], [-0.93, -0.6],
    ],
  },
];
