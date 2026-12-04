"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

/** Sound toggle drawn as a waveform line: flat when off, alive when on. */
export default function SoundToggle() {
  const sound = useStore((s) => s.sound);
  const set = useStore((s) => s.set);
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    let raf = 0;
    let amp = 0;
    const draw = (t: number) => {
      const target = useStore.getState().sound ? 1 : 0;
      amp += (target - amp) * 0.08;
      let d = "";
      for (let i = 0; i <= 30; i++) {
        const x = i;
        const env = Math.sin((i / 30) * Math.PI);
        const y = 7 + Math.sin(i * 0.7 + t * 0.006) * 5 * amp * env;
        d += (i ? "L" : "M") + x + " " + y.toFixed(2);
      }
      path.current?.setAttribute("d", d);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <button
      className="sound-toggle"
      aria-pressed={sound}
      aria-label={sound ? "Turn sound off" : "Turn sound on"}
      onClick={() => set({ sound: !sound })}
    >
      <svg viewBox="0 0 30 14" aria-hidden="true">
        <path ref={path} d="M0 7 L30 7" />
      </svg>
      <span>{sound ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
