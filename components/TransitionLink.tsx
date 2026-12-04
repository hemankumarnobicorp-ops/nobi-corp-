"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import type { ComponentProps } from "react";
import { shared } from "@/lib/shared";
import { useStore } from "@/lib/store";

type Props = ComponentProps<typeof Link> & { href: string };

/** Internal link that plays the Line wipe before navigating. Same-page hashes just scroll. */
export default function TransitionLink({ href, onClick, ...rest }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        e.preventDefault();
        useStore.getState().set({ menuOpen: false, menuPreview: null });

        if (url.pathname === pathname) {
          if (url.hash) {
            const el = document.getElementById(url.hash.slice(1));
            if (el) shared.scrollTo?.(el, { duration: 2.2 });
          } else shared.scrollTo?.(0, { duration: 2.2 });
          return;
        }

        const wipe = document.querySelector<HTMLElement>(".page-wipe");
        const reduce = document.documentElement.classList.contains("reduce-motion");
        if (!wipe || reduce) {
          router.push(href);
          return;
        }
        gsap.killTweensOf(wipe);
        gsap.fromTo(
          wipe,
          { clipPath: "inset(0 100% 0 0)" },
          {
            clipPath: "inset(0 0% 0 0)",
            duration: 0.55,
            ease: "power3.inOut",
            onComplete: () => router.push(href),
          }
        );
      }}
    />
  );
}
