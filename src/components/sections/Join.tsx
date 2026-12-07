"use client";

import { useRef } from "react";
import { BRIGHT_HEX, BRIGHTS, GLYPHS, GlyphTile, type Bright, type GlyphId } from "@/components/builder/Glyph";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { site } from "@/content/site";
import { gsap, useGSAP } from "@/lib/gsap";

const perks: { glyph: GlyphId; color: Bright; text: string }[] = [
  { glyph: "D3", color: "orange", text: "Hands-on events through the year" },
  { glyph: "C3", color: "blue", text: "Study groups for AWS certifications" },
  { glyph: "A3", color: "green", text: "A place in the wider AWS Builder Community" },
];

/**
 * Join, in the Builder deck's "Call to action" layout. The moment: the title fills from a grey outline
 * to solid as the section scrolls through. The white card carries the CTA; pressing or hovering it
 * throws out a burst of little glyph tiles.
 */
export function Join() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          q("[data-fill]"),
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", ease: "steps(16)", stagger: 0.35, scrollTrigger: { trigger: q("[data-join-title]")[0], start: "top 80%", end: "bottom 35%", scrub: true } },
        );
        gsap.from(q("[data-join-card]"), { y: 80, opacity: 0, duration: 0.8, ease: "snap", scrollTrigger: { trigger: q("[data-join-card]")[0], start: "top 85%", once: true } });
        gsap.from(q("[data-join-tile]"), { scale: 0, duration: 0.4, stagger: { each: 0.06, from: "random" }, ease: "back.out(2.2)", scrollTrigger: { trigger: q("[data-join-card]")[0], start: "top 85%", once: true } });
        gsap.from(q("[data-join-perk]"), { opacity: 0, y: 16, duration: 0.5, stagger: 0.08, ease: "snap", scrollTrigger: { trigger: q("[data-join-perk]")[0], start: "top 85%", once: true } });

        // Glyph-tile burst from the CTA on hover and press
        const btn = q("[data-burst]")[0] as HTMLElement;
        const layer = q("[data-burst-layer]")[0] as HTMLElement;
        let last = 0;
        const burst = (count: number) => {
          const now = performance.now();
          if (now - last < 250) return;
          last = now;
          const b = btn.getBoundingClientRect();
          const l = layer.getBoundingClientRect();
          for (let i = 0; i < count; i++) {
            const t = document.createElement("span");
            const color = BRIGHT_HEX[gsap.utils.random(BRIGHTS as unknown as Bright[])];
            t.className = "pointer-events-none absolute size-5";
            t.style.background = color;
            t.style.left = `${b.left - l.left + b.width / 2 - 10}px`;
            t.style.top = `${b.top - l.top + b.height / 2 - 10}px`;
            const g = document.createElement("span");
            g.className = "glyph absolute inset-0 text-black";
            g.style.setProperty("--glyph", `url("/brand/builder/glyphs/${gsap.utils.random(GLYPHS as unknown as string[])}.svg")`);
            t.appendChild(g);
            layer.appendChild(t);
            const a = gsap.utils.random(0, Math.PI * 2);
            const d = gsap.utils.random(60, 170);
            gsap.to(t, {
              x: Math.round((Math.cos(a) * d) / 8) * 8,
              y: Math.round((Math.sin(a) * d) / 8) * 8,
              opacity: 0,
              duration: gsap.utils.random(0.5, 0.9),
              ease: "steps(6)",
              onComplete: () => t.remove(),
            });
          }
        };
        const onEnter = () => burst(10);
        const onDown = () => {
          last = 0;
          burst(18);
        };
        btn.addEventListener("pointerenter", onEnter);
        btn.addEventListener("pointerdown", onDown);
        return () => {
          btn.removeEventListener("pointerenter", onEnter);
          btn.removeEventListener("pointerdown", onDown);
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  const titleLine = (text: string) => (
    <span className="relative block w-fit">
      <span className="text-outline block text-grey-500">{text}</span>
      <span data-fill className="absolute inset-0 block text-paper">
        {text}
      </span>
    </span>
  );

  return (
    <SectionFrame id="join" topic="Join" glyph="C1" color="orange" labelledBy="join-title">
      <div ref={root} className="relative isolate px-4 py-14 sm:px-8 lg:px-12 lg:py-20">
        <h2 id="join-title" data-join-title className="font-mono text-[clamp(3rem,10vw,10rem)] leading-[1.02]">
          <span className="sr-only">Build with us</span>
          <span aria-hidden="true">
            {titleLine("Build")}
            {titleLine("with us")}
          </span>
        </h2>

        <div className="mt-14 grid items-start gap-14 lg:grid-cols-12 lg:gap-8">
          <ul className="border-t border-grey-700 lg:col-span-6">
            {perks.map((perk) => (
              <li key={perk.text} data-join-perk className="border-b border-grey-700">
                {/* Hover floods the row with the perk's bright */}
                <div className="group relative isolate flex items-center gap-4 overflow-hidden py-4 pr-4 text-lg text-paper transition-colors duration-200 hover:text-black sm:text-xl">
                  <span aria-hidden="true" className="absolute inset-0 -z-10 origin-left scale-x-0 transition-transform duration-300 ease-[steps(6)] group-hover:scale-x-100" style={{ backgroundColor: BRIGHT_HEX[perk.color] }} />
                  <GlyphTile id={perk.glyph} color={perk.color} className="size-12 shrink-0" />
                  {perk.text}
                </div>
              </li>
            ))}
          </ul>

          <div className="relative lg:col-span-5 lg:col-start-8">
            <div data-join-card className="group relative isolate bg-pink p-7 text-black sm:p-10">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <DotMatrix tone="dark" />
                <GhostGlyph id="C3" color="white" className="-right-[20%] -bottom-[30%] w-[75%] mix-blend-overlay" opacity={0.6} />
              </span>
              {/* Glyph cluster on the card's top-right corner */}
              <div aria-hidden="true" className="absolute top-0 right-0 grid -translate-y-full grid-cols-3 [--t:2.75rem]">
                <span />
                <span data-join-tile className="block size-[var(--t)]">
                  <GlyphTile id="B3" color="pink" className="size-full" />
                </span>
                <span data-join-tile className="block size-[var(--t)]">
                  <GlyphTile id="D1" color="purple" className="size-full" />
                </span>
              </div>
              <p className="font-mono text-2xl leading-tight sm:text-3xl">Membership is open to any learner aged 18+ who is ready to build.</p>
              <p className="mt-4 text-base leading-snug text-black/85">Every discipline, every year. No cloud experience needed, just curiosity.</p>
              <a
                data-burst
                data-no-burst
                data-magnet
                href={site.joinUrl}
                target="_blank"
                rel="noreferrer"
                className="pressable group mt-8 inline-flex h-12 items-center gap-3 bg-black px-5 font-mono text-sm text-paper hover:bg-accent hover:text-accent-ink"
              >
                Join the group
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </a>
            </div>
          </div>
        </div>

        <div data-burst-layer aria-hidden="true" className="pointer-events-none absolute inset-0" />
      </div>
    </SectionFrame>
  );
}
