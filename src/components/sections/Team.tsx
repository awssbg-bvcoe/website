"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { BASE_EVENT, setAccent } from "@/lib/accent";
import { scrollTarget } from "@/lib/scroll";
import { sfx } from "@/lib/sound";
import { burstTiles } from "@/lib/burst";
import { GlyphTile, type GlyphId } from "@/components/builder/Glyph";
import { SectionFrame } from "@/components/builder/SectionFrame";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { team, type TeamMember } from "@/content/team";
import { gsap, SCRAMBLE_CHARS, ScrollTrigger, useGSAP } from "@/lib/gsap";

const TONE_HEX: Record<TeamMember["tone"], string> = {
  green: "#6EE750",
  purple: "#B052FF",
  orange: "#FF6200",
  blue: "#0578FF",
  pink: "#FF4D8B",
  paper: "#FFFFFF",
};
// Each member's glyph (one per family step, so neighbours never repeat a shape)
const GLYPH_OF: GlyphId[] = ["C1", "A1", "B2", "D1", "C2", "A2"];

/** Scroll distance (in viewport heights) each member holds the stage; phones need a longer swipe per member */
const STEP_VH = 0.6;
const STEP_VH_MOBILE = 1;

const pad = (n: number) => String(n).padStart(2, "0");

