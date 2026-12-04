"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

/** Ring + dot cursor. Context modes come from [data-cursor] in the DOM or from the engine. */
export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let x = -100,
      y = -100,
      rx = -100,
      ry = -100;
    let domMode: string | null = null;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = (e.target as HTMLElement)?.closest?.("[data-cursor], a, button, input, textarea, select, label");
      if (!t) domMode = null;
      else if (t.hasAttribute("data-cursor")) domMode = t.getAttribute("data-cursor");
      else domMode = "link";
    };
    const onLeave = () => {
      x = y = -100;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    const loop = () => {
      const s = useStore.getState();
      let mode: string = s.cursor;
      if (domMode === "link") mode = "default";
      else if (domMode) mode = domMode;
      if (s.menuOpen) mode = domMode && domMode !== "link" ? domMode : "default";

      let tx = x,
        ty = y;
      let magnet = false;
      const d = shared.dotScreen;
      if (d.visible && mode === "default" && !domMode) {
        const dist = Math.hypot(d.x - x, d.y - y);
        if (dist < 70) {
          tx = d.x;
          ty = d.y;
          magnet = true;
        }
      }
      rx += (tx - rx) * 0.2;
      ry += (ty - ry) * 0.2;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (label.current) {
        label.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
        label.current.textContent = mode === "drag" ? "DRAG" : mode === "view" ? "VIEW" : "";
      }
      if (root.current) {
        if (root.current.dataset.mode !== mode) root.current.dataset.mode = mode;
        root.current.classList.toggle("is-magnet", magnet);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="cursor" ref={root} aria-hidden="true" data-mode="default">
      <div className="cursor__ring" ref={ring} />
      <div className="cursor__dot" ref={dot} />
      <span className="cursor__label" ref={label} style={{ left: 0, top: 0 }} />
    </div>
  );
}
