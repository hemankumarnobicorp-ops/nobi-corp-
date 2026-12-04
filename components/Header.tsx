"use client";
import { useState } from "react";
import { verticals } from "@/content/services";
import { useStore } from "@/lib/store";
import TransitionLink from "./TransitionLink";
import Monogram from "./Monogram";
import SoundToggle from "./SoundToggle";

export default function Header() {
  const menuOpen = useStore((s) => s.menuOpen);
  const set = useStore((s) => s.set);
  const [mega, setMega] = useState(false);

  return (
    <header className="site-header">
      <TransitionLink href="/" className="wordmark" aria-label="Nobi Corporation, home">
        <Monogram />
        <span className="wordmark__text">
          <b>Nobi</b> Corporation
        </span>
      </TransitionLink>

      <nav className="nav" aria-label="Primary">
        <div className="nav__desktop nav" onMouseLeave={() => setMega(false)}>
          <div className="nav__mega">
            <button
              className="nav__link"
              aria-expanded={mega}
              aria-controls="mega-menu"
              onClick={() => setMega((m) => !m)}
              onKeyDown={(e) => e.key === "Escape" && setMega(false)}
            >
              Business ▾
            </button>
            <div id="mega-menu" className={`mega ${mega ? "is-open" : ""}`}>
              {verticals.map((v) => (
                <TransitionLink key={v.slug} href={`/services/${v.slug}`} onClick={() => setMega(false)}>
                  <span className="mono">{v.number}</span>
                  <span>{v.name}</span>
                </TransitionLink>
              ))}
            </div>
          </div>
          <TransitionLink className="nav__link" href="/about">
            About
          </TransitionLink>
          <TransitionLink className="nav__link" href="/contact">
            Contact
          </TransitionLink>
        </div>
        <SoundToggle />
        <button
          className="menu-btn nav__link"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => set({ menuOpen: !menuOpen, menuPreview: null })}
          style={{ display: "inline-flex" }}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </nav>
    </header>
  );
}
