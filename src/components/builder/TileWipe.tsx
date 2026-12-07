"use client";

import { useRef, type CSSProperties } from "react";
import { BRIGHT_HEX } from "@/components/builder/Glyph";
import { makeTiles } from "@/lib/glyph-pattern";
import { gsap, useGSAP } from "@/lib/gsap";

const COLS = 16;

/**
 * A full-width band of glyph tiles between sections. Scrubbed by scroll: a wave pops the tiles up from
 * one side as the band enters, and they flip away towards the other side as it leaves.
 * `from` picks the side the wave starts on. Decorative; static and visible under reduced motion.
 */
export function TileWipe({ seed = 3, from = "start" }: { seed?: number; from?: "start" | "end" }) {
  const root = useRef<HTMLDivElement>(null);
  const tiles = makeTiles(COLS, seed, COLS);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const faces = gsap.utils.toArray<HTMLElement>("[data-wipe]", root.current);
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.5 } })
          .fromTo(faces, { scaleY: 0, yPercent: 40 }, { scaleY: 1, yPercent: 0, ease: "steps(4)", duration: 0.12, stagger: { each: 0.02, from } }, 0)
          .to(faces, { rotate: 90, ease: "steps(3)", duration: 0.1, stagger: { each: 0.015, from } }, 0.42)
          .to(faces, { scaleX: 0, ease: "steps(3)", duration: 0.1, stagger: { each: 0.02, from } }, 0.62);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} aria-hidden="true" className="grid overflow-hidden border-t border-grey-700" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
      {tiles.map((t, i) => (
        <span key={i} className={`relative block aspect-square ${i >= COLS / 2 ? "max-sm:hidden" : ""}`} data-glyph-cursor data-cursor="Flip">
          <span data-wipe className="absolute inset-0 block" style={{ backgroundColor: BRIGHT_HEX[t.color] }}>
            <span className="glyph absolute inset-0 text-black" style={{ "--glyph": `url("/brand/builder/glyphs/${t.glyph}.svg")` } as CSSProperties} />
          </span>
        </span>
      ))}
    </div>
  );
}
