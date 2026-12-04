"use client";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";
import type { SoundEngine } from "@/audio/SoundEngine";

/** Wires the sound toggle and chapter changes to the procedural score. Never autoplays. */
export default function SoundBridge() {
  useEffect(() => {
    let audio: SoundEngine | null = null;
    let loading: Promise<SoundEngine> | null = null;
    const get = () => {
      if (audio) return Promise.resolve(audio);
      if (!loading)
        loading = import("@/audio/SoundEngine").then(({ SoundEngine }) => {
          audio = new SoundEngine();
          return audio;
        });
      return loading;
    };

    shared.sfx = (name) => {
      if (audio && useStore.getState().sound) audio.sfx(name);
    };

    const unsub = useStore.subscribe((s, p) => {
      if (s.sound !== p.sound) {
        if (s.sound)
          get().then((a) => {
            a.enable(true);
            a.setChapter(useStore.getState().chapter);
          });
        else audio?.enable(false);
      }
      if (s.chapter !== p.chapter && audio && s.sound) {
        audio.setChapter(s.chapter);
        audio.sfx("swell");
      }
    });
    const onVis = () => audio?.suspend(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      unsub();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return null;
}
