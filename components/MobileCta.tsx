"use client";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { chapterIndex } from "@/lib/chapters";
import TransitionLink from "./TransitionLink";

export default function MobileCta() {
  const entered = useStore((s) => s.entered);
  const chapter = useStore((s) => s.chapter);
  const pathname = usePathname();
  const hide = pathname === "/contact" || (pathname === "/" && chapter >= chapterIndex("contact"));
  return (
    <TransitionLink href="/#contact" className={`mobile-cta ${entered && !hide ? "is-on" : ""}`}>
      Request our service
    </TransitionLink>
  );
}
