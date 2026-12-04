/**
 * Nobi's monogram, traced from nobicorporation.com/images/N_Logo.png.
 * Two interlocking hooks, point-symmetric about the centre, plus one red dot.
 * Units: the stems run from y = -1 to y = +1 (y up). Shared by the SVG preloader
 * and the 3D tube so the handoff lines up exactly.
 */
export type P2 = [number, number];

const A: P2[] = [
  [-0.216, -0.515],
  [-0.69, -1],
  [-0.69, 1],
  [0.32, -0.03],
];
const B: P2[] = A.map(([x, y]) => [-x, -y] as P2);

export const monogram = {
  strokes: [A, B] as P2[][],
  dot: { x: 0, y: 0.876, r: 0.1 },
  strokeWidth: 0.1,
  /** Bounding box including stroke caps and the dot. */
  box: { minX: -0.75, maxX: 0.75, minY: -1.06, maxY: 1.06 },
};

/** SVG path data (y flipped for SVG space). */
export function monogramPath(stroke: P2[]) {
  return stroke.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(3)} ${(-y).toFixed(3)}`).join(" ");
}

export const monogramViewBox = "-0.8 -1.12 1.6 2.24";
