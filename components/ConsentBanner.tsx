"use client";
import { useEffect, useState } from "react";
import TransitionLink from "./TransitionLink";

const KEY = "nobi-consent";

/** Essential-only by default. Analytics load only after an explicit opt-in. */
export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const v = localStorage.getItem(KEY);
    if (!v) {
      const t = setTimeout(() => setShow(true), 2500);
      return () => clearTimeout(t);
    }
    if (v === "analytics") loadAnalytics();
  }, []);

  const choose = (v: "essential" | "analytics") => {
    localStorage.setItem(KEY, v);
    setShow(false);
    if (v === "analytics") loadAnalytics();
  };

  if (!show) return null;
  return (
    <div className="consent" role="region" aria-label="Cookie preferences">
      <p>
        We use only essential storage by default. With your permission we&apos;d also measure visits anonymously.{" "}
        <TransitionLink className="u-line" href="/privacy">
          Privacy
        </TransitionLink>
      </p>
      <div className="consent__actions">
        <button className="btn-line" onClick={() => choose("essential")}>
          Essential only
        </button>
        <button className="btn-line btn-line--ghost" onClick={() => choose("analytics")}>
          Allow analytics
        </button>
      </div>
    </div>
  );
}

function loadAnalytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!domain || document.getElementById("plausible")) return;
  const s = document.createElement("script");
  s.id = "plausible";
  s.defer = true;
  s.dataset.domain = domain;
  s.src = "https://plausible.io/js/script.js";
  document.head.appendChild(s);
}
