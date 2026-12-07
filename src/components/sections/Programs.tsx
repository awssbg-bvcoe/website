"use client";

import { Fragment, useRef } from "react";
import { BRIGHT_HEX, GlyphTile } from "@/components/builder/Glyph";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { ProgramVisual } from "@/components/programs/ProgramVisual";
import { programs, type Program } from "@/content/site";
import { gsap, SCRAMBLE_CHARS, useGSAP } from "@/lib/gsap";

/** A program as a Builder deck slide: header band with its glyph tile, title, chips, body and the visual. */
function ProgramCard({ program, index }: { program: Program; index: number }) {
  const hex = BRIGHT_HEX[program.color];
  return (
    <article
      aria-labelledby={`program-${program.id}`}
      className="relative isolate flex min-h-[min(34rem,76dvh)] w-full flex-col overflow-hidden bg-black outline outline-1 outline-grey-700 sm:min-h-[min(40rem,80dvh)]"
    >
      <header className="flex h-14 items-stretch border-b border-grey-700 sm:h-16">
        <GlyphTile id={program.glyph} color={program.color} className="aspect-square h-full shrink-0" />
        <p className="flex flex-1 items-center border-l border-grey-700 px-4 font-mono text-sm text-paper sm:px-6">{program.label}</p>
        {/* Three live tiles: pop in, turn on their own, flip on hover, shuffle on click */}
        <GlyphMosaic map={["ttt"]} seed={13 + index * 7} className="hidden border-l border-grey-700 [--cell:3.5rem] sm:block sm:[--cell:4rem]" />
        <p className="flex items-center border-l border-grey-700 px-4 font-mono text-sm text-grey-300 tabular-nums sm:px-6">
          {String(index + 1).padStart(2, "0")} / {String(programs.length).padStart(2, "0")}
        </p>
      </header>
      <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
        {/* Container query: the title scales with its own column, so the longest word ("Certification") always fits */}
        <div className="@container relative isolate flex min-w-0 flex-col justify-end overflow-hidden p-6 sm:p-10 lg:p-12">
          {/* Faint dot matrix and a giant ghost of the card's glyph, turning as the stack scrolls */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(circle,rgb(255_255_255/0.16)_1px,transparent_1.5px)] [background-size:14px_14px]" />
          <span aria-hidden="true" data-ghost-glyph className="glyph pointer-events-none absolute -top-[14%] -right-[18%] -z-10 aspect-square w-[min(30rem,80%)] opacity-[0.18]" style={{ color: hex, ["--glyph" as string]: `url("/brand/builder/glyphs/${program.glyph}.svg")` }} />
          <h3 id={`program-${program.id}`} data-program-title data-text={program.title} className="font-mono text-[clamp(2rem,10cqi,4.75rem)] leading-[1.05] text-paper">
            {program.title}
          </h3>
          <ul className="mt-7 flex flex-wrap gap-2 font-mono text-xs sm:text-sm" aria-label={`${program.title} topics`}>
            {program.tags.map((tag, i) => (
              <li key={tag} data-program-tag className={i === 0 ? "px-3 py-2 text-black" : "border border-grey-500 bg-black px-3 py-2 text-paper"} style={i === 0 ? { backgroundColor: hex } : undefined}>
                {tag}
              </li>
            ))}
          </ul>
          <p className="mt-7 max-w-[46ch] text-lg leading-snug text-grey-300 sm:text-xl">{program.body}</p>
        </div>
        {/* Colour panel: the card's bright with a dot-matrix texture, the visual in a black window on top */}
        <div aria-hidden="true" className="relative isolate flex min-w-0 items-center justify-center overflow-hidden border-t border-grey-700 p-6 sm:p-10 lg:border-t-0 lg:border-l lg:p-12" style={{ backgroundColor: hex }}>
          <span className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(circle,rgb(0_0_0/0.35)_1.2px,transparent_1.7px)] [background-size:12px_12px]" />
          <div data-program-window className="w-full max-w-md shadow-[0_0_0_1px_rgb(0_0_0)]">
            <ProgramVisual id={program.id} />
          </div>
        </div>
      </div>
    </article>
  );
}

