"use client";

import { useRef, type ReactNode } from "react";
import { BRIGHT_HEX, GlyphTile, type Bright, type GlyphId } from "@/components/builder/Glyph";
import { gsap, SCRAMBLE_CHARS, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { otherBright, otherGlyph } from "@/lib/glyph-pattern";
import { sfx } from "@/lib/sound";

/**
 * The deck-slide frame every home section uses (from the Builder Talk deck templates): a hairline
 * header band with a glyph tile in the gutter cell and the section topic in mono, then the content
 * to the right of a gutter column ruled by a vertical hairline. Phones drop the gutter column.
 *
 * Motion: as the band enters, its rule draws across in steps, the tile spins in and the topic decodes;
 * while the band is on screen the tile keeps turning to new glyphs and colours.
 */
export function SectionFrame({
  id,
  topic,
  glyph,
  color,
  labelledBy,
  aside,
  children,
  className = "",
  bodyClassName = "",
}: {
  id: string;
  topic: string;
  glyph: GlyphId;
  color: Bright;
  labelledBy?: string;
  /** Right side of the header band (a label chip, a counter) */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const band = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = band.current!;
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tile = q("[data-sf-tile]")[0] as HTMLElement;
        const face = tile.firstElementChild as HTMLElement;
        const glyphEl = face.firstElementChild as HTMLElement;
        const topicEl = q("[data-sf-topic]")[0] as HTMLElement;
        const state = { glyph, color };

        gsap
          .timeline({ scrollTrigger: { trigger: el, start: "top 88%", once: true } })
          .fromTo(q("[data-sf-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "steps(14)" })
          .fromTo(tile, { scale: 0, rotate: -180 }, { scale: 1, rotate: 0, duration: 0.5, ease: "steps(5)" }, 0)
          .to(topicEl, { duration: 0.8, scrambleText: { text: topic, chars: SCRAMBLE_CHARS, speed: 0.7 } }, 0.1);

        // While on screen the tile keeps turning to a new glyph and colour
        let loop: gsap.core.Tween | null = null;
        const turn = () => {
          gsap
            .timeline()
            .to(face, { scaleX: 0, duration: 0.1, ease: "steps(2)" })
            .add(() => {
              state.glyph = otherGlyph(state.glyph);
              state.color = otherBright(state.color);
              face.style.backgroundColor = BRIGHT_HEX[state.color];
              glyphEl.style.setProperty("--glyph", `url("/brand/builder/glyphs/${state.glyph}.svg")`);
            })
            .to(face, { scaleX: 1, duration: 0.14, ease: "steps(3)" });
          loop = gsap.delayedCall(gsap.utils.random(2.4, 4.2), turn);
        };
        const st = ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            loop?.kill();
            if (self.isActive) loop = gsap.delayedCall(gsap.utils.random(1.2, 2.4), turn);
          },
        });

        // Hovering the tile turns it at once
        const onEnter = () => {
          loop?.kill();
          sfx.flip(Math.floor(Math.random() * 6));
          turn();
        };
        tile.addEventListener("pointerenter", onEnter);
        return () => {
          loop?.kill();
          st.kill();
          tile.removeEventListener("pointerenter", onEnter);
        };
      });
      return () => mm.revert();
    },
    { scope: band },
  );

  return (
    <section id={id} aria-labelledby={labelledBy} className={`relative border-t border-grey-700 ${className}`}>
      <div ref={band} className="relative flex h-14 items-stretch lg:h-16">
        <span data-sf-rule aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left bg-grey-700" />
        <span data-sf-tile data-cursor="Flip" className="block aspect-square h-full shrink-0">
          <GlyphTile id={glyph} color={color} className="h-full w-full" />
        </span>
        <p className="flex flex-1 items-center border-l border-grey-700 px-4 font-mono text-sm text-paper sm:px-6 lg:px-8">
          <span data-sf-topic>{topic}</span>
        </p>
        {aside && <div className="flex items-center border-l border-grey-700 px-4 sm:px-6">{aside}</div>}
      </div>
      <div className={`relative lg:ml-16 lg:border-l lg:border-grey-700 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
