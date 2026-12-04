"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

type EngineModule = typeof import("@/webgl/engine/Engine");
let engine: InstanceType<EngineModule["Engine"]> | null = null;

/** Host for the one persistent canvas. The engine is loaded lazily and lives for the session. */
export default function WebGLCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    shared.navigate = (href) => {
      // Route through the same wipe as TransitionLink
      const wipe = document.querySelector<HTMLElement>(".page-wipe");
      if (wipe && !document.documentElement.classList.contains("reduce-motion")) {
        import("gsap").then(({ default: gsap }) =>
          gsap.fromTo(
            wipe,
            { clipPath: "inset(0 100% 0 0)" },
            { clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: "power3.inOut", onComplete: () => router.push(href) }
          )
        );
      } else router.push(href);
    };
  }, [router]);

  useEffect(() => {
    if (document.documentElement.classList.contains("lite")) return;
    if (engine) {
      engine.attach(host.current!);
      return;
    }
    let cancelled = false;
    import("@/webgl/engine/Engine")
      .then(async ({ Engine }) => {
        if (cancelled || !host.current) return;
        engine = new Engine(host.current);
        // Dev-only handle for debugging and automated screenshots.
        if (process.env.NODE_ENV !== "production") (window as unknown as { __nobi: unknown }).__nobi = engine;
        await engine.init((p) => useStore.getState().set({ loadProgress: p }));
        useStore.getState().set({ ready: true, loadProgress: 1 });
      })
      .catch((err) => {
        console.warn("[nobi] WebGL unavailable, switching to Lite mode.", err);
        useStore.getState().set({ backend: "none", lite: true, ready: true, loadProgress: 1 });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <div className="webgl" ref={host} aria-hidden="true" />;
}
