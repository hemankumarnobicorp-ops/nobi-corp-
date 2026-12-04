"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { verticals } from "@/content/services";
import { offices, contactEmail, telHref } from "@/content/offices";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";
import TransitionLink from "./TransitionLink";

/** Full-screen menu. Hovering a vertical flies the live canvas into the preview window. */
export default function Menu() {
  const open = useStore((s) => s.menuOpen);
  const preview = useStore((s) => s.menuPreview);
  const set = useStore((s) => s.set);
  const root = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = el.querySelectorAll(".menu__item .h-chapter");
    if (open) {
      gsap.fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 });
      const first = el.querySelector<HTMLElement>("a");
      first?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && set({ menuOpen: false, menuPreview: null });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, set]);

  // Cut a hole in the blur where the live viewport sits, and tell the engine where it is.
  useEffect(() => {
    const update = () => {
      const bg = root.current?.querySelector<HTMLElement>(".menu__bg");
      const r = win.current?.getBoundingClientRect();
      if (!bg || !r || !open || r.width === 0) {
        shared.previewRect = null;
        bg?.style.removeProperty("--hole");
        return;
      }
      shared.previewRect = { x: r.left, y: r.top, w: r.width, h: r.height };
      const hole = `linear-gradient(#000 0 0) 0 0 / 100% 100% no-repeat, linear-gradient(#000 0 0) ${r.left}px ${r.top}px / ${r.width}px ${r.height}px no-repeat`;
      bg.style.setProperty("--hole", hole);
      bg.style.setProperty("-webkit-mask-composite", "xor");
      bg.style.setProperty("mask-composite", "exclude");
    };
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      shared.previewRect = null;
    };
  }, [open]);

  const active = verticals.find((v) => v.chapter === preview);

  return (
    <div id="site-menu" ref={root} className={`menu ${open ? "is-open" : ""}`} aria-hidden={!open} inert={!open}>
      <div className="menu__bg" onClick={() => set({ menuOpen: false, menuPreview: null })} />
      <ul className="menu__list" onMouseLeave={() => set({ menuPreview: null })}>
        {verticals.map((v) => (
          <li key={v.slug} className="menu__item">
            <TransitionLink
              href={`/services/${v.slug}`}
              onMouseEnter={() => set({ menuPreview: v.chapter })}
              onFocus={() => set({ menuPreview: v.chapter })}
            >
              <span className="mono">{v.number}</span>
              <span className="h-chapter">{v.short}</span>
            </TransitionLink>
          </li>
        ))}
      </ul>
      <div className="menu__aside">
        <div className="menu__preview" ref={win} aria-hidden="true">
          <span className="mono">{active ? `${active.number} / ${active.name}` : "Hover a discipline"}</span>
        </div>
        <div className="menu__meta">
          <div>
            <p className="mono">Studio</p>
            <TransitionLink className="u-line" href="/about">
              About
            </TransitionLink>
            <br />
            <TransitionLink className="u-line" href="/contact">
              Request our service
            </TransitionLink>
          </div>
          <div>
            <p className="mono">Write</p>
            <a className="u-line" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
          </div>
          {offices.map((o) => (
            <div key={o.id}>
              <p className="mono">{o.city}</p>
              <a className="u-line" href={telHref(o.phones[0])}>
                {o.phones[0]}
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
