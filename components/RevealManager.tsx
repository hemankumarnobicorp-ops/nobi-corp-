"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

/**
 * Masked line reveals for [data-split] headings and paired motion for [data-reveal] blocks.
 * Nothing just fades: every reveal moves through a mask or along y.
 */
export default function RevealManager() {
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const splitEls = Array.from(document.querySelectorAll<HTMLElement>("[data-split]"));
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (html.classList.contains("reduce-motion") || html.classList.contains("lite")) {
      splitEls.forEach((el) => (el.style.visibility = "visible"));
      revealEls.forEach((el) => (el.style.opacity = "1"));
      return;
    }
    let io: IntersectionObserver | null = null;
    const splits: SplitText[] = [];
    let cancelled = false;

    document.fonts.ready.then(() => {
      if (cancelled) return;
      const lineMap = new Map<Element, Element[]>();
      splitEls.forEach((el) => {
        const s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line-inner" });
        splits.push(s);
        s.masks.forEach((m) => (m as HTMLElement).classList.add("split-line"));
        gsap.set(s.lines, { yPercent: 115 });
        el.style.visibility = "visible";
        lineMap.set(el, s.lines);
      });
      gsap.set(revealEls, { opacity: 0, y: 28 });

      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target as HTMLElement;
            io?.unobserve(el);
            const lines = lineMap.get(el);
            if (lines) {
              gsap.to(lines, {
                yPercent: 0,
                duration: 1.25,
                ease: "expo.out",
                stagger: 0.075,
                delay: Number(el.dataset.delay || 0),
              });
            } else {
              gsap.to(el, {
                opacity: 1,
                y: 0,
                duration: 1.1,
                ease: "expo.out",
                delay: Number(el.dataset.delay || 0),
              });
            }
          });
        },
        { threshold: 0.01, rootMargin: "0px 0px -8% 0px" }
      );
      [...splitEls, ...revealEls].forEach((el) => io!.observe(el));
    });

    return () => {
      cancelled = true;
      io?.disconnect();
      splits.forEach((s) => s.revert());
    };
  }, [pathname]);

  return null;
}
