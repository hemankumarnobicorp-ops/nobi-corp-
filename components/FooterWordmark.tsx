"use client";
import { useEffect, useRef } from "react";

/** Giant NOBI that warps around the cursor (SVG turbulence + displacement, eased toward the pointer). */
export default function FooterWordmark() {
  const svg = useRef<SVGSVGElement>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const lens = useRef<SVGCircleElement>(null);
  const lens2 = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el || document.documentElement.classList.contains("reduce-motion")) return;
    let raf = 0;
    let inside = false;
    let px = 0.5,
      py = 0.5,
      cx = 0.5,
      cy = 0.5,
      amt = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
      inside = px > -0.05 && px < 1.05 && py > -0.3 && py < 1.3;
    };
    const loop = (t: number) => {
      cx += (px - cx) * 0.1;
      cy += (py - cy) * 0.1;
      amt += ((inside ? 1 : 0) - amt) * 0.06;
      disp.current?.setAttribute("scale", String(amt * 38));
      turb.current?.setAttribute("baseFrequency", `${0.012 + Math.sin(t * 0.0006) * 0.003} 0.04`);
      for (const c of [lens.current, lens2.current]) {
        if (!c) continue;
        c.setAttribute("cx", String(cx * 1000));
        c.setAttribute("cy", String(cy * 220));
        c.setAttribute("r", String(1 + amt * 170));
      }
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
    <svg ref={svg} className="footer__giant" viewBox="0 0 1000 220" role="img" aria-label="Nobi">
      <defs>
        <filter id="nobi-warp" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.012 0.04" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <radialGradient id="nobi-lens-g">
          <stop offset="0.35" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <radialGradient id="nobi-lens-inv">
          <stop offset="0.35" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="nobi-lens" maskUnits="userSpaceOnUse" x="0" y="-40" width="1000" height="300">
          <rect x="0" y="-40" width="1000" height="300" fill="#000" />
          <circle ref={lens} cx="500" cy="110" r="60" fill="url(#nobi-lens-g)" />
        </mask>
        <mask id="nobi-clear" maskUnits="userSpaceOnUse" x="0" y="-40" width="1000" height="300">
          <rect x="0" y="-40" width="1000" height="300" fill="#fff" />
          <circle ref={lens2} cx="500" cy="110" r="60" fill="url(#nobi-lens-inv)" />
        </mask>
      </defs>
      <g mask="url(#nobi-clear)">
        <text x="500" y="196" textAnchor="middle" fontSize="262" letterSpacing="-6">
          NOBI
        </text>
      </g>
      <g mask="url(#nobi-lens)">
        <g filter="url(#nobi-warp)">
          <text x="500" y="196" textAnchor="middle" fontSize="262" letterSpacing="-6">
            NOBI
          </text>
        </g>
      </g>
      <circle cx="905" cy="40" r="12" fill="#E3262E" />
    </svg>
  );
}
