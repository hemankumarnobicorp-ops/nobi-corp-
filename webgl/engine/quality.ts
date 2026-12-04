import type { Tier } from "@/lib/store";

export const TIERS: Record<Tier, { dpr: number; post: "full" | "lite" | "none"; particles: number; shadows: boolean; spots: number }> = {
  HIGH: { dpr: 2, post: "full", particles: 1, shadows: true, spots: 6 },
  MEDIUM: { dpr: 1.5, post: "lite", particles: 0.6, shadows: true, spots: 4 },
  LOW: { dpr: 1, post: "none", particles: 0.35, shadows: false, spots: 3 },
};

/** Device heuristic for the starting tier (no network benchmark lookups). */
export function initialTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const q = new URLSearchParams(location.search).get("tier")?.toUpperCase();
  if (q === "HIGH" || q === "MEDIUM" || q === "LOW") return q;
  if (coarse) return mem <= 4 || cores <= 4 ? "LOW" : "MEDIUM";
  if (mem <= 4 || cores <= 4) return "MEDIUM";
  return "HIGH";
}

/** Drops a tier when FPS stays under 50 for 3 seconds. */
export class FpsMonitor {
  private acc = 0;
  private frames = 0;
  private lowFor = 0;
  private cooldown = 4;
  fps = 60;

  sample(dt: number): boolean {
    this.acc += dt;
    this.frames++;
    this.cooldown -= dt;
    if (this.acc < 0.5) return false;
    this.fps = this.frames / this.acc;
    const low = this.fps < 50;
    this.lowFor = low ? this.lowFor + this.acc : 0;
    this.acc = 0;
    this.frames = 0;
    if (this.lowFor >= 3 && this.cooldown <= 0) {
      this.lowFor = 0;
      this.cooldown = 6;
      return true;
    }
    return false;
  }

  /** Pause measurement (tab hidden, heavy one-off work). */
  reset() {
    this.acc = 0;
    this.frames = 0;
    this.lowFor = 0;
    this.cooldown = 4;
  }
}

export const lowerTier = (t: Tier): Tier => (t === "HIGH" ? "MEDIUM" : "LOW");
