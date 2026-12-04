"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { verticals } from "@/content/services";
import { CHAPTERS, CHAPTER_LABEL, chapterIndex } from "@/lib/chapters";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

const LAST = CHAPTERS.length - 1;

/** Right-edge progress line: five ticks for the five verticals, the red dot slides along it. */
export default function ScrollHud() {
  const pathname = usePathname();
  const entered = useStore((s) => s.entered);
  const chapter = useStore((s) => s.chapter);
  const fill = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const meta = useRef<HTMLParagraphElement>(null);
  const home = pathname === "/";

  useEffect(() => {
    if (!home) return;
    let raf = 0;
    const loop = () => {
      const p = Math.min(1, Math.max(0, shared.V / LAST));
      if (fill.current) fill.current.style.height = `${p * 100}%`;
      if (dot.current) dot.current.style.top = `${p * 100}%`;
      if (meta.current) {
        const i = Math.min(LAST, Math.floor(shared.V));
        const id = CHAPTERS[i];
        const v = verticals.find((x) => x.chapter === id);
        const docP =
          window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const head = v ? `${v.number}/05 · ${v.name}` : CHAPTER_LABEL[id];
        const deg = id === "orbit" ? ` · ${String(Math.round(shared.orbitDeg)).padStart(3, "0")}°` : "";
        const txt = `${head}${deg} · ${String(Math.round(docP * 100)).padStart(2, "0")}%`;
        if (meta.current.textContent !== txt) meta.current.textContent = txt;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [home]);

  if (!home) return null;

  return (
    <>
      <nav className={`hud ${entered ? "is-on" : ""}`} aria-label="Chapters">
        <div className="hud__track">
          <div className="hud__fill" ref={fill} />
        </div>
        {verticals.map((v) => {
          const idx = chapterIndex(v.chapter);
          return (
            <button
              key={v.slug}
              className={`hud__tick ${chapter === idx ? "is-active" : ""}`}
              style={{ top: `${((idx + 0.02) / LAST) * 100}%` }}
              onClick={() => {
                const el = document.getElementById(v.slug);
                if (el) shared.scrollTo?.(el, { duration: 2.4 });
              }}
              aria-label={`Go to ${v.name}`}
            >
              <span className="mono">
                {v.number} {v.short}
              </span>
            </button>
          );
        })}
        <div className="hud__dot" ref={dot} />
      </nav>
      <p className={`hud__meta mono ${entered ? "is-on" : ""}`} ref={meta} aria-hidden="true" />
    </>
  );
}
