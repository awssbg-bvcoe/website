"use client";

import { useRef } from "react";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { site } from "@/content/site";
import { gsap, SCRAMBLE_CHARS, useGSAP, whenIntroDone } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

// Desktop: a stepped cluster on the right, AWS logo and weave in the top row (as on the Builder tool's home)
const DESKTOP_MAP = [
  ".tttttaw",
  ".ttttttt",
  "tttt.ttt",
  ".ttt.ttt",
  "...ttttt",
  "...ttttt",
  ".......t",
  ".......t",
];
// Phones: a full-width band under the copy
const MOBILE_MAP = ["aw.tttt", "tttt.tt", "..ttttt"];

/**
 * Hero in the AWS Builder system: a mono kicker, the brand line as a big Ember Modern Mono headline,
 * body copy and tool-style buttons on the left; a live glyph mosaic on the grid on the right.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const lines = q("[data-hero-line]") as HTMLElement[];
        const kicker = q("[data-hero-kicker]");
        const fades = q("[data-hero-fade]");
        gsap.set([...kicker, ...fades], { opacity: 0, y: 14 });
        gsap.set(lines, { opacity: 0 });
        return whenIntroDone(() => {
          // The loading screen played its sound on a first visit in this session
          if (document.documentElement.dataset.seen === "1") sfx.heroIn();
          const tl = gsap.timeline();
          tl.to(kicker, { opacity: 1, y: 0, duration: 0.4, ease: "snap" });
          lines.forEach((l, i) => {
            tl.set(l, { opacity: 1 }, 0.1 + i * 0.14).to(
              l,
              { duration: 0.9, scrambleText: { text: l.dataset.text ?? "", chars: SCRAMBLE_CHARS, speed: 0.55, revealDelay: 0.15 } },
              0.1 + i * 0.14,
            );
          });
          tl.to(fades, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "snap" }, 0.55);
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      aria-labelledby="hero-title"
      className="relative overflow-hidden pt-28 pb-14 [--cell:calc((100vw-2rem)/7)] sm:[--cell:calc((100vw-4rem)/7)] lg:min-h-[100svh] lg:pt-0 lg:pb-0 lg:[--cell:min(5.6vw,calc((100svh-9rem)/8.6))]"
    >
      <div className="relative z-[2] px-4 sm:px-8 lg:flex lg:min-h-[100svh] lg:max-w-[52vw] lg:flex-col lg:justify-center lg:pr-0 lg:pl-16">
        <p data-hero-kicker className="font-mono text-xs tracking-[0.12em] text-paper uppercase sm:text-sm">
          AWS Student Builder Group · BVCOE
        </p>
        <h1 id="hero-title" className="mt-6 font-mono text-[clamp(2.6rem,10.4vw,4.5rem)] leading-[1.08] tracking-[-0.01em] text-paper lg:text-[clamp(3rem,5.3vw,7rem)]">
          <span className="sr-only">Learn. Build. Deploy. Scale.</span>
          <span aria-hidden="true">
            <span data-hero-line data-text="Learn. Build." className="block whitespace-nowrap">
              Learn. Build.
            </span>
            <span data-hero-line data-text="Deploy. Scale." className="block whitespace-nowrap">
              Deploy. Scale.
            </span>
          </span>
        </h1>
        <p data-hero-fade className="mt-7 max-w-[34rem] text-lg leading-snug text-grey-300 sm:text-xl">
          A student-led AWS community at BVCOE, New Delhi. Hands-on cloud and AI, open to every branch and year.
        </p>
        <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={site.joinUrl}
            target="_blank"
            rel="noreferrer"
            className="pressable group inline-flex h-12 items-center gap-3 bg-paper px-5 font-mono text-sm text-black hover:bg-accent"
          >
            Join the group
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </a>
          <a href="#programs" className="pressable inline-flex h-12 items-center gap-3 border border-paper px-5 font-mono text-sm text-paper hover:bg-paper hover:text-black">
            <span aria-hidden="true" className="text-[0.7em]">
              ▶
            </span>
            See programs
          </a>
        </div>
      </div>

      {/* Desktop mosaic: right edge, under the nav */}
      <GlyphMosaic map={DESKTOP_MAP} seed={11} drift className="absolute top-24 right-0 z-[1] hidden lg:block" />
      {/* Phones and tablets: a band under the copy */}
      <GlyphMosaic map={MOBILE_MAP} seed={5} controls className="mt-12 px-4 sm:px-8 lg:hidden" />
    </section>
  );
}
