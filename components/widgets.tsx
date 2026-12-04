"use client";
import { useEffect, useRef, useState } from "react";
import { offices, localTime } from "@/content/offices";
import { interiorSheets, type ChapterKey, type ServiceItem } from "@/content/services";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";
import TransitionLink from "./TransitionLink";

/** Ticks every 15s; renders nothing time-dependent on the server to avoid hydration drift. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function HeroCoords() {
  const now = useNow();
  return (
    <p className="mono" style={{ margin: 0 }}>
      {offices.map((o, i) => (
        <span key={o.id}>
          {i ? " · " : ""}
          {o.city} {Math.abs(o.lat).toFixed(2)}°{o.lat >= 0 ? "N" : "S"}
          {now ? ` ${localTime(o.timeZone, now)}` : ""}
        </span>
      ))}
    </p>
  );
}

export function OfficeTime({ tz }: { tz: string }) {
  const now = useNow();
  return <span suppressHydrationWarning>{now ? localTime(tz, now) : "--:--"}</span>;
}

export function RoundTheClock() {
  const now = useNow();
  const [a, b] = offices;
  return (
    <p className="mono" aria-live="off" style={{ fontSize: 13 }}>
      {now
        ? `It's ${localTime(a.timeZone, now)} in ${a.city}, ${localTime(b.timeZone, now)} in ${b.city}. Working round the clock.`
        : "Working round the clock."}
    </p>
  );
}

/** Words light up from grey to graphite as the reader scrolls past them. */
export function ScrubText({ text, className, as: Tag = "p" }: { text: string; className?: string; as?: "p" | "h2" | "h3" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLElement>(".scrub-word"));
    const html = document.documentElement;
    if (html.classList.contains("reduce-motion") || html.classList.contains("lite")) {
      words.forEach((w) => w.classList.add("is-lit"));
      return;
    }
    let raf = 0;
    const section = el.closest<HTMLElement>(".chapter");
    const sticky = el.closest<HTMLElement>(".chapter__sticky");
    const loop = () => {
      const vh = window.innerHeight;
      let p: number;
      if (section && sticky && getComputedStyle(sticky).position === "sticky") {
        const r = section.getBoundingClientRect();
        p = -r.top / Math.max(1, r.height - vh * 1.6);
      } else {
        const r = el.getBoundingClientRect();
        p = (vh * 0.9 - r.top) / (vh * 0.6 + r.height);
      }
      const lit = Math.round(Math.min(1, Math.max(0, p)) * words.length);
      words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <Tag ref={ref as never} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="scrub-word">
          {w}{" "}
        </span>
      ))}
    </Tag>
  );
}

const Arrow = () => (
  <svg className="row__arrow" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M2 9h13M10 4l5 5-5 5" />
  </svg>
);

/** Noomo-style service rows: hovering (or focusing) a row summons its metaphor in the 3D world. */
export function ServiceRows({ chapter, slug, services }: { chapter: ChapterKey; slug: string; services: ServiceItem[] }) {
  const hover = useStore((s) => s.hover);
  const set = useStore((s) => s.set);
  return (
    <ul className="rows" onMouseLeave={() => set({ hover: null })}>
      {services.map((s, i) => {
        const active = hover?.chapter === chapter && hover.index === i;
        return (
          <li key={s.name} data-reveal data-delay={0.15 + i * 0.05}>
            <TransitionLink
              href={`/services/${slug}#s-${i + 1}`}
              className={`row ${active ? "is-active" : ""}`}
              onMouseEnter={() => {
                set({ hover: { chapter, index: i } });
                shared.sfx?.("tick");
              }}
              onFocus={() => set({ hover: { chapter, index: i } })}
              onBlur={() => set({ hover: null })}
            >
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <span>{s.name}</span>
              <Arrow />
            </TransitionLink>
          </li>
        );
      })}
    </ul>
  );
}

