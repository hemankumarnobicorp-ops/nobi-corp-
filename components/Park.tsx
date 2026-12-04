"use client";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { chapterIndex, type ChapterId } from "@/lib/chapters";

/** On a sub-route, park the persistent camera inside a chapter's world. */
export default function Park({ at, t = 0.45 }: { at: ChapterId; t?: number }) {
  useEffect(() => {
    useStore.getState().set({ park: chapterIndex(at) + t });
    return () => useStore.getState().set({ park: null });
  }, [at, t]);
  return null;
}
