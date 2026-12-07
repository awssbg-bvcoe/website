"use client";

import Image from "next/image";
import { useRef } from "react";
import { BRIGHT_HEX, GlyphTile, type GlyphId } from "@/components/builder/Glyph";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { heads, type Head } from "@/content/team";
import { Draggable, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

// One glyph per head (different families side by side)
const GLYPH_OF: GlyphId[] = ["D2", "C2", "A3", "B1", "C1"];

/** Desktop board: hairline grid of `CELL` px; cards start at a share of the free width (x) and a row (y, in cells), and drags move in whole cells. */
const CELL = 48;
const spots = [
  { x: 0, y: 1 },
  { x: 1 / 3, y: 2 },
  { x: 2 / 3, y: 1 },
  { x: 1, y: 2 },
  { x: 0.5, y: 10 },
];

function initials(name: string) {
  const parts = name.split(" ");
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Portrait({ member }: { member: Head }) {
  if (member.photo) {
    return <Image src={member.photo} alt={`Portrait of ${member.name}`} fill sizes="(min-width: 1024px) 18rem, 72vw" className="object-cover" draggable={false} />;
  }
  // Monogram until a photo is added in content/team.ts
  return (
    <div className="absolute inset-0 grid place-items-center bg-grey-800 text-paper">
      <span className="font-mono text-6xl">{member.tbd ? "?" : initials(member.name)}</span>
    </div>
  );
}

/** A head as a small Builder slide: header band (glyph tile + role), portrait, name and focus. */
function MemberCard({ member, index }: { member: Head; index: number }) {
  return (
    <article
      className="group flex h-full flex-col bg-black outline outline-1 outline-grey-700 transition-[outline-color] hover:outline-paper lg:w-[18rem]"
      aria-label={member.tbd ? `${member.role}, to be announced` : `${member.name}, ${member.role}`}
    >
      <header className="flex h-12 items-stretch border-b border-grey-700">
        <GlyphTile id={GLYPH_OF[index % GLYPH_OF.length]} color={member.tone} className="aspect-square h-full shrink-0" />
        <p className="flex min-w-0 flex-1 items-center border-l border-grey-700 px-3 font-mono text-xs text-paper">
          <span className="truncate">{member.role}</span>
        </p>
      </header>
      {/* Portrait in a panel of the head's colour with a dot-matrix texture */}
      <div className="relative isolate border-b border-grey-700 p-2" style={{ backgroundColor: BRIGHT_HEX[member.tone] }}>
        <DotMatrix tone="dark" />
        <div className="scan-hover relative aspect-[4/3] overflow-hidden">
          <Portrait member={member} />
        </div>
      </div>
      <div className="relative isolate flex flex-1 flex-col overflow-hidden p-4">
        <DotMatrix />
        <GhostGlyph id={GLYPH_OF[index % GLYPH_OF.length]} color={member.tone} className="-right-[25%] -bottom-[45%] w-[70%]" opacity={0.2} />
        <h3 className="font-mono text-xl leading-tight text-paper">{member.name}</h3>
        <p className="mt-3 text-[0.95rem] leading-snug text-grey-300">{member.focus}</p>
      </div>
    </article>
  );
}

/** Heads of the working teams: draggable board on desktop, sticky sideways pass on phones (same mechanics the core team used). */
export function Heads() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        const board = root.current!.querySelector<HTMLElement>("[data-board]")!;
        // Coming from the mobile pan (resize/rotation), a leftover transform on the track would
        // become the containing block for the absolutely positioned cards and collapse the board
        gsap.set("[data-track]", { clearProps: "transform,translate,overflowX,scrollSnapType" });
        const cards = gsap.utils.toArray<HTMLElement>("[data-member]");

        let z = cards.length;
        const drags = Draggable.create(cards, {
          type: "x,y",
          bounds: board,
          inertia: true,
          edgeResistance: 0.8,
          zIndexBoost: false,
          // Cards land on the board's hairline grid
          snap: { x: (v: number) => Math.round(v / CELL) * CELL, y: (v: number) => Math.round(v / CELL) * CELL },
          onPress() {
            sfx.grab();
            z += 1;
            gsap.set(this.target, { zIndex: z });
            gsap.to(this.target, { scale: 1.04, duration: 0.25, ease: "snap" });
          },
          onRelease() {
            sfx.drop();
            gsap.to(this.target, { scale: 1, duration: 0.35, ease: "steps(4)" });
          },
        });
        return () => drags.forEach((d) => d.kill());
      });

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-member]", {
          y: 2 * CELL,
          opacity: 0,
          duration: 0.8,
          stagger: { each: 0.08, from: "random" },
          ease: "snap",
          scrollTrigger: { trigger: "[data-board]", start: "top 75%", once: true },
        });
      });

      // Mobile: hold the board on screen and turn vertical scroll into a sideways pass through every card.
      // The hold is CSS sticky inside a tall rail, not a ScrollTrigger pin: phones run momentum scrolling
      // on the compositor, and a JS pin switched to fixed a frame late, so the board jumped and bounced.
      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        const rail = root.current!.querySelector<HTMLElement>("[data-board-rail]")!;
        const board = root.current!.querySelector<HTMLElement>("[data-board]")!;
        const track = root.current!.querySelector<HTMLElement>("[data-track]")!;
        const bar = root.current!.querySelector<HTMLElement>("[data-team-progress]")!;
        const cards = gsap.utils.toArray<HTMLElement>("[data-member]");

        // Native horizontal scrolling would fight the scrubbed transform
        gsap.set(track, { overflowX: "visible", scrollSnapType: "none" });

        const distance = () => {
          const last = cards[cards.length - 1];
          const padRight = parseFloat(getComputedStyle(track).paddingRight) || 0;
          return Math.max(0, last.offsetLeft + last.offsetWidth + padRight - track.clientWidth);
        };
        // Centre the board when it fits, otherwise hold it from the top
        const stickyTop = () => Math.max(0, (window.innerHeight - board.offsetHeight) / 2);

        // Scroll needed per pixel of sideways pan: more than 1:1 so each card takes a real swipe (user asked)
        const EFFORT = 2.5;
        // The board holds still this long after it locks, so the first card is always seen before the pan
        const dwell = () => window.innerHeight * 0.35;
        // Rail = board height + dwell + scroll length of the pan, so the sticky board stays put for all of it
        const layout = () => {
          gsap.set(board, { position: "sticky", top: stickyTop() });
          gsap.set(rail, { height: board.offsetHeight + dwell() + distance() * EFFORT });
        };
        layout();
        ScrollTrigger.addEventListener("refreshInit", layout);

        const pan = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: rail,
            start: () => `top top+=${stickyTop() - dwell()}`,
            end: () => `+=${distance() * EFFORT}`,
            // Locked to the scroll position (no lag): a lagged scrub kept sliding after a fling stopped and read as rubber banding
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
          },
        });

        // Cards grow a little as they cross the middle of the screen
        cards.forEach((card) => {
          gsap
            .timeline({
              defaults: { ease: "none" },
              scrollTrigger: { trigger: card, containerAnimation: pan, start: "left right", end: "right left", scrub: true },
            })
            .fromTo(card, { scale: 0.92 }, { scale: 1 })
            .to(card, { scale: 0.92 });
        });

        return () => ScrollTrigger.removeEventListener("refreshInit", layout);
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <SectionFrame id="heads" topic="Heads" glyph="A2" color="purple" labelledBy="heads-title">
    <div ref={root} className="pt-14 pb-16 lg:px-12 lg:pt-20 lg:pb-24">
      <h2 id="heads-title" className="px-4 font-mono text-[clamp(2.5rem,7vw,7rem)] leading-[1.05] text-paper sm:px-8 lg:px-0">
        The <span className="bg-accent px-[0.15em] text-accent-ink">heads</span>
      </h2>
      <p className="mt-6 max-w-[46ch] px-4 text-lg leading-snug text-grey-300 sm:px-8 sm:text-xl lg:px-0">
        Working under the core team, the heads run our events, content, design, outreach and social media.
      </p>

      {/* Mobile: the rail is made tall and the board sticks inside it during the sideways pass */}
      <div data-board-rail className="mt-12">
      <div
        data-board
        className="relative overflow-hidden border-y border-grey-700 bg-black lg:h-[58rem] lg:border lg:[background-image:linear-gradient(to_right,var(--grey-800)_1px,transparent_1px),linear-gradient(to_bottom,var(--grey-800)_1px,transparent_1px)] lg:[background-size:48px_48px]"
      >
        <p className="absolute right-0 bottom-0 hidden h-12 items-center gap-2 border-t border-l border-grey-700 bg-black px-4 font-mono text-xs text-grey-300 lg:flex">
          Drag the cards around
        </p>
        <div
          data-team-progress
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-accent motion-reduce:hidden lg:hidden"
        />
        <ul
          data-track
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-8 [scrollbar-width:none] sm:px-8 lg:block lg:p-0"
          tabIndex={0}
          aria-label="Heads"
        >
          {heads.map((member, i) => (
            <li
              key={member.name}
              data-member
              data-cursor-drag
              className="w-[78vw] max-w-[19rem] shrink-0 snap-start lg:absolute lg:w-auto lg:max-w-none lg:cursor-grab lg:touch-none lg:active:cursor-grabbing"
              style={{ left: `calc(${CELL}px + (100% - 18rem - ${2 * CELL}px) * ${spots[i % spots.length].x})`, top: spots[i % spots.length].y * CELL }}
            >
              <MemberCard member={member} index={i} />
            </li>
          ))}
        </ul>
      </div>
      </div>
    </div>
    </SectionFrame>
  );
}
