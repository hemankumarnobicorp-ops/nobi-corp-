"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { monogram, monogramPath, monogramViewBox } from "@/content/monogram";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

/**
 * 00 · Preloader. The N draws itself as one stroke, tied to real loading progress.
 * Then the SVG flies onto the 3D N's projected bounds and the canvas fades in beneath it.
 */
export default function Preloader() {
  const [gone, setGone] = useState(false);
  const [canEnter, setCanEnter] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const started = useRef(performance.now());

  useEffect(() => {
    if (document.documentElement.classList.contains("lite")) {
      useStore.getState().set({ entered: true });
      setGone(true);
      return;
    }
    let raf = 0;
    let shown = 0;
    const paths = svg.current?.querySelectorAll("path");
    const loop = () => {
      const s = useStore.getState();
      if (s.lite || s.backend === "none") {
        useStore.getState().set({ entered: true, lite: true });
        setGone(true);
        return;
      }
      // Never fake progress: display can only trail the real value.
      const minTime = Math.min(1, (performance.now() - started.current) / 1400);
      const target = Math.min(s.loadProgress, minTime);
      shown += (target - shown) * 0.12;
      if (target >= 1 && 1 - shown < 0.004) shown = 1;
      paths?.forEach((p, i) => {
        const local = Math.min(1, Math.max(0, shown * 2 - i));
        p.style.strokeDashoffset = String(1 - local);
      });
      if (count.current) count.current.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      if (shown >= 1 && s.ready) {
        const dot = svg.current?.querySelector("circle");
        if (dot) gsap.to(dot, { attr: { r: monogram.dot.r }, duration: 0.9, ease: "elastic.out(1, 0.45)" });
        setCanEnter(true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!canEnter || !buttons.current) return;
    gsap.fromTo(buttons.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", delay: 0.25 });
    setTimeout(() => buttons.current?.querySelector("button")?.focus({ preventScroll: true }), 300);
  }, [canEnter]);

  const enter = async (withSound: boolean) => {
    const set = useStore.getState().set;
    // iOS gyroscope permission must be requested inside a user gesture.
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
      .DeviceOrientationEvent;
    if (DOE?.requestPermission && matchMedia("(pointer: coarse)").matches) {
      DOE.requestPermission().catch(() => undefined);
    }
    set({ sound: withSound });
    const el = svg.current;
    // The mark flies into the 3D N only where the N is on screen (the home page).
    const target = useStore.getState().park == null ? shared.monogramRect?.() : null;
    document.querySelector(".webgl")?.classList.add("is-on");
    root.current?.classList.add("is-handoff");
    gsap.to(buttons.current, { opacity: 0, y: 8, duration: 0.3 });
    gsap.to(root.current?.querySelectorAll(".preloader__count, .preloader__brand") ?? [], { opacity: 0, duration: 0.4 });

    const finish = () => {
      set({ entered: true });
      gsap.to(el, {
        opacity: 0,
        duration: 0.5,
        delay: 0.35,
        onComplete: () => setGone(true),
      });
    };
    if (el && target) {
      const r = el.getBoundingClientRect();
      gsap.set(el, { left: r.left, top: r.top, width: r.width, xPercent: 0, yPercent: 0, x: 0, y: 0, transform: "none" });
      gsap.to(el, {
        left: target.x,
        top: target.y,
        width: target.w,
        duration: 1.1,
        ease: "power3.inOut",
        onComplete: finish,
      });
    } else finish();
  };

  if (gone) return null;

  return (
    <div className="preloader" ref={root} role="dialog" aria-label="Loading Nobi Corporation" aria-modal="true">
      <svg ref={svg} className="preloader__mark" viewBox={monogramViewBox} aria-hidden="true">
        {monogram.strokes.map((s, i) => (
          <path key={i} d={monogramPath(s)} pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
        ))}
        <circle cx={monogram.dot.x} cy={-monogram.dot.y} r={0} />
      </svg>
      <p className="preloader__brand mono brand-font">Nobi Corporation · One line. Every solution.</p>
      <p className="preloader__count" aria-live="polite">
        <span ref={count}>000</span>
      </p>
      <div ref={buttons} className={`preloader__enter ${canEnter ? "is-on" : ""}`}>
        <button className="btn-line" onClick={() => enter(true)}>
          [ Enter with sound ]
        </button>
        <button className="btn-line btn-line--ghost" onClick={() => enter(false)}>
          [ Enter ]
        </button>
      </div>
    </div>
  );
}