function initials(name: string) {
  const parts = name.split(" ");
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Reduced motion as an external store (no setState inside an effect)
const RM = "(prefers-reduced-motion: reduce)";
const subscribeRM = (cb: () => void) => {
  const m = window.matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const getRM = () => window.matchMedia(RM).matches;
const getRMServer = () => false;

function Portrait({ member: head, sizes, priority = false }: { member: TeamMember; sizes: string; priority?: boolean }) {
  if (head.photo) {
    return <Image src={head.photo} alt={`Portrait of ${head.name}`} fill sizes={sizes} priority={priority} className="object-cover" draggable={false} />;
  }
  return (
    <div role="img" aria-label={`${head.name}, photo coming soon`} className="@container absolute inset-0 grid place-items-center bg-grey-800 text-paper">
      {/* Sized to its frame (container query), so it fits the small roster tile and the big stage alike */}
      <span aria-hidden="true" className="font-mono text-[34cqi] leading-none">
        {initials(head.name)}
      </span>
    </div>
  );
}

/**
 * Core team as an arcade character select: a roster of tiles (tabs) and a big stage for the picked member.
 * The section holds on screen (CSS sticky inside a tall rail, G21) and scrolling steps through every member,
 * so nobody can scroll past the team without seeing all six. Picking a tile scrolls to that member's step.
 */
export function Team() {
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  // True while the section is held (between the rail's start and end): the site takes the member's colour
  const [holding, setHolding] = useState(false);
  // Easter egg: the plain square on the stage keeps a member's colour for the rest of the site
  const [kept, setKept] = useState<string | null>(null);
  const reduced = useSyncExternalStore(subscribeRM, getRM, getRMServer);
  const firstSwitch = useRef(true);

  const head = team[active];
  const n = team.length;

  // Scroll to the middle of member i's step; the scroll position is the source of truth for `active`
  const pick = useCallback(
    (i: number, focus = false) => {
      setActive(i);
      if (focus) tabs.current[i]?.focus({ preventScroll: true });
      const st = trigger.current;
      if (st) scrollTarget(st.start + ((i + 0.5) / n) * (st.end - st.start), reduced);
    },
    [n, reduced],
  );

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    pick(Math.min(n - 1, Math.max(0, next)), true);
  };

  // Hold: the panel sticks while the rail scrolls by; each member owns an equal slice of that distance
  useGSAP(
    () => {
      const rail = root.current!.querySelector<HTMLElement>("[data-team-rail]")!;
      const panel = root.current!.querySelector<HTMLElement>("[data-team-panel]")!;
      const step = () => Math.max(320, window.innerHeight * (window.innerWidth < 1024 ? STEP_VH_MOBILE : STEP_VH));
      // Whole section (title + members) held: centred under the nav when it fits, else bottom-aligned
      // so the members are always fully visible (a negative top lets the title slide partly off on short screens)
      const navH = () => (window.innerWidth >= 1024 ? 96 : 80);
      const stickyTop = () => {
        const vh = window.innerHeight;
        const h = panel.offsetHeight;
        // 32px spare: a longer name (Aamir Ali Zaidi wraps) grows the panel after it was measured
        return h <= vh - navH() - 32 ? navH() + (vh - navH() - h) / 2 : vh - h - 32;
      };
      const layout = () => {
        panel.style.top = `${stickyTop()}px`;
        rail.style.height = `${panel.offsetHeight + n * step()}px`;
      };
      layout();
      ScrollTrigger.addEventListener("refreshInit", layout);
      trigger.current = ScrollTrigger.create({
        trigger: rail,
        start: () => `top top+=${stickyTop()}`,
        end: () => `+=${n * step()}`,
        invalidateOnRefresh: true,
        onToggle: (self) => setHolding(self.isActive),
        onUpdate: (self) => {
          const i = Math.min(n - 1, Math.floor(self.progress * n));
          setActive((a) => (a === i ? a : i));
        },
      });
      return () => {
        ScrollTrigger.removeEventListener("refreshInit", layout);
        trigger.current?.kill();
        trigger.current = null;
        rail.style.height = "";
        panel.style.top = "";
      };
    },
    { scope: root },
  );

  // Site theme: the member on stage while held; afterwards (above or below) the kept colour, else the visitor's palette colour (green by default)
  const tone = TONE_HEX[team[active].tone];
  useEffect(() => {
    setAccent(holding ? tone : kept);
  }, [holding, tone, kept]);
  useEffect(() => () => setAccent(null), []);
  // Picking a colour in the site palette replaces a kept member colour
  useEffect(() => {
    const drop = () => setKept(null);
    window.addEventListener(BASE_EVENT, drop);
    return () => window.removeEventListener(BASE_EVENT, drop);
  }, []);

  // Intro: roster tiles drop in from a spin, the stage lands from a tilt, corners snap on
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: root.current, start: "top 70%", once: true };
        gsap
          .timeline({ scrollTrigger: st })
          .fromTo(q("[data-team-title-row]"), { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.1, ease: "snap" })
          .fromTo(q("[data-team-stage]"), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "snap" }, "<0.15")
          .fromTo(q("[data-team-tile]"), { scale: 0 }, { scale: 1, duration: 0.45, stagger: { each: 0.06, from: "random" }, ease: "back.out(2)" }, "<0.1")
          .fromTo(q("[data-team-fade]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "snap" }, "<");
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Switch: tone flash, the portrait wipes up in hard steps, the name scrambles in, badge stamps on
  useGSAP(
    () => {
      if (firstSwitch.current) {
        firstSwitch.current = false;
        return;
      }
      sfx.select(active);
      // A burst of tiles out of the stage on every switch
      const stage = root.current?.querySelector<HTMLElement>("[data-team-stage]");
      if (stage && !reduced) {
        const b = stage.getBoundingClientRect();
        if (b.bottom > 0 && b.top < window.innerHeight) burstTiles(b.left + b.width * 0.25, b.top + b.height * 0.5, 12, 220);
      }
      if (reduced) return;
      const q = gsap.utils.selector(root);
      gsap
        .timeline({ defaults: { overwrite: "auto" } })
        .fromTo(q("[data-team-flash]"), { opacity: 0.9 }, { opacity: 0, duration: 0.35, ease: "steps(3)" })
        .fromTo(q("[data-team-stage]"), { x: -8 }, { x: 0, duration: 0.3, ease: "steps(3)" }, 0)
        .fromTo(q("[data-team-photo]"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "steps(8)" }, 0.05)
        .fromTo(q("[data-team-scan]"), { yPercent: 0 }, { yPercent: 200, duration: 0.6, ease: "steps(10)" }, 0.05)
        .to(q("[data-team-name]"), { duration: 0.7, scrambleText: { text: head.name, chars: SCRAMBLE_CHARS, speed: 0.7 } }, 0.05)
        .fromTo(q("[data-team-badge]"), { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "steps(6)" }, 0.2)
        .fromTo(q("[data-team-glyph]"), { rotate: -90, scale: 0.4 }, { rotate: 0, scale: 1, duration: 0.35, ease: "steps(4)" }, 0)
        .fromTo(q("[data-team-copy]"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "snap" }, 0.3)
        .fromTo(q("[data-team-ghost-num]"), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: "steps(5)" }, 0)
        .fromTo(q("[data-team-p1]"), { scale: 0 }, { scale: 1, duration: 0.3, ease: "steps(3)" }, 0);
    },
    { scope: root, dependencies: [active], revertOnUpdate: false },
  );

  return (
    <SectionFrame id="team" topic="Core team" glyph="C3" color="green" labelledBy="team-title" className="overflow-x-clip">
    <div ref={root} className="px-4 py-14 sm:px-8 lg:px-12 lg:py-20">
      {/* Rail: tall enough for one scroll step per member; the whole section (title + members) sticks inside it */}
      <div data-team-rail>
      <div data-team-panel className="sticky top-20 lg:top-24">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 lg:gap-y-6">
        <h2 id="team-title" className="font-mono text-[clamp(2.5rem,7vw,7rem)] leading-[1.05] text-paper">
          <span className="block overflow-hidden">
            <span data-team-title-row className="block">
              The core
            </span>
          </span>
          <span className="block overflow-hidden pb-[0.06em]">
            <span data-team-title-row className="block">
              <span className="bg-accent px-[0.15em] text-accent-ink">team</span>
            </span>
          </span>
        </h2>
        <p data-team-fade className="max-w-[34ch] text-lg leading-snug text-grey-300 sm:text-xl lg:mb-3">
          Six students running workshops, partnerships, design and operations for the group this term.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:gap-6 lg:mt-12 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Roster: pick a head (tabs) */}
        <div className="lg:order-2 lg:col-span-4">
          {/* Which member of how many: one block per member, lit up to the current one */}
          <div data-team-fade className="mb-3 flex items-center justify-between gap-4 font-mono text-sm text-paper sm:mb-4">
            <span>
              {pad(active + 1)} <span className="text-grey-300">/ {pad(n)}</span>
            </span>
            <span aria-hidden="true" className="flex gap-1">
              {team.map((m, i) => (
                <span
                  key={m.name}
                  className={`block h-3 w-5 outline outline-1 transition-colors duration-150 sm:w-7 ${i <= active ? "outline-transparent" : "bg-black outline-grey-700"}`}
                  style={i <= active ? { backgroundColor: TONE_HEX[head.tone] } : undefined}
                />
              ))}
            </span>
          </div>
          <div role="tablist" aria-label="Core team members" aria-orientation="vertical" className="grid grid-cols-6 gap-2 sm:gap-3 lg:grid-cols-1">
            {team.map((h, i) => {
              const selected = i === active;
              return (
                <button
                  key={h.name}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`team-tab-${i}`}
                  aria-selected={selected}
                  aria-controls="team-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => pick(i)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  data-team-tile
                  className={`group relative flex flex-col p-1 text-left outline outline-1 transition-[background-color,outline-color] duration-200 sm:p-1.5 lg:flex-row lg:items-center lg:gap-4 lg:p-2 ${
                    selected ? "bg-grey-800 outline-paper" : "bg-black outline-grey-700 hover:bg-grey-800 hover:outline-grey-500"
                  }`}
                >
                  <span className="relative block aspect-square w-full shrink-0 overflow-hidden lg:aspect-[4/3] lg:w-16">
                    <Portrait member={h} sizes="(min-width: 1024px) 4rem, 16vw" />
                    {!selected && <span aria-hidden="true" className="absolute inset-0 bg-black/45 transition-opacity group-hover:opacity-0" />}
                  </span>
                  {/* Phones show the photo only (the stage names the member); the name stays for screen readers */}
                  <span className="min-w-0 max-lg:sr-only">
                    <span className="block truncate font-mono text-base text-paper">{h.name}</span>
                    <span className="block truncate text-sm text-grey-300">{h.role}</span>
                  </span>
                  {selected && (
                    <span
                      data-team-p1
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 z-10 block h-3 w-3 motion-safe:animate-[team-blink_1s_steps(1)_infinite]"
                      style={{ backgroundColor: TONE_HEX[h.tone] }}
                    />
                  )}
                </button>
              );
            })}
          </div>

        </div>

        {/* Stage: the picked head, big */}
        <div className="lg:order-1 lg:col-span-8">
          <div
            data-team-stage
            id="team-panel"
            role="tabpanel"
            aria-labelledby={`team-tab-${active}`}
            className="relative isolate overflow-hidden bg-black outline outline-1 outline-grey-700"
          >
            {/* Stage header band, as on the deck's speaker slide */}
            <div className="flex h-12 items-stretch border-b border-grey-700 sm:h-14">
              <span data-team-glyph key={`g${active}`} className="block aspect-square h-full shrink-0">
                <GlyphTile id={GLYPH_OF[active % GLYPH_OF.length]} color={head.tone === "paper" ? "white" : head.tone} className="h-full w-full" />
              </span>
              <p className="flex flex-1 items-center border-l border-grey-700 px-4 font-mono text-xs text-grey-300 sm:text-sm">
                Player {pad(active + 1)} / {pad(team.length)}
              </p>
              {/* Live tile strip; the last cell leaves room for the easter-egg square */}
              <GlyphMosaic map={["ttt"]} seed={61} className="hidden border-l border-grey-700 [--cell:3.5rem] sm:block" />
              <span aria-hidden="true" className="block w-12 border-l border-grey-700" />
            </div>
            {/* Giant index number behind the stage */}
            <div aria-hidden="true" data-team-ghost className="pointer-events-none absolute -right-4 -bottom-10 -z-10 select-none sm:-bottom-16">
              {/* Drawn as CSS content: decorative, so it stays out of the accessibility tree and contrast checks */}
              <span data-team-ghost-num key={active} data-n={pad(active + 1)} className="block font-mono text-[clamp(9rem,30vw,22rem)] leading-none text-grey-800 after:content-[attr(data-n)]" />
            </div>

            <div className="grid sm:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] sm:items-stretch">
              {/* Portrait set in a panel of the member's colour with a dot-matrix texture */}
              <div className="relative isolate border-grey-700 p-2 sm:border-r sm:p-3" style={{ backgroundColor: TONE_HEX[head.tone] }}>
                <DotMatrix tone="dark" />
                <div key={active} data-team-photo data-cursor-view className="relative aspect-[16/10] overflow-hidden bg-grey-800 sm:aspect-[4/3] [@media(max-height:680px)]:aspect-[2/1] sm:[@media(max-height:680px)]:aspect-[16/10]">
                  <Portrait member={head} sizes="(min-width: 1024px) 34rem, (min-width: 640px) 48vw, 92vw" />
                  <span
                    aria-hidden="true"
                    data-team-scan
                    className="pointer-events-none absolute inset-x-0 -top-full h-full"
                    style={{ background: `linear-gradient(to bottom, transparent 0, ${TONE_HEX[head.tone]}8c 46%, transparent 54%)` }}
                  />
                </div>
              </div>

              {/* Details */}
              <div key={active} className="group relative isolate flex min-w-0 flex-col justify-center overflow-hidden p-4 sm:p-6 lg:p-8">
                <DotMatrix />
                <GhostGlyph id={GLYPH_OF[active % GLYPH_OF.length]} color={head.tone === "paper" ? "white" : head.tone} className="-top-[25%] -right-[30%] w-[85%]" opacity={0.16} />
                <p data-team-name className="font-mono text-[clamp(1.75rem,4.4vw,3.5rem)] leading-[1.05] text-paper">
                  {head.name}
                </p>
                <div className="mt-3 sm:mt-5">
                  <span data-team-badge className="inline-flex origin-left items-center px-3 py-2 font-mono text-xs text-black sm:text-sm" style={{ backgroundColor: TONE_HEX[head.tone] }}>
                    {head.role}
                  </span>
                </div>
                <p data-team-copy className="mt-4 max-w-[34ch] text-base leading-snug text-paper sm:mt-6 sm:text-xl">
                  {head.focus}
                </p>
              </div>
            </div>

            {/* Switch flash in the head's colour */}
            <div aria-hidden="true" data-team-flash className="pointer-events-none absolute inset-0 opacity-0" style={{ backgroundColor: TONE_HEX[head.tone] }} />

            {/* Easter egg: a plain square. Pressing it keeps this member's colour as the site theme after the section */}
            <button
              type="button"
              aria-pressed={kept === TONE_HEX[head.tone]}
              data-sfx="none"
              aria-label={`Keep ${head.name.split(" ")[0]}'s colour for the rest of the site`}
              onClick={(e) => {
                const hex = TONE_HEX[head.tone];
                setKept((k) => (k === hex ? null : hex));
                if (kept === hex) sfx.click();
                else sfx.power();
                if (!reduced) gsap.fromTo(e.currentTarget, { scale: 1.8, rotate: 45 }, { scale: 1, rotate: 0, duration: 0.35, ease: "steps(4)" });
              }}
              className="absolute top-3 right-3 z-10 grid h-6 w-6 place-items-center sm:top-4"
            >
              <span
                aria-hidden="true"
                className={`block h-3.5 w-3.5 outline outline-2 -outline-offset-2 transition-colors duration-150 ${kept === TONE_HEX[head.tone] ? "" : "outline-grey-500 hover:outline-paper"}`}
                style={kept === TONE_HEX[head.tone] ? { backgroundColor: TONE_HEX[head.tone], outlineColor: TONE_HEX[head.tone] } : undefined}
              />
            </button>
          </div>
        </div>
      </div>
      </div>
      </div>
    </div>
    </SectionFrame>
  );
}
