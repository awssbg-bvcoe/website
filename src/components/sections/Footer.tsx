"use client";

import Link from "next/link";
import { useRef } from "react";
import { Lockup } from "@/components/brand/Lockup";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { BRIGHT_HEX, BRIGHTS, GLYPHS, type Bright } from "@/components/builder/Glyph";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { durationFor, easeInOutCubic } from "@/lib/scroll";

const MARQUEE = "Learn. Build. Deploy. Scale.";

function toTop() {
  if (window.__lenis) window.__lenis.scrollTo(0, { duration: durationFor(window.scrollY), easing: easeInOutCubic });
  else window.scrollTo({ top: 0, behavior: "smooth" });
}

export function Footer() {
  const links = [{ label: "AWS Builder Center", href: site.programUrl }, ...site.socials];
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const track = root.current!.querySelector<HTMLElement>("[data-marquee]")!;
        const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
        // Scrolling speeds the band up (and reverses it on scroll up), with a skew that follows velocity
        const skew = gsap.quickTo(track, "skewX", { duration: 0.4, ease: "power3" });
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const v = gsap.utils.clamp(-2500, 2500, self.getVelocity());
            gsap.to(loop, { timeScale: (v < 0 ? -1 : 1) * (1 + Math.abs(v) / 300), duration: 0.2, overwrite: true });
            gsap.to(loop, { timeScale: v < 0 ? -1 : 1, duration: 1.2, delay: 0.3 });
            skew(gsap.utils.clamp(-12, 12, -v / 150));
            gsap.delayedCall(0.25, () => skew(0));
          },
        });
        // Hovering a letter turns it into a glyph tile for a moment (fine pointers)
        const offs: (() => void)[] = [];
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          track.querySelectorAll<HTMLElement>(".marquee-ch").forEach((ch) => {
            if (!ch.textContent?.trim()) return;
            const enter = () => {
              if (ch.dataset.tiled) return;
              ch.dataset.tiled = "1";
              const tile = document.createElement("span");
              tile.className = "absolute inset-x-0 top-[12%] bottom-[8%] block";
              tile.style.background = BRIGHT_HEX[gsap.utils.random(BRIGHTS as unknown as Bright[])];
              const g = document.createElement("span");
              g.className = "glyph absolute inset-[8%] block text-black";
              g.style.setProperty("--glyph", `url("/brand/builder/glyphs/${gsap.utils.random(GLYPHS as unknown as string[])}.svg")`);
              tile.appendChild(g);
              ch.appendChild(tile);
              gsap.fromTo(tile, { scale: 0 }, { scale: 1, duration: 0.18, ease: "steps(3)" });
              gsap.to(tile, { scale: 0, duration: 0.2, ease: "steps(3)", delay: 0.7, onComplete: () => { tile.remove(); delete ch.dataset.tiled; } });
            };
            ch.addEventListener("pointerenter", enter);
            offs.push(() => ch.removeEventListener("pointerenter", enter));
          });
        }

        return () => {
          st.kill();
          loop.kill();
          offs.forEach((o) => o());
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const pill = "pressable inline-flex h-11 items-center gap-2 border border-grey-500 px-4 font-mono text-sm text-paper hover:border-paper hover:bg-paper hover:text-black";
  return (
    <footer ref={root} className="relative overflow-hidden border-t border-grey-700 bg-black text-paper">
      {/* Closing band: lockup on the left, a strip of glyph tiles on the right (the deck's closing slide) */}
      <div className="flex items-stretch justify-between border-b border-grey-700">
        <div className="flex items-center gap-4 px-4 py-5 sm:px-8">
          <button type="button" onClick={toTop} className="pressable inline-flex h-11 items-center gap-2 bg-paper px-4 font-mono text-sm whitespace-nowrap text-black hover:bg-accent">
            <span aria-hidden="true">↑</span> Back to top
          </button>
          <span className="hidden sm:block">
            <Lockup compact />
          </span>
        </div>
        <GlyphMosaic map={["ttttt"]} seed={23} className="hidden self-stretch [--cell:5.5rem] md:block" />
      </div>

      <div className="relative mt-12 select-none sm:mt-16" aria-hidden="true">
        <div data-marquee className="flex w-max font-mono text-[clamp(4rem,13vw,13rem)] leading-none whitespace-nowrap">
          {[0, 1].map((k) => (
            <span key={k} className="pr-[0.5em]">
              {/* Each letter steps up and takes the accent when the pointer passes over it */}
              {`${MARQUEE} ${MARQUEE}`.split("").map((ch, i) => (
                <span key={i} className="marquee-ch relative inline-block">
                  {ch === " " ? "\u00a0" : ch}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <ul className="relative mt-12 flex flex-wrap gap-2 px-4 sm:px-8" aria-label="Elsewhere">
        <li>
          <a href={`mailto:${site.contactEmail}`} className="pressable inline-flex h-11 items-center bg-paper px-4 font-mono text-sm text-black hover:bg-accent">
            {site.contactEmail}
          </a>
        </li>
        <li>
          <a href="#partner" className={pill}>
            Partner with us
          </a>
        </li>
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noreferrer" className={pill}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      {/* Extra room at the bottom right for the floating sound and colour buttons */}
      <div className="mt-14 flex flex-col gap-4 border-t border-grey-700 px-4 pt-6 pb-24 text-sm text-grey-300 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:pr-44 lg:pb-6">
        <p className="max-w-[80ch] leading-snug">
          © 2026 AWS Student Builder Group at {site.campus}, {site.city}. AWS Student Builder Groups
          exist exclusively for educational purposes. Amazon Web Services, AWS and related marks are trademarks of
          Amazon.com, Inc. or its affiliates.
        </p>
        <p className="shrink-0 font-mono text-sm text-paper">
          Made with <span aria-hidden="true">&lt;3</span>
          <span className="sr-only">love</span> by{" "}
          <a href={site.maker.href} target="_blank" rel="noreferrer" className="link-draw [--u-bottom:-2px] [--u-inset:0]">
            {site.maker.name}
          </a>
        </p>
        <Link href="/press-start" prefetch={false} className={pill}>
          <span aria-hidden="true" className="text-[0.7em]">
            ▶
          </span>
          Play the 404 game
        </Link>
      </div>

      <style>{`
        .marquee-ch { transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1), color 120ms ease; }
        @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
          .marquee-ch:hover { transform: translateY(-12%); color: var(--accent); transition-duration: 60ms; }
        }
      `}</style>
    </footer>
  );
}
