"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { verticals, type ChapterKey } from "@/content/services";
import { monogram, monogramPath, monogramViewBox } from "@/content/monogram";
import { copy } from "@/content/copy";
import { useStore } from "@/lib/store";
import { shared } from "@/lib/shared";

type Status = { kind: "idle" | "sending" | "error" | "done"; msg?: string };

export default function ContactForm({ id = "contact-form" }: { id?: string }) {
  const selected = useStore((s) => s.selected);
  const set = useStore((s) => s.set);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const btn = useRef<HTMLButtonElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const done = useRef<SVGSVGElement>(null);

  // Magnetic submit: the button leans toward the pointer and the dot moves inside it.
  useEffect(() => {
    const b = btn.current;
    if (!b || !matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => {
      const r = b.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      gsap.to(b, { x: x * 0.18, y: y * 0.3, duration: 0.5, ease: "expo.out" });
      gsap.to(dot.current, { x: x * 0.35, y: y * 0.5, duration: 0.4, ease: "expo.out" });
    };
    const leave = () => {
      gsap.to([b, dot.current], { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
    };
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerleave", leave);
    return () => {
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerleave", leave);
    };
  }, []);

  // Success: the Line draws a check mark that turns into the N.
  useEffect(() => {
    if (status.kind !== "done" || !done.current) return;
    const check = done.current.querySelector<SVGPathElement>(".check");
    const ns = done.current.querySelectorAll<SVGPathElement>(".n");
    const c = done.current.querySelector("circle");
    const tl = gsap.timeline();
    tl.fromTo(check, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: "power3.inOut" })
      .to(check, { strokeDashoffset: -1, duration: 0.6, ease: "power3.in" }, "+=0.35")
      .fromTo(ns, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "expo.out", stagger: 0.15 }, "-=0.15")
      .fromTo(c, { scale: 0 }, { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.45)", transformOrigin: "center" }, "-=0.3");
    return () => {
      tl.kill();
    };
  }, [status.kind]);

  const toggle = (k: ChapterKey) => {
    const next = selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k];
    set({ selected: next });
    shared.sfx?.("tick");
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries(fd.entries()) as Record<string, string>;
    const services = verticals.filter((v) => selected.includes(v.chapter)).map((v) => v.name);
    if (!data.name?.trim() || !data.email?.trim() || !data.message?.trim()) {
      setStatus({ kind: "error", msg: "Please add your name, email and a short message." });
      return;
    }
    setStatus({ kind: "sending", msg: "Sending…" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, services }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      setStatus({ kind: "done", msg: copy.contact.success });
      set({ formSent: useStore.getState().formSent + 1 });
      shared.sfx?.("like");
    } catch (err) {
      setStatus({
        kind: "error",
        msg: `${(err as Error).message} You can also write to augustine@nobicorporation.com.`,
      });
    }
  };

  return (
    <form id={id} className="form" onSubmit={submit} noValidate data-dot-target>
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input id={`${id}-name`} name="name" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor={`${id}-company`}>Company</label>
        <input id={`${id}-company`} name="company" autoComplete="organization" />
      </div>
      <div className="field">
        <label htmlFor={`${id}-email`}>Email</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor={`${id}-phone`}>Phone (optional)</label>
        <input id={`${id}-phone`} name="phone" type="tel" autoComplete="tel" />
      </div>
      <fieldset className="field full">
        <legend>What do you need?</legend>
        <div className="chips">
          {verticals.map((v) => (
            <label key={v.slug} className="chip">
              <input type="checkbox" checked={selected.includes(v.chapter)} onChange={() => toggle(v.chapter)} />
              <span>{v.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field full">
        <label htmlFor={`${id}-location`}>Location</label>
        <select id={`${id}-location`} name="location" defaultValue="India">
          <option>India</option>
          <option>USA</option>
          <option>Other</option>
        </select>
      </div>
      <div className="field full">
        <label htmlFor={`${id}-message`}>Message</label>
        <textarea id={`${id}-message`} name="message" required rows={3} />
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button ref={btn} className="submit" type="submit" disabled={status.kind === "sending"}>
        <span>Request our service</span>
        <span ref={dot} className="submit__dot" aria-hidden="true" />
      </button>
      <p className={`form__status ${status.kind === "error" ? "is-error" : ""}`} role="status" aria-live="polite">
        {status.kind === "done" ? "" : status.msg}
      </p>

      {status.kind === "done" && (
        <div className="form__done" role="alert">
          <svg ref={done} viewBox={monogramViewBox} aria-hidden="true">
            <path className="check" d="M-0.5 0.05 L-0.12 0.45 L0.55 -0.5" pathLength={1} strokeDasharray="1" strokeWidth={0.1} />
            {monogram.strokes.map((s, i) => (
              <path key={i} className="n" d={monogramPath(s)} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeWidth={0.1} />
            ))}
            <circle cx={monogram.dot.x} cy={-monogram.dot.y} r={monogram.dot.r} fill="#E3262E" style={{ transform: "scale(0)" }} />
          </svg>
          <p className="h-chapter" style={{ fontSize: 26 }}>
            {copy.contact.success}
          </p>
          <button type="button" className="btn-line" onClick={() => setStatus({ kind: "idle" })}>
            Send another
          </button>
        </div>
      )}
    </form>
  );
}