export function Programs() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-stack-card]");
        // Cards hold with CSS sticky (motion-safe:sticky), not a ScrollTrigger pin: phones run momentum
        // scrolling on the compositor, and a JS pin applied a frame late, so cards jumped (G21).
        // A stuck element moves, so it cannot be a trigger; each card has a zero-height marker in flow instead.
        const marks = gsap.utils.toArray<HTMLElement>("[data-stack-mark]");

        cards.forEach((card, i) => {
          const inner = card.querySelector<HTMLElement>("[data-stack-inner]")!;

          // Each card rises into place as it arrives (flat, like a slide)
          gsap.fromTo(
            inner,
            { yPercent: 10 },
            {
              yPercent: 0,
              ease: "none",
              scrollTrigger: { trigger: marks[i], start: "top bottom", end: "top top", scrub: true },
            },
          );

          // As each card arrives: the title decodes, tags pop in, the visual window drops into its panel
          gsap
            .timeline({ scrollTrigger: { trigger: marks[i], start: "top 70%", once: true } })
            .to(card.querySelector("[data-program-title]"), { duration: 0.9, scrambleText: { text: programs[i].title, chars: SCRAMBLE_CHARS, speed: 0.6, revealDelay: 0.2 } })
            .from(card.querySelectorAll("[data-program-tag]"), { scale: 0, duration: 0.3, stagger: 0.07, ease: "back.out(2.4)" }, 0.2)
            .from(card.querySelector("[data-program-window]"), { yPercent: -18, opacity: 0, duration: 0.5, ease: "steps(6)" }, 0.1);

          // The ghost glyph turns a quarter in hard steps as the card travels
          const ghost = card.querySelector<HTMLElement>("[data-ghost-glyph]");
          if (ghost) gsap.fromTo(ghost, { rotate: -45 }, { rotate: 135, ease: "steps(8)", scrollTrigger: { trigger: marks[i], start: "top bottom", end: () => `+=${window.innerHeight * 2}`, scrub: true } });

          if (i === cards.length - 1) return;
          // Card stays opaque; a shade layer darkens it as the next one covers it
          const shade = card.querySelector<HTMLElement>("[data-stack-shade]")!;
          gsap
            .timeline({ scrollTrigger: { trigger: marks[i + 1], start: "top 60%", end: "top top", scrub: true } })
            .to(inner, { scale: 0.92, ease: "none" }, 0)
            .to(shade, { opacity: 0.65, ease: "none" }, 0);
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <SectionFrame id="programs" topic="Programs" glyph="D1" color="blue" labelledBy="programs-title">
      <div ref={root}>
      <div className="px-4 pt-14 pb-6 sm:px-8 lg:px-12 lg:pt-20">
        <h2 id="programs-title" className="max-w-5xl font-mono text-[clamp(2.25rem,6vw,6rem)] leading-[1.08] text-paper">
          Four ways to <span className="bg-accent px-[0.15em] text-accent-ink">build</span> with us
        </h2>
      </div>
      <div>
        {programs.map((program, i) => (
          <Fragment key={program.id}>
          <div data-stack-mark aria-hidden="true" />
          <div
            data-stack-card
            className="relative flex min-h-[100dvh] items-center justify-center px-4 py-10 sm:px-8 lg:px-12 motion-safe:sticky motion-safe:top-0"
            style={{ zIndex: i + 1 }}
          >
            <div data-stack-inner className="relative w-full max-w-6xl will-change-transform">
              <ProgramCard program={program} index={i} />
              <div data-stack-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black opacity-0" />
            </div>
          </div>
          </Fragment>
        ))}
      </div>
      </div>
    </SectionFrame>
  );
}
