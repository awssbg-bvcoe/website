"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

const TARGET = 'a[href], button, [role="tab"], summary';

/**
 * Page-wide interface sounds by event delegation: a tick when a fine pointer enters a link or button,
 * a blip on press, a whoosh on fast scrolling (up or down). Elements with `data-sfx="none"` (or inside one) play their own sound instead.
 */
export function SoundFx() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let hovered: Element | null = null;

    const target = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.(TARGET);
      if (!el || el.closest('[data-sfx="none"]') || el.closest("[inert]")) return null;
      return el;
    };
    const onOver = (e: PointerEvent) => {
      if (!fine.matches || e.pointerType !== "mouse") return;
      const el = target(e);
      if (el && el !== hovered) sfx.hover();
      hovered = el;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button === 0 && target(e)) sfx.click();
    };
    // Keyboard activation (Enter/Space) fires click with detail 0
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0 && target(e)) sfx.click();
    };

    // Scrolling: one whoosh per fast swipe or wheel flick, in the direction of travel. Re-arms once the
    // scroll slows down, with a short cooldown so a long fling does not repeat.
    let armed = true;
    let last = 0;
    const scroll = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const v = self.getVelocity();
        const speed = Math.abs(v);
        if (speed < 450) armed = true;
        const now = performance.now();
        if (armed && speed > 1300 && now - last > 400) {
          armed = false;
          last = now;
          sfx.swoosh(v > 0 ? 1 : -1, (speed - 1300) / 4000);
        }
      },
    });

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick);
    return () => {
      scroll.kill();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
