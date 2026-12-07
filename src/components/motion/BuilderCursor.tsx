"use client";

import { useEffect, useRef } from "react";
import { GLYPHS } from "@/components/builder/Glyph";
import { gsap } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

type Mode = "default" | "lock" | "drag" | "glyph" | "view" | "text" | "hide";

/**
 * Desktop cursor in the Builder language. It reads what is under the pointer and changes form:
 *   default  accent dot + a trailing reticle (four corner brackets)
 *   lock     links and buttons: the reticle snaps round the element; `data-cursor` adds a label tag
 *   drag     `[data-cursor-drag]`: a filled accent square, "Drag" (and "Drop" while pressed)
 *   glyph    glyph tiles (`[data-face]`, `[data-sf-tile]`, `[data-glyph-cursor]`): the cursor becomes a
 *            white glyph that turns as it moves; label "Flip" (or the element's `data-cursor`)
 *   view     photos (`img`, `[data-cursor-view]`): a big frame, "View"
 *   text     headings: a tall I-beam bar sized to the font
 *   hide     `[role="application"]`, `[data-cursor-hide]`: out of the way (the game)
 * Fine pointers only (CSS class on <html> hides the system cursor except in form fields).
 */
export function BuilderCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const glyph = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    html.classList.add("has-builder-cursor");

    const d = dot.current!, r = ring.current!, t = tag.current!, g = glyph.current!;
    const lag = reduce ? 0.01 : 0.22;
    const dx = gsap.quickTo(d, "x", { duration: 0.06, ease: "power3" });
    const dy = gsap.quickTo(d, "y", { duration: 0.06, ease: "power3" });
    const rx = gsap.quickTo(r, "x", { duration: lag, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: lag, ease: "power3" });
    const rw = gsap.quickTo(r, "width", { duration: lag, ease: "power3" });
    const rh = gsap.quickTo(r, "height", { duration: lag, ease: "power3" });
    const gx = gsap.quickTo(g, "x", { duration: 0.12, ease: "power3" });
    const gy = gsap.quickTo(g, "y", { duration: 0.12, ease: "power3" });
    gsap.set([d, r, g, t], { xPercent: 0, yPercent: 0 });

    let mode: Mode = "default";
    let label = "";
    let pressed = false;
    let lastX = 0, lastY = 0, spin = 0, glyphIdx = 0;
    let target: Element | null = null;

    const setMode = (m: Mode, l = "") => {
      if (m === mode && l === label) return;
      if (m !== mode && m !== "default" && m !== "hide") sfx.tick();
      mode = m;
      label = l;
      html.dataset.cursorMode = m;
      t.textContent = l;
      gsap.to(t, { autoAlpha: l ? 1 : 0, duration: 0.15 });
      gsap.to(d, { autoAlpha: m === "hide" || m === "glyph" || m === "drag" ? 0 : 1, duration: 0.12 });
      gsap.to(r, { autoAlpha: m === "hide" ? 0 : 1, duration: 0.12 });
      gsap.to(g, { autoAlpha: m === "glyph" ? 1 : 0, scale: m === "glyph" ? 1 : 0.4, duration: 0.18, ease: "steps(3)" });
      if (m === "glyph") {
        glyphIdx = (glyphIdx + 1 + Math.floor(Math.random() * 4)) % GLYPHS.length;
        g.style.setProperty("--glyph", `url("/brand/builder/glyphs/${GLYPHS[glyphIdx]}.svg")`);
      }
    };

    const classify = (el: Element | null) => {
      if (!el) return setMode("default");
      if (el.closest('[role="application"], [data-cursor-hide]')) return setMode("hide");
      const drag = el.closest("[data-cursor-drag]");
      if (drag) return setMode("drag", pressed ? "Drop" : "Drag");
      const gl = el.closest("[data-face], [data-sf-tile], [data-glyph-cursor], [data-wall-tile]");
      if (gl) return setMode("glyph", gl.getAttribute("data-cursor") ?? "Flip");
      const hit = el.closest('a[href], button, [role="tab"], summary, label, [data-cursor]');
      if (hit) {
        target = hit;
        return setMode("lock", hit.getAttribute("data-cursor") ?? "");
      }
      if (el.closest("img, [data-cursor-view]")) return setMode("view", "View");
      const heading = el.closest("h1, h2, h3, [data-cursor-text]");
      if (heading) {
        target = heading;
        return setMode("text");
      }
      target = null;
      setMode("default");
    };

    const place = (x: number, y: number) => {
      dx(x - 4);
      dy(y - 4);
      gx(x - 18);
      gy(y - 18);
      if (mode === "lock" && target) {
        const b = target.getBoundingClientRect();
        rx(b.left - 6);
        ry(b.top - 6);
        rw(b.width + 12);
        rh(b.height + 12);
      } else if (mode === "view") {
        rx(x - 44);
        ry(y - 44);
        rw(88);
        rh(88);
      } else if (mode === "drag") {
        const s = pressed ? 30 : 44;
        rx(x - s / 2);
        ry(y - s / 2);
        rw(s);
        rh(s);
      } else if (mode === "text" && target) {
        const fs = parseFloat(getComputedStyle(target).fontSize) || 32;
        const hgt = Math.min(140, fs * 1.1);
        rx(x - 1);
        ry(y - hgt / 2);
        rw(3);
        rh(hgt);
      } else {
        const s = pressed ? 18 : 30;
        rx(x - s / 2);
        ry(y - s / 2);
        rw(s);
        rh(s);
      }
      gsap.set(t, { x: x + 18, y: y + 18 });
      // The glyph cursor turns with movement
      if (mode === "glyph" && !reduce) {
        spin += (x - lastX) * 0.9;
        gsap.set(g, { rotate: Math.round(spin / 15) * 15 });
      }
      lastX = x;
      lastY = y;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      classify(e.target as Element);
      place(e.clientX, e.clientY);
    };
    const onDown = () => {
      pressed = true;
      if (mode === "drag") setMode("drag", "Drop");
      gsap.fromTo(r, { scale: 0.85 }, { scale: 1, duration: 0.25, ease: "steps(3)" });
      place(lastX, lastY);
    };
    const onUp = () => {
      pressed = false;
      if (mode === "drag") setMode("drag", "Drag");
      place(lastX, lastY);
    };
    const onLeave = () => gsap.to([d, r, g, t], { autoAlpha: 0, duration: 0.15 });
    const onEnter = () => {
      if (mode !== "hide") gsap.to([d, r], { autoAlpha: 1, duration: 0.15 });
    };
    // Scrolling moves things under a still pointer: re-read the target
    const onScroll = () => {
      const el = document.elementFromPoint(lastX, lastY);
      classify(el);
      place(lastX, lastY);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      html.classList.remove("has-builder-cursor");
      delete html.dataset.cursorMode;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="builder-cursor pointer-events-none fixed inset-0 hidden [@media(hover:hover)_and_(pointer:fine)]:block" style={{ zIndex: "calc(var(--z-preloader) + 10)" }}>
      <div ref={ring} className="cursor-ring absolute top-0 left-0 opacity-0">
        <span className="absolute top-0 left-0 h-2 w-2 border-t-2 border-l-2 border-current" />
        <span className="absolute top-0 right-0 h-2 w-2 border-t-2 border-r-2 border-current" />
        <span className="absolute bottom-0 left-0 h-2 w-2 border-b-2 border-l-2 border-current" />
        <span className="absolute right-0 bottom-0 h-2 w-2 border-r-2 border-b-2 border-current" />
        <span className="cursor-fill absolute inset-0" />
      </div>
      <div ref={dot} className="absolute top-0 left-0 h-2 w-2 bg-accent opacity-0" />
      <div ref={glyph} className="glyph absolute top-0 left-0 h-9 w-9 text-paper opacity-0" />
      <div ref={tag} className="absolute top-0 left-0 bg-paper px-2 py-1 font-mono text-[11px] whitespace-nowrap text-black opacity-0" />
    </div>
  );
}
