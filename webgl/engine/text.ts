import * as THREE from "three/webgpu";

function cssFamily(varName: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

/**
 * Giant uppercase word as an alpha-tested plane, so it writes glyph-shaped depth and the
 * Line can weave genuinely in front of and behind it.
 */
export async function textPlane(text: string, height: number, opts: { color?: string; weight?: number; stretch?: string } = {}) {
  const family = cssFamily("--font-display", "sans-serif");
  const weight = opts.weight ?? 700;
  const px = 256;
  try {
    await document.fonts.load(`${weight} ${px}px ${family}`);
  } catch {
    /* fall back to whatever is available */
  }
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const setFont = () => {
    ctx.font = `${weight} ${px}px ${family}`;
    (ctx as unknown as { fontStretch: string }).fontStretch = opts.stretch ?? "expanded";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "-6px";
  };
  setFont();
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  const h = Math.ceil(px * 1.08);
  c.width = w;
  c.height = h;
  setFont();
  ctx.fillStyle = opts.color ?? "#2A2D34";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 20, px * 0.9);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicNodeMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((height * w) / h, height), mat);
  return mesh;
}

/** Draw into a canvas and return a texture (for concept UI cards). */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
