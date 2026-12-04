"use client";
import { create } from "zustand";
import type { ChapterKey } from "@/content/services";

export type Tier = "HIGH" | "MEDIUM" | "LOW";
export type CursorMode = "default" | "view" | "drag" | "spot" | "lens";
export type Backend = "pending" | "webgpu" | "webgl2" | "none";

interface State {
  loadProgress: number; // 0..1, real
  ready: boolean; // engine finished building and compiling
  entered: boolean; // visitor passed the preloader
  sound: boolean;
  tier: Tier;
  backend: Backend;
  lite: boolean;
  reducedMotion: boolean;
  chapter: number; // floor(V)
  hover: { chapter: ChapterKey; index: number } | null;
  cursor: CursorMode;
  menuOpen: boolean;
  menuPreview: ChapterKey | null;
  /** When set, the camera is parked at this V instead of following the scroll (service routes). */
  park: number | null;
  selected: ChapterKey[];
  interiorSheet: number;
  formSent: number;
  set: (p: Partial<State>) => void;
}

export const useStore = create<State>((set) => ({
  loadProgress: 0,
  ready: false,
  entered: false,
  sound: false,
  tier: "HIGH",
  backend: "pending",
  lite: false,
  reducedMotion: false,
  chapter: 0,
  hover: null,
  cursor: "default",
  menuOpen: false,
  menuPreview: null,
  park: null,
  selected: [],
  interiorSheet: 0,
  formSent: 0,
  set: (p) => set(p),
}));
