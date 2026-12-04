"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";
import Header from "./Header";
import Menu from "./Menu";
import Preloader from "./Preloader";
import Cursor from "./Cursor";
import ScrollHud from "./ScrollHud";
import WebGLCanvas from "./WebGLCanvas";
import ConsentBanner from "./ConsentBanner";
import MobileCta from "./MobileCta";
import LiteArt from "./LiteArt";
import SoundBridge from "./SoundBridge";
import RevealManager from "./RevealManager";

gsap.registerPlugin(ScrollTrigger);

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const first = useRef(true);

  // Mode flags and smooth scroll
  useEffect(() => {
    const html = document.documentElement;
    const reducedMotion = html.classList.contains("reduce-motion");
    const lite = html.classList.contains("lite");
    useStore.getState().set({ reducedMotion, lite });

    let lenis: Lenis | null = null;
    let tick: ((t: number) => void) | null = null;
    if (!reducedMotion) {
      lenis = new Lenis({ lerp: 0.09, autoRaf: false, syncTouch: false });
      lenisRef.current = lenis;
      tick = (t: number) => lenis!.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      lenis.on("scroll", (l: Lenis) => {
        shared.velocity = l.velocity;
        ScrollTrigger.update();
      });
      if (!lite) lenis.stop();
    }

    shared.scrollTo = (target, opts = {}) => {
      if (lenis) {
        lenis.scrollTo(target as never, {
          immediate: opts.immediate,
          duration: opts.duration,
          easing: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
          force: true,
        });
        return;
      }
      const y =
        typeof target === "number"
          ? target
          : (typeof target === "string" ? document.querySelector<HTMLElement>(target) : target)?.getBoundingClientRect()
              .top! + window.scrollY;
      window.scrollTo({ top: y || 0, behavior: opts.immediate || reducedMotion ? "auto" : "smooth" });
    };

    // Lenis resumes once the visitor has entered
    const unsub = useStore.subscribe((s, p) => {
      if (s.entered && !p.entered) {
        html.classList.remove("is-preloading");
        lenis?.start();
      }
      if (s.menuOpen !== p.menuOpen) {
        html.classList.toggle("menu-open", s.menuOpen);
        if (s.menuOpen) lenis?.stop();
        else if (s.entered) lenis?.start();
      }
      if (s.lite !== p.lite) {
        html.classList.toggle("lite", s.lite);
        if (s.lite) {
          html.classList.remove("is-preloading");
          lenis?.start();
        }
      }
    });

    // Easter egg: type "nobi"
    let buf = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-4);
      if (buf === "nobi") {
        buf = "";
        shared.easter?.();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      unsub();
      window.removeEventListener("keydown", onKey);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Route changes: reset scroll, play the wipe out, mark home vs sub-route
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("route-home", pathname === "/");
    html.classList.toggle("route-sub", pathname !== "/");
    if (first.current) {
      first.current = false;
      if (window.location.hash) {
        const el = document.getElementById(window.location.hash.slice(1));
        if (el) setTimeout(() => shared.scrollTo?.(el, { immediate: true }), 300);
      }
      return;
    }
    const hash = window.location.hash;
    const el = hash ? document.getElementById(hash.slice(1)) : null;
    if (el) shared.scrollTo?.(el, { immediate: true });
    else shared.scrollTo?.(0, { immediate: true });
    shared.remeasure?.();
    setTimeout(() => shared.remeasure?.(), 400);
    ScrollTrigger.refresh();

    const wipe = document.querySelector<HTMLElement>(".page-wipe");
    if (wipe) {
      gsap.killTweensOf(wipe);
      gsap.fromTo(
        wipe,
        { clipPath: "inset(0 0% 0 0)" },
        { clipPath: "inset(0 0% 0 100%)", duration: 0.75, ease: "power3.inOut", delay: 0.05 }
      );
    }
    (document.getElementById("main") as HTMLElement | null)?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <div className="lite-bg" aria-hidden="true">
        <LiteArt />
      </div>
      <WebGLCanvas />
      <div className="veil" aria-hidden="true" />
      <Header />
      <Menu />
      <Preloader />
      <Cursor />
      <ScrollHud />
      <SoundBridge />
      <RevealManager />
      {children}
      <div className="page-wipe" aria-hidden="true" />
      <ConsentBanner />
      <MobileCta />
    </>
  );
}