/** Event chapter: services as large type, lit by the cursor's follow spot. */
export function SweptList({ chapter, slug, services }: { chapter: ChapterKey; slug: string; services: ServiceItem[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const set = useStore((s) => s.set);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let sx = -400,
      sy = -400,
      cx = -400,
      cy = -400,
      raf = 0,
      t0 = performance.now();
    const onMove = (e: PointerEvent) => {
      sx = e.clientX;
      sy = e.clientY;
    };
    const loop = (t: number) => {
      // Without a pointer (touch), a slow automatic sweep keeps the type alive.
      if (sx < -300) {
        const k = (t - t0) / 1000;
        const r = el.getBoundingClientRect();
        cx = r.left + r.width * (0.5 + 0.45 * Math.sin(k * 0.8));
        cy = r.top + r.height * (0.5 + 0.35 * Math.sin(k * 1.3));
      } else {
        cx += (sx - cx) * 0.18;
        cy += (sy - cy) * 0.18;
      }
      el.style.setProperty("--sx", `${cx}px`);
      el.style.setProperty("--sy", `${cy}px`);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <ul className="events__list" ref={ref} onMouseLeave={() => set({ hover: null })}>
      {services.map((s, i) => (
        <li key={s.name} data-reveal data-delay={0.2 + i * 0.08}>
          <TransitionLink
            href={`/services/${slug}#s-${i + 1}`}
            className="events__item"
            data-cursor="spot"
            onMouseEnter={() => set({ hover: { chapter, index: i } })}
            onFocus={() => set({ hover: { chapter, index: i } })}
          >
            {s.name}
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
}

/** Interior chapter drawing-set rail. The engine reports the active sheet; clicking jumps to it. */
export function SheetRail() {
  const active = useStore((s) => s.interiorSheet);
  const ref = useRef<HTMLDivElement>(null);
  const jump = (k: number) => {
    const section = ref.current?.closest<HTMLElement>(".chapter");
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const span = section.offsetHeight - window.innerHeight;
    shared.scrollTo?.(top + span * ((k + 0.55) / 6) * 0.92, { duration: 1.6 });
  };
  return (
    <div className="rail" ref={ref} role="group" aria-label="Drawing set">
      {interiorSheets.map((s, k) => (
        <button
          key={s.code}
          className={`sheet ${active === k ? "is-active" : ""}`}
          aria-pressed={active === k}
          onClick={() => jump(k)}
        >
          <b>SHEET {s.code}</b>
          <span className="mono">{s.name}</span>
        </button>
      ))}
    </div>
  );
}

export function OrbitDegrees() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (ref.current) ref.current.textContent = `${String(Math.round(shared.orbitDeg)).padStart(3, "0")}°`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <p className="orbit__deg" ref={ref} aria-hidden="true">
      000°
    </p>
  );
}

/**
 * Fades and lifts its children out as their chapter scrolls on, so copy leaves the frame when the
 * camera starts to travel. Progress is the share of the chapter's sticky run scrolled through.
 */
export function ScrollExit({ from = 0.22, to = 0.55, children }: { from?: number; to?: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ch = el?.closest<HTMLElement>(".chapter");
    if (!el || !ch) return;
    let raf = 0;
    const run = () => {
      raf = 0;
      // Phones lay chapters out as plain flowing sections (no sticky run): the copy simply
      // scrolls away, so there is nothing to fade. Lite mode keeps everything plain too.
      const sticky = ch.querySelector<HTMLElement>(".chapter__sticky");
      const flowing = !sticky || getComputedStyle(sticky).position !== "sticky";
      const span = ch.offsetHeight - innerHeight;
      let k = 0;
      if (!flowing && span > 1 && !document.documentElement.classList.contains("lite")) {
        const p = (scrollY - ch.offsetTop) / span;
        k = Math.min(1, Math.max(0, (p - from) / (to - from)));
      }
      el.style.opacity = String(1 - k);
      el.style.transform = k ? `translate3d(0, ${(-k * 8).toFixed(2)}vh, 0)` : "";
      el.style.visibility = k >= 1 ? "hidden" : "";
    };
    const on = () => (raf ||= requestAnimationFrame(run));
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    run();
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [from, to]);
  return (
    <div ref={ref} className="scroll-exit">
      {children}
    </div>
  );
}
