"use client";

import { useRef, type CSSProperties } from "react";
import { AsciiField } from "@/components/builder/AsciiField";
import { BRIGHT_HEX } from "@/components/builder/Glyph";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { site } from "@/content/site";
import { makeTiles } from "@/lib/glyph-pattern";
import { gsap, SCRAMBLE_CHARS, ScrollTrigger, useGSAP, whenIntroDone } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

// Desktop: a stepped cluster on the right, AWS logo and weave in the top row (as on the Builder tool's home)
const DESKTOP_MAP = [".tttttaw", ".ttttttt", "tttttttt", ".ttttttt", "...ttttt", "...ttttt", ".......t", ".......t"];
// Phones: a full-width band under the copy
const MOBILE_MAP = ["awttttt", "ttttttt", "..ttttt"];

// The takeover wall: a screen of tiles (16 x 10 covers any desktop viewport at 100vw / 16 per cell)
const WALL_COLS = 16;
const WALL_ROWS = 10;
const WALL = makeTiles(WALL_COLS * WALL_ROWS, 29, WALL_COLS);

/**
 * Hero in the AWS Builder system. Static layer: kicker, the decoding headline, buttons, the glyph mosaic,
 * and behind it all a live ASCII field (a big glyph drawn in characters, waves, pointer ripples).
 *
 * The takeover (desktop, pinned): scrolling on, the headline lines shear apart, the field charges up,
 * glyph tiles flood the whole screen from the mosaic's corner (impact), then the wall flips away tile by
 * tile from the centre to reveal the statement, which lifts off as About arrives.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const energy = useRef(0);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const lines = q("[data-hero-line]") as HTMLElement[];
        const kicker = q("[data-hero-kicker]");
        const fades = q("[data-hero-fade]");
        gsap.set([...kicker, ...fades], { opacity: 0, y: 14 });
        gsap.set(lines, { opacity: 0 });
        return whenIntroDone(() => {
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

      // The takeover: desktop only (pins are fine there; phones keep native scrolling, G21)
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const tiles = q("[data-wall-tile]") as HTMLElement[];
        const statement = q("[data-statement]")[0] as HTMLElement;
        const stLines = q("[data-st-line]") as HTMLElement[];
        gsap.set(tiles, { scale: 0 });
        gsap.set(statement, { autoAlpha: 0 });
        let rose = false;
        let landed = false;

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "+=230%",
            pin: true,
            scrub: 0.7,
            onUpdate: (self) => {
              // Sounds only on the way down, once per pass
              if (self.direction === 1 && self.progress > 0.04 && !rose) {
                rose = true;
                sfx.rise();
              }
              if (self.direction === 1 && self.progress > 0.42 && !landed) {
                landed = true;
                sfx.impact();
              }
              if (self.progress < 0.02) rose = landed = false;
            },
          },
        });
        const e = { v: 0 };
        tl.to(e, { v: 1, duration: 0.45, onUpdate: () => void (energy.current = e.v) }, 0)
          // Headline shears apart, the copy column clears. These tweens only touch wrappers the intro never
          // animates ([data-shear], [data-hero-copy]): the intro holds the lines and copy hidden while this
          // timeline is built, and reversing a tween restored that hidden state (G13).
          .fromTo(q("[data-shear]")[0] ?? {}, { xPercent: 0, skewX: 0 }, { xPercent: -70, skewX: -12, duration: 0.22, ease: "steps(8)", immediateRender: false }, 0)
          .fromTo(q("[data-shear]")[1] ?? {}, { xPercent: 0, skewX: 0 }, { xPercent: 70, skewX: 12, duration: 0.22, ease: "steps(8)", immediateRender: false }, 0)
          .fromTo(q("[data-hero-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "steps(5)", immediateRender: false }, 0)
          .fromTo(q("[data-hero-mosaic]"), { scale: 1, opacity: 1 }, { scale: 1.12, opacity: 0, duration: 0.16, transformOrigin: "100% 0%", immediateRender: false }, 0.12)
          // Tiles flood the screen from the top-right corner
          .fromTo(tiles, { scale: 0, scaleX: 0 }, { scale: 1, scaleX: 1, duration: 0.05, ease: "steps(3)", stagger: { grid: [WALL_ROWS, WALL_COLS], from: [0, WALL_COLS - 1], amount: 0.3 }, immediateRender: false }, 0.1)
          // Statement waits under the wall
          .set(statement, { autoAlpha: 1 }, 0.46)
          // The wall flips away from the centre
          .to(tiles, { scaleX: 0, duration: 0.05, ease: "steps(3)", stagger: { grid: [WALL_ROWS, WALL_COLS], from: "center", amount: 0.22 } }, 0.5)
          .fromTo(stLines, { yPercent: 40 }, { yPercent: 0, duration: 0.2, stagger: 0.05, ease: "steps(6)", immediateRender: false }, 0.52)
          .fromTo(q("[data-st-chip]"), { scaleX: 0 }, { scaleX: 1, duration: 0.12, ease: "steps(6)", immediateRender: false }, 0.66)
          .to(e, { v: 0.3, duration: 0.2, onUpdate: () => void (energy.current = e.v) }, 0.72)
          // Hold the statement; the whole hero then scrolls away as About arrives
          .to({}, { duration: 0.12 }, 0.88);

        return () => {
          energy.current = 0;
          ScrollTrigger.refresh();
        };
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
      className="relative overflow-hidden bg-black pt-28 pb-14 [--cell:calc((100vw-2rem)/7)] sm:[--cell:calc((100vw-4rem)/7)] lg:h-[100svh] lg:pt-0 lg:pb-0 lg:[--cell:min(5.6vw,calc((100svh-9rem)/8.6))]"
    >
      {/* Live ASCII field behind everything */}
      <AsciiField energy={energy} className="absolute inset-0 opacity-[0.77]" />

      <div data-hero-copy className="relative z-[2] px-4 sm:px-8 lg:flex lg:h-[100svh] lg:max-w-[52vw] lg:flex-col lg:justify-center lg:pr-0 lg:pl-16">
        <p data-hero-kicker className="inline-block w-fit bg-black font-mono text-xs tracking-[0.12em] text-paper uppercase sm:text-sm">
          AWS Student Builder Group · BVCOE
        </p>
        <h1 id="hero-title" className="mt-6 font-mono text-[clamp(2.6rem,10.4vw,4.5rem)] leading-[1.08] tracking-[-0.01em] text-paper lg:text-[clamp(3rem,5.3vw,7rem)]">
          <span className="sr-only">Learn. Build. Deploy. Scale.</span>
          <span aria-hidden="true">
            <span data-shear className="block w-fit">
              <span data-hero-line data-text="Learn. Build." className="block w-fit bg-black whitespace-nowrap">
                Learn. Build.
              </span>
            </span>
            <span data-shear className="block w-fit">
              <span data-hero-line data-text="Deploy. Scale." className="block w-fit bg-black whitespace-nowrap">
                Deploy. Scale.
              </span>
            </span>
          </span>
        </h1>
        <p data-hero-fade className="mt-7 max-w-[34rem] bg-black/80 text-lg leading-snug text-grey-300 sm:text-xl">
          A student-led AWS community at BVCOE, New Delhi. Hands-on cloud and AI, open to every branch and year.
        </p>
        <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={site.joinUrl}
            target="_blank"
            rel="noreferrer"
            data-cursor="Join"
            data-magnet
            className="pressable group inline-flex h-12 items-center gap-3 bg-paper px-5 font-mono text-sm text-black hover:bg-accent"
          >
            Join the group
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </a>
          <a href="#programs" data-magnet className="pressable inline-flex h-12 items-center gap-3 border border-paper bg-black px-5 font-mono text-sm text-paper hover:bg-paper hover:text-black">
            <span aria-hidden="true" className="text-[0.7em]">
              ▶
            </span>
            See programs
          </a>
        </div>
      </div>

      {/* Desktop mosaic: right edge, under the nav */}
      <div data-hero-mosaic className="absolute top-24 right-0 z-[1] hidden lg:block">
        <GlyphMosaic map={DESKTOP_MAP} seed={11} />
      </div>
      {/* Phones and tablets: a band under the copy */}
      <GlyphMosaic map={MOBILE_MAP} seed={5} className="relative z-[1] mt-12 px-4 sm:px-8 lg:hidden" />

      {/* Takeover layers (desktop): the statement waits under a screen-filling wall of tiles */}
      <div data-statement aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] hidden flex-col justify-center pl-16 lg:flex">
        <p className="font-mono text-sm text-grey-300">
          <span className="bg-black px-2 py-1">AWS Student Builder Group / BVCOE</span>
        </p>
        <p className="mt-6 font-mono text-[clamp(3rem,6.6vw,8.5rem)] leading-[1.05] text-paper">
          <span className="block overflow-hidden">
            <span data-st-line className="block w-fit bg-black">
              Learn cloud
            </span>
          </span>
          <span className="block overflow-hidden">
            <span data-st-line className="block w-fit bg-black">
              by{" "}
              <span className="relative isolate inline-block px-[0.15em] text-accent-ink">
                <span data-st-chip className="absolute inset-0 -z-10 origin-left bg-accent" />
                building
              </span>{" "}
              on it.
            </span>
          </span>
        </p>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4] hidden lg:grid"
        style={{ gridTemplateColumns: `repeat(${WALL_COLS}, 1fr)`, gridAutoRows: `calc(100vw / ${WALL_COLS})` }}
      >
        {WALL.map((t, i) => (
          <span key={i} data-wall-tile className="relative block" style={{ backgroundColor: BRIGHT_HEX[t.color], transform: "scale(0)" }}>
            <span className="glyph absolute inset-0 text-black" style={{ "--glyph": `url("/brand/builder/glyphs/${t.glyph}.svg")` } as CSSProperties} />
          </span>
        ))}
      </div>
    </section>
  );
}
