"use client";

import { useRef } from "react";
import { LedMatrix } from "@/components/about/LedMatrix";
import { GlyphTile } from "@/components/builder/Glyph";
import { BRIGHT_HEX } from "@/components/builder/Glyph";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { stats } from "@/content/site";
import { gsap, SCRAMBLE_CHARS, SplitText, useGSAP } from "@/lib/gsap";

/** "1,000+" -> { n: 1000, suffix: "+" } so the counter can tick up to the real value. */
function parseStat(value: string) {
  const n = Number(value.replace(/[^\d]/g, ""));
  return { n, suffix: value.replace(/[\d,]/g, "") };
}

/**
 * About, in the Builder deck's "Statement" and "Three numbers" layouts: a statement headline with the
 * accent label chip, who can join as label chips, a hairline grid of the real numbers, and the
 * dot-matrix ticker as a strip (white dots; the pointer paints in the accent).
 */
export function About() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const trigger = { trigger: root.current, start: "top 72%", once: true };
        // Headline lines decode in, then the AWS chip wipes in behind its word
        const lines = q("[data-decode]") as HTMLElement[];
        gsap.set(lines, { opacity: 0 });
        const tl = gsap.timeline({ scrollTrigger: trigger });
        lines.forEach((l, i) =>
          tl
            .set(l, { opacity: 1 }, i * 0.15)
            .to(l, { duration: 0.8, scrambleText: { text: l.dataset.text ?? "", chars: SCRAMBLE_CHARS, speed: 0.6, revealDelay: 0.1 } }, i * 0.15),
        );
        tl.fromTo(q("[data-chip-block]"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "steps(6)" }, 0.45);
        tl.from(q("[data-label]"), { opacity: 0, y: 10, duration: 0.4, stagger: 0.08, ease: "snap" }, 0.6);
        tl.from(q("[data-glyph-pop]"), { scale: 0, duration: 0.4, stagger: { each: 0.06, from: "random" }, ease: "back.out(2.2)" }, 0.3);

        // Body copy brightens word by word as it scrolls through
        const words = SplitText.create(q("[data-about-body]"), { type: "words", aria: "none" });
        gsap.fromTo(words.words, { opacity: 0.55 }, { opacity: 1, stagger: 0.05, ease: "none", scrollTrigger: { trigger: q("[data-about-body]")[0], start: "top 85%", end: "bottom 55%", scrub: true } });

        // Numbers tick up in steps to their real values
        (q("[data-count]") as HTMLElement[]).forEach((el) => {
          const { n, suffix } = parseStat(el.dataset.count ?? "0");
          const o = { v: 0 };
          gsap.to(o, {
            v: n,
            duration: 1.4,
            ease: `steps(${Math.min(n, 24)})`,
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
            onUpdate: () => void (el.textContent = Math.round(o.v).toLocaleString("en-US") + suffix),
          });
        });
        gsap.from(q("[data-stat]"), { opacity: 0, y: 24, duration: 0.6, stagger: 0.1, ease: "snap", scrollTrigger: { trigger: q("[data-stats]")[0], start: "top 85%", once: true } });

        return () => words.revert();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <SectionFrame id="about" topic="About the group" glyph="C2" color="orange" labelledBy="about-title">
      <div ref={root}>
        <div className="relative px-4 pt-14 pb-16 sm:px-8 lg:px-12 lg:pt-20 lg:pb-24">
          {/* Corner cluster, as on the deck's statement slides */}
          {/* Desktop: a big live glyph cluster fills the right side (flips on hover, shuffles on click) */}
          <GlyphMosaic
            map={["..ttttw", ".tttttt", "ttttt.t", ".ttttt.", "..tttt.", "...ttt."]}
            seed={83}
            className="absolute top-0 right-0 hidden [--cell:clamp(3.5rem,5.2vw,6.25rem)] xl:block"
          />
          <div aria-hidden="true" className="absolute top-0 right-0 hidden grid-cols-2 [--t:clamp(3rem,4.6vw,4.5rem)] sm:grid xl:hidden">
            <span className="size-[var(--t)]" />
            <span data-glyph-pop className="block size-[var(--t)]">
              <GlyphTile id="A1" color="pink" className="size-full" />
            </span>
            <span data-glyph-pop className="block size-[var(--t)]">
              <GlyphTile id="D2" color="blue" className="size-full" />
            </span>
            <span data-glyph-pop className="block size-[var(--t)]">
              <GlyphTile id="B1" color="green" className="size-full" />
            </span>
          </div>

          <h2 id="about-title" className="max-w-[18ch] font-mono text-[clamp(2.25rem,5.6vw,5.75rem)] leading-[1.12] text-paper">
            <span className="sr-only">Students who build on AWS.</span>
            <span aria-hidden="true">
              <span data-decode data-text="Students who" className="block">
                Students who
              </span>
              <span className="block whitespace-nowrap">
                <span data-decode data-text="build on" className="inline-block">
                  build on
                </span>{" "}
                <span className="relative isolate inline-block px-[0.18em] text-accent-ink">
                  <span data-chip-block className="absolute inset-0 -z-10 origin-left bg-accent" />
                  AWS.
                </span>
              </span>
            </span>
          </h2>

          <p data-about-body className="mt-10 max-w-[52ch] text-lg leading-snug text-paper sm:text-xl">
            AWS Student Builder Groups, formerly AWS Cloud Clubs, are student-led communities where students explore,
            create and innovate with AWS. Ours meets at BVCOE, New Delhi.
          </p>

          <ul className="mt-8 flex flex-wrap gap-2 font-mono text-xs sm:text-sm">
            <li data-label className="bg-paper px-3 py-2 text-black">
              Open to every discipline, year and major
            </li>
            <li data-label className="bg-green px-3 py-2 text-black">
              Student Builder Group
            </li>
            <li data-label className="bg-blue px-3 py-2 text-black">
              BVCOE / New Delhi
            </li>
          </ul>
        </div>

        {/* Three numbers worth knowing */}
        <ul data-stats aria-label="The group in numbers" className="grid border-t border-grey-700 sm:grid-cols-3">
          {stats.map((stat, i) => (
            <li
              key={stat.label}
              data-stat
              className={`group relative isolate overflow-hidden px-4 py-10 text-black sm:px-8 lg:px-12 lg:py-14 ${i ? "border-t border-black sm:border-t-0 sm:border-l" : ""}`}
              style={{ backgroundColor: BRIGHT_HEX[(["orange", "blue", "green"] as const)[i % 3]] }}
            >
              <DotMatrix tone="dark" />
              <GhostGlyph id={(["C3", "A2", "D3"] as const)[i % 3]} color="white" className="-right-[14%] -bottom-[40%] w-[68%] mix-blend-overlay" opacity={0.55} />
              <span className="absolute top-0 right-0 block size-12 bg-black transition-transform duration-300 ease-[steps(3)] group-hover:rotate-90">
                <GlyphTile id={(["C1", "B2", "D1"] as const)[i % 3]} color="black" className="size-full" />
              </span>
              <p className="font-mono text-[clamp(3rem,6vw,5.5rem)] leading-none text-black tabular-nums">
                <span className="sr-only">{stat.value}</span>
                <span data-count={stat.value} aria-hidden="true">
                  {stat.value}
                </span>
              </p>
              <p className="mt-4 max-w-[22ch] font-mono text-sm text-black/80">{stat.label}</p>
            </li>
          ))}
        </ul>

        {/* Dot-matrix ticker strip */}
        <div className="border-t border-grey-700 px-4 py-5 sm:px-8 lg:px-12">
          <LedMatrix />
        </div>
      </div>
    </SectionFrame>
  );
}
