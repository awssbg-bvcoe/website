"use client";

import Image from "next/image";
import { useRef } from "react";
import { GlyphTile, type GlyphId } from "@/components/builder/Glyph";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { advisor } from "@/content/team";
import { gsap, SCRAMBLE_CHARS, useGSAP } from "@/lib/gsap";

const CRED_GLYPHS: GlyphId[] = ["C3", "D2", "A1"];

/**
 * Faculty advisor, in the Builder deck's "Speaker" layout: a ruled portrait with a white label chip and
 * a glyph cluster on its corner, then name, title, role, bio and the credentials as a hairline row.
 */
export function Advisor() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const name = q("[data-adv-name]")[0] as HTMLElement;
        gsap.set(name, { opacity: 0 });
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } })
          .fromTo(q("[data-adv-photo]"), { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.8, ease: "steps(10)" })
          .from(q("[data-adv-chip-label]"), { scaleX: 0, duration: 0.35, ease: "steps(6)" }, 0.35)
          .from(q("[data-adv-tile]"), { scale: 0, duration: 0.4, stagger: { each: 0.07, from: "random" }, ease: "back.out(2.2)" }, 0.3)
          .set(name, { opacity: 1 }, 0.2)
          .to(name, { duration: 1, scrambleText: { text: advisor.name, chars: SCRAMBLE_CHARS, speed: 0.6, revealDelay: 0.2 } }, 0.2)
          .from(q("[data-adv-fade]"), { opacity: 0, y: 14, duration: 0.5, stagger: 0.08, ease: "snap" }, 0.5)
          .from(q("[data-adv-cred]"), { opacity: 0, y: 18, duration: 0.5, stagger: 0.1, ease: "snap" }, 0.8);

        // The ghost glyph turns in hard steps as the section scrolls by
        gsap.fromTo(q("[data-adv-ghost]"), { rotate: -90 }, { rotate: 90, ease: "steps(8)", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });

        // A white outline walks across the credentials, its glyph turning a quarter as it lands
        const creds = q("[data-adv-cred]") as HTMLElement[];
        const walk = gsap.timeline({ repeat: -1, delay: 2.4, repeatDelay: 0 });
        creds.forEach((c) => {
          walk
            .set(c, { outlineColor: "#ffffff" })
            .fromTo(c.querySelector("[data-adv-cred-glyph]"), { rotate: 0 }, { rotate: 90, duration: 0.3, ease: "steps(3)" })
            .set(c, { outlineColor: "transparent" }, "+=1.1");
        });
        return () => walk.kill();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <SectionFrame id="advisor" topic="Faculty advisor" glyph="B2" color="pink" labelledBy="advisor-title">
      <div ref={root} className="grid gap-12 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:py-20">
        {/* Portrait */}
        <div className="relative isolate w-full max-w-[16rem] sm:max-w-[18rem] lg:col-span-4 lg:max-w-[22rem]">
          {/* Giant ghost glyph behind the portrait, turning with scroll */}
          <span aria-hidden="true" data-adv-ghost className="glyph pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 text-pink opacity-[0.22]" style={{ ["--glyph" as string]: 'url("/brand/builder/glyphs/B3.svg")' }} />
          <div className="relative outline outline-1 outline-grey-700">
            <div data-adv-photo className="scan-hover relative aspect-[4/5] overflow-hidden bg-grey-800">
              <Image src={advisor.photo} alt={`Portrait of ${advisor.name}`} fill sizes="(min-width: 1024px) 22rem, (min-width: 640px) 18rem, 16rem" className="object-cover" />
            </div>
            <span data-adv-chip-label className="absolute top-0 left-0 origin-left bg-paper px-3 py-2 font-mono text-xs text-black sm:text-sm">
              Faculty Advisor
            </span>
          </div>
          {/* Glyph cluster on the portrait's corner */}
          <div aria-hidden="true" className="absolute -right-[var(--t)] -bottom-[var(--t)] grid grid-cols-2 [--t:clamp(2.5rem,4vw,3.5rem)]">
            <span />
            <span data-adv-tile className="block size-[var(--t)]">
              <GlyphTile id="A2" color="green" className="size-full" />
            </span>
            <span data-adv-tile className="block size-[var(--t)]">
              <GlyphTile id="C2" color="orange" className="size-full" />
            </span>
            <span data-adv-tile className="block size-[var(--t)]">
              <GlyphTile id="D3" color="purple" className="size-full" />
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-8">
          <h2 id="advisor-title" data-adv-fade className="font-mono text-sm text-grey-300 sm:text-base">
            Our faculty advisor
          </h2>
          <p data-adv-name className="mt-4 font-mono text-[clamp(2.4rem,5.6vw,5.25rem)] leading-[1.05] text-paper">
            {advisor.name}
          </p>
          <div data-adv-fade className="mt-6">
            <p className="text-xl text-paper sm:text-2xl">{advisor.title}</p>
            <p className="mt-2 text-xl text-paper sm:text-2xl">{advisor.role}</p>
            <p className="mt-1 font-mono text-sm text-grey-300">{advisor.roleDetail}</p>
          </div>
          <p data-adv-fade className="mt-6 max-w-[52ch] text-lg leading-snug text-grey-300 sm:text-xl">
            {advisor.bio}
          </p>

          <ul className="mt-10 grid border border-grey-700 sm:grid-cols-3" aria-label="Credentials">
            {advisor.credentials.map((c, i) => (
              <li
                key={c.label}
                data-adv-cred
                className={`group relative isolate flex items-center gap-4 overflow-hidden p-4 outline outline-1 -outline-offset-1 outline-transparent ${i ? "border-t border-grey-700 sm:border-t-0 sm:border-l" : ""}`}
              >
                <DotMatrix />
                <GhostGlyph id={CRED_GLYPHS[i % CRED_GLYPHS.length]} color={c.tone} className="-right-[15%] -bottom-[60%] w-[55%]" opacity={0.2} />
                <span data-adv-cred-glyph className="block size-12 shrink-0">
                  <GlyphTile id={CRED_GLYPHS[i % CRED_GLYPHS.length]} color={c.tone} className="size-full" />
                </span>
                <span className="leading-snug text-paper">{c.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SectionFrame>
  );
}
