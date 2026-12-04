"use client";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

export default function FooterActions() {
  const lite = useStore((s) => s.lite);
  const backend = useStore((s) => s.backend);
  const set = useStore((s) => s.set);
  return (
    <div className="footer__toggles">
      <button
        className="btn-line"
        aria-pressed={lite}
        disabled={backend === "none"}
        onClick={() => {
          const next = !lite;
          localStorage.setItem("nobi-lite", next ? "1" : "0");
          if (!next) {
            // Leaving Lite mode needs the engine, which is created on load.
            window.location.reload();
            return;
          }
          set({ lite: next });
        }}
      >
        {lite ? "Full experience" : "Lite mode"}
      </button>
      <button className="btn-line" onClick={() => shared.scrollTo?.(0, { duration: 3 })}>
        Back to the top ↑
      </button>
    </div>
  );
}
