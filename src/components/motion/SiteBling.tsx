"use client";

import { useEffect } from "react";
import { burstTiles } from "@/lib/burst";
import { gsap } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

/**
 * Site-wide extras:
 * - Grid spotlight (fine pointers): a hairline grid over the whole page that shows only in a glow round
 *   the pointer (`.grid-spotlight`, CSS mask at `--gx/--gy`).
 * - Click/tap burst: every press throws a few glyph tiles from the press point (not in form fields).
 * - Magnetic buttons (fine pointers): `[data-magnet]` leans toward the pointer and springs back.
 */
export function SiteBling() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const spot = document.querySelector<HTMLElement>(".grid-spotlight");

    const onMove = (e: PointerEvent) => {
      if (!spot || e.pointerType !== "mouse") return;
      spot.style.setProperty("--gx", `${e.clientX}px`);
      spot.style.setProperty("--gy", `${e.clientY}px`);
      spot.style.opacity = "1";
    };
    let last = 0;
    const onDown = (e: PointerEvent) => {
      if (reduce || e.button !== 0) return;
      const t = e.target as Element;
      if (t.closest("input, textarea, select, [contenteditable], [role='application'], [data-no-burst]")) return;
      const now = performance.now();
      if (now - last < 120) return;
      last = now;
      burstTiles(e.clientX, e.clientY, e.pointerType === "mouse" ? 8 : 6, 110);
      sfx.flip(Math.floor(Math.random() * 6));
    };

    // Magnetic buttons
    const magnets: (() => void)[] = [];
    if (fine && !reduce) {
      document.querySelectorAll<HTMLElement>("[data-magnet]").forEach((el) => {
        const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
        const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
        };
        const leave = () => {
          xTo(0);
          yTo(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        magnets.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      });
    }

    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      magnets.forEach((off) => off());
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="grid-spotlight pointer-events-none fixed inset-0 hidden opacity-0 transition-opacity duration-500 [@media(hover:hover)_and_(pointer:fine)]:block"
      style={{ zIndex: 30 }}
    />
  );
}
