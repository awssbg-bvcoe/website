"use client";

import { useRef } from "react";
import { AwsLogo } from "@/components/builder/AwsLogo";
import { BRIGHT_HEX } from "@/components/builder/Glyph";
import { GlyphTile, type Bright, type GlyphId } from "@/components/builder/Glyph";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { Weave } from "@/components/builder/Weave";
import { partnerWays, site, stats, type PartnerWay } from "@/content/site";
import { gsap, SCRAMBLE_CHARS, SplitText, useGSAP } from "@/lib/gsap";

const WAY_GLYPHS: GlyphId[] = ["C3", "B2", "A2", "D3"];
const toBright = (t: PartnerWay["tone"]): Bright => t;

const SUBJECT = "Partnership with AWS Student Builder Group, BVCOE";
const mailto = `mailto:${site.contactEmail}?subject=${encodeURIComponent(SUBJECT)}`;
const linkedin = site.socials.find((s) => s.label === "LinkedIn")?.href;

// Pixel "barcode" on the pass: bar widths in px (decorative)
const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 1, 1, 4, 2, 1, 3, 1, 2, 1, 4, 1, 2, 3, 1];

export function Partner() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(q("[data-partner-title]"), { type: "words,chars", mask: "chars" });
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
        tl.from(split.chars, { yPercent: 110, duration: 0.8, stagger: { each: 0.02, from: "random" }, ease: "smooth" })
          .fromTo(q("[data-pass]"), { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "snap" }, "<0.15")
          .fromTo(q("[data-pass-bar]"), { scaleY: 0 }, { scaleY: 1, duration: 0.02, stagger: { each: 0.025, from: "random" } }, ">-0.4")
          .fromTo(q("[data-way]"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "snap" }, "<0.1")
          .fromTo(q("[data-partner-fade]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "snap" }, "<0.2");

        // Scanner line runs across the barcode on a loop
        const scan = gsap.fromTo(q("[data-pass-scan]"), { xPercent: -100 }, { xPercent: 900, duration: 2.4, ease: "steps(24)", repeat: -1, repeatDelay: 0.8 });

        // The email address scrambles back into place on hover
        const email = q("[data-partner-email]")[0] as HTMLElement | undefined;
        const onEnter = () => gsap.to(email!, { duration: 0.6, scrambleText: { text: site.contactEmail, chars: SCRAMBLE_CHARS, speed: 1 }, overwrite: true });
        email?.addEventListener("pointerenter", onEnter);

        return () => {
          scan.kill();
          email?.removeEventListener("pointerenter", onEnter);
          split.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <SectionFrame id="partner" topic="Partner with us" glyph="D2" color="green" labelledBy="partner-title">
    <div ref={root} className="px-4 py-14 sm:px-8 lg:px-12 lg:py-20">
      <h2 id="partner-title" data-partner-title className="max-w-5xl font-mono text-[clamp(2.5rem,7vw,7rem)] leading-[1.05] text-paper">
        Partner with us
      </h2>
      <p data-partner-fade className="mt-6 max-w-[48ch] text-lg leading-snug text-grey-300 sm:text-xl">
        Back a room full of builders. Sponsor an event, run a session or build something with students who ship on AWS.
      </p>

      <div className="mt-14 grid items-start gap-10 lg:grid-cols-12 lg:gap-8">
        {/* The partner pass: a white Builder pass */}
        <div className="lg:col-span-5">
          <div data-pass className="group relative isolate bg-green text-black">
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
              <DotMatrix tone="dark" />
              <GhostGlyph id="D3" color="white" className="-right-[25%] top-[20%] w-[70%] mix-blend-overlay" opacity={0.6} />
            </span>
            <div className="flex h-14 items-stretch border-b border-black/30">
              <span className="grid aspect-square h-full place-items-center bg-black text-paper">
                <AwsLogo className="w-[62%]" label="AWS" />
              </span>
              <Weave className="h-full" />
              <span className="flex flex-1 items-center px-4 font-mono text-sm">Partner pass</span>
            </div>
            <p className="px-6 pt-6 font-mono text-2xl leading-tight sm:px-8 sm:text-3xl">Your brand in front of students who build on AWS.</p>
            <ul className="mt-6 grid grid-cols-3 border-y border-black/30" aria-label="Reach">
              {stats.map((s, i) => (
                <li key={s.label} className={`px-4 py-4 sm:px-6 ${i ? "border-l border-black/30" : ""}`}>
                  <span className="block font-mono text-2xl sm:text-3xl">{s.value}</span>
                  <span className="mt-1 block text-xs leading-snug text-black/80">{s.label}</span>
                </li>
              ))}
            </ul>

            {/* Perforation: notches cut into both edges with a dashed tear line */}
            <div aria-hidden="true" className="relative mt-6 h-6">
              <span className="absolute top-0 -left-3 size-6 bg-black" />
              <span className="absolute top-0 -right-3 size-6 bg-black" />
              <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-black/25" />
            </div>

            <div className="px-6 pt-4 pb-7 sm:px-8 sm:pb-8">
              <div aria-hidden="true" className="relative mx-auto flex h-12 w-fit max-w-full items-stretch gap-[3px] overflow-hidden">
                {BARS.map((w, i) => (
                  <span key={i} data-pass-bar className="block origin-bottom bg-black" style={{ width: w * 3 }} />
                ))}
                <span data-pass-scan className="absolute inset-y-0 left-0 w-[10%] bg-accent/70 mix-blend-multiply" />
              </div>
              <a href={mailto} data-magnet className="pressable group mt-6 flex h-12 w-full items-center justify-center gap-3 bg-black px-6 font-mono text-sm text-paper hover:bg-accent hover:text-accent-ink">
                Write to us
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </a>
              <p className="mt-3 text-center font-mono text-sm">
                <a href={mailto} data-partner-email className="link-draw [--u-bottom:-2px] [--u-inset:0]">
                  {site.contactEmail}
                </a>
              </p>
              {linkedin && (
                <p className="mt-2 text-center text-sm">
                  or{" "}
                  <a href={linkedin} target="_blank" rel="noreferrer" className="link-draw [--u-bottom:-2px] [--u-inset:0]">
                    message us on LinkedIn
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Ways to work together: a hairline 2x2 grid */}
        <ul className="grid border border-grey-700 sm:grid-cols-2 lg:col-span-7" aria-label="Ways to work together">
          {partnerWays.map((w, i) => (
            <li key={w.title} data-way className={`${i % 2 ? "sm:border-l" : ""} ${i ? "border-t" : ""} ${i === 1 ? "sm:border-t-0" : ""} border-grey-700`}>
              <div className="group relative isolate flex h-full flex-col overflow-hidden p-6">
                <DotMatrix />
                <GhostGlyph id={WAY_GLYPHS[i % WAY_GLYPHS.length]} color={toBright(w.tone)} className="-right-[22%] -bottom-[40%] w-[70%]" opacity={0.2} />
                {/* Hover: the tile floods with its bright */}
                <span aria-hidden="true" className="absolute inset-0 -z-10 origin-bottom scale-y-0 opacity-90 transition-transform duration-300 ease-[steps(6)] group-hover:scale-y-100" style={{ backgroundColor: BRIGHT_HEX[toBright(w.tone)] }} />
                <span className="block size-12 transition-transform duration-300 ease-[steps(4)] group-hover:rotate-90">
                  <GlyphTile id={WAY_GLYPHS[i % WAY_GLYPHS.length]} color={toBright(w.tone)} className="size-full" />
                </span>
                <h3 className="mt-6 font-mono text-xl text-paper transition-colors group-hover:text-black sm:text-2xl">{w.title}</h3>
                <p className="mt-2 leading-snug text-grey-300 transition-colors group-hover:text-black">{w.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
    </SectionFrame>
  );
}
