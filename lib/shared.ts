/**
 * Mutable per-frame values shared between the engine and DOM widgets that read them
 * every animation frame (cursor magnet, HUD). Kept out of Zustand to avoid re-renders.
 */
export const shared = {
  V: 0,
  dotScreen: { x: -999, y: -999, visible: false },
  orbitDeg: 0,
  wipe: 1,
  /** Viewport rectangle (CSS px) the menu wants its live preview drawn into. */
  previewRect: null as null | { x: number; y: number; w: number; h: number },
  /** Set by the engine: navigate to a route (e.g. clicking a 360° diorama). */
  navigate: null as null | ((href: string) => void),
  /** Set by the sound engine. */
  sfx: null as null | ((name: "tick" | "swell" | "hit" | "like" | "whoosh") => void),
  /** Scroll helpers set by AppShell. */
  scrollTo: null as null | ((target: number | string | HTMLElement, opts?: { immediate?: boolean; duration?: number }) => void),
  velocity: 0,
  /** Set by the engine: project the 3D N's bounds to CSS px for the preloader handoff. */
  monogramRect: null as null | (() => { x: number; y: number; w: number; h: number } | null),
  /** Easter egg: typing "nobi" makes the Line write it. */
  easter: null as null | (() => void),
  /** Set by the engine so the DOM can force a re-measure of sections. */
  remeasure: null as null | (() => void),
};
