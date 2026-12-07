"use client";

import { useEffect, useRef } from "react";
import { GLYPHS } from "@/components/builder/Glyph";
import { getAccent } from "@/lib/accent";

const RAMP = " .:-=+*#%@";

/**
 * The Builder "ASCII subject" as a live background: a field of mono characters whose density comes from
 * slow drifting waves, a big Builder glyph drawn in characters (it morphs to the next glyph every few
 * seconds) and ripples from the pointer. Characters near the pointer take the accent. `energy` (0..1,
 * a ref the hero's scroll timeline writes) brightens and speeds the whole field up.
 */
export function AsciiField({ className = "", energy }: { className?: string; energy?: { current: number } }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const CELL = small ? 13 : 15;

    let w = 0, h = 0, cols = 0, rows = 0, dpr = 1;
    let mask = new Float32Array(0);
    let nextMask = new Float32Array(0);
    let morph = 1;
    let glyphIndex = Math.floor(Math.random() * GLYPHS.length);
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d", { willReadFrequently: true })!;

    // Rasterise a glyph into the character grid: 1 inside the shape, soft at the edges
    const sample = (id: string, into: Float32Array) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          off.width = cols;
          off.height = rows;
          offCtx.clearRect(0, 0, cols, rows);
          // Glyph sits on the right two thirds on wide screens (behind the mosaic), centred on phones
          const size = Math.min(rows * 1.25, cols * (small ? 1 : 0.62));
          const cx = small ? cols / 2 : cols * 0.7;
          offCtx.drawImage(img, cx - size / 2, rows / 2 - size / 2, size, size);
          const data = offCtx.getImageData(0, 0, cols, rows).data;
          for (let i = 0; i < cols * rows; i++) into[i] = data[i * 4 + 3] / 255;
          resolve();
        };
        img.src = `/brand/builder/glyphs/${id}.svg`;
      });

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      mask = new Float32Array(cols * rows);
      nextMask = new Float32Array(cols * rows);
      void sample(GLYPHS[glyphIndex], mask);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const pointer = { x: -9999, y: -9999, t: 0 };
    const ripples: { x: number; y: number; t: number }[] = [];
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      const now = performance.now();
      if (now - pointer.t > 140) {
        ripples.push({ x: pointer.x, y: pointer.y, t: now });
        if (ripples.length > 6) ripples.shift();
        pointer.t = now;
      }
    };
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() - 0.001 });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    // Morph to the next glyph every few seconds
    const cycle = window.setInterval(async () => {
      if (reduce || document.hidden) return;
      glyphIndex = (glyphIndex + 1 + Math.floor(Math.random() * 3)) % GLYPHS.length;
      await sample(GLYPHS[glyphIndex], nextMask);
      morph = 0;
    }, 5200);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      if (!reduce) raf = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      // ~30fps is plenty for a character field
      if (now - last < 33) return;
      last = now;
      const t = now / 1000;
      const e = energy?.current ?? 0;
      if (morph < 1) {
        morph = Math.min(1, morph + 0.06);
        for (let i = 0; i < mask.length; i++) mask[i] += (nextMask[i] - mask[i]) * 0.18;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${CELL - 2}px ui-monospace, Menlo, monospace`;
      ctx.textBaseline = "top";
      const accent = getAccent();
      const speed = 0.35 + e * 2;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = x * CELL, py = y * CELL;
          // Drifting waves
          let v = 0.16 + 0.12 * Math.sin(x * 0.13 + t * speed) * Math.cos(y * 0.17 - t * speed * 0.8);
          // The glyph subject
          v += mask[y * cols + x] * 0.62;
          // Pointer ripples: expanding rings
          let near = 0;
          for (const r of ripples) {
            const age = (now - r.t) / 1000;
            if (age > 1.6) continue;
            const d = Math.hypot(px - r.x, py - r.y);
            const ring = Math.abs(d - age * 520);
            if (ring < 26) v += (1 - ring / 26) * (1 - age / 1.6) * 0.75;
          }
          const dp = Math.hypot(px - pointer.x, py - pointer.y);
          if (dp < 140) {
            near = 1 - dp / 140;
            v += near * 0.5;
          }
          v = Math.min(1, v * (0.75 + e * 0.9));
          const ci = Math.floor(v * (RAMP.length - 1));
          if (ci <= 0) continue;
          ctx.globalAlpha = Math.min(1, 0.1 + v * 0.75 + e * 0.2);
          ctx.fillStyle = near > 0.35 || (e > 0.5 && (x * 7 + y * 3) % 11 === 0) ? accent : "#ffffff";
          ctx.fillText(RAMP[ci], px, py);
        }
      }
      ctx.globalAlpha = 1;
    };
    if (reduce) {
      // One still frame
      setTimeout(() => draw(1000), 300);
    } else raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(cycle);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [energy]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none block h-full w-full ${className}`} />;
}
