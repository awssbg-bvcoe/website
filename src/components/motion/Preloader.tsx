"use client";

import { useRef } from "react";
import { AwsLogo } from "@/components/builder/AwsLogo";
import { GlyphTile } from "@/components/builder/Glyph";
import { Weave } from "@/components/builder/Weave";
import { gsap, PRELOADER_DONE, SCRAMBLE_CHARS, useGSAP } from "@/lib/gsap";
import { setSound, sfx } from "@/lib/sound";

function setPageInert(on: boolean) {
  document.querySelectorAll<HTMLElement>("body > :not(.preloader):not(script)").forEach((el) => {
    el.inert = on;
  });
}

/** Idempotent: safe to call from the timeline, cleanup and the fallback timer. */
function finishIntro() {
  setPageInert(false);
  if (document.documentElement.dataset.introDone === "1") return;
  document.documentElement.dataset.introDone = "1";
  try {
    sessionStorage.setItem("sbg-seen", "1");
  } catch {}
  window.dispatchEvent(new Event(PRELOADER_DONE));
}

/**
 * First-visit intro: scrambled wordmark, a counter that tracks font loading, then a "Press start"
 * gate, then a wipe upward. The gate exists for sound: browsers only allow audio after a real click
 * or key press, so the visitor's first press starts the sound with the intro (or "Enter without
 * sound" mutes it). Hidden by CSS on repeat visits in the session and under reduced motion.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const enter = useRef<(withSound: boolean) => void>(() => {});

  useGSAP(
    () => {
      const el = root.current;
      if (!el || getComputedStyle(el).display === "none") {
        finishIntro();
        return;
      }

      let alive = true;
      let entered = false;
      // Keep the page out of the tab order while the overlay covers it
      setPageInert(true);
      // Fonts stalled: skip ahead to the gate so the visitor can always get in
      const fallback = window.setTimeout(() => {
        if (tl.currentLabel() !== "exit" && tl.time() < tl.labels.gate) tl.seek("gate").play();
      }, 5000);
      const gate = el.querySelector<HTMLElement>("[data-gate]");
      const start = el.querySelector<HTMLButtonElement>("[data-start]");
      const counter = { v: 0 };
      let lastTenth = 0;
      const count = el.querySelector<HTMLElement>("[data-count]");
      const fontsReady = document.fonts?.ready ?? Promise.resolve();

      const tl = gsap.timeline({ paused: true });
      tl.from("[data-corner]", { scale: 0, duration: 0.4, stagger: { each: 0.09, from: "random" }, ease: "back.out(2.2)" })
        .from("[data-chip]", { scale: 0.85, opacity: 0, duration: 0.6, ease: "snap" }, "<0.1")
        .to(
          "[data-word]",
          {
            duration: 1.1,
            scrambleText: { text: "{original}", chars: SCRAMBLE_CHARS, speed: 0.6, revealDelay: 0.25 },
          },
          "<",
        )
        .to(
          counter,
          {
            v: 100,
            duration: 1.3,
            ease: "natural",
            onUpdate: () => {
              if (count) count.textContent = String(Math.round(counter.v)).padStart(3, "0");
              const tenth = Math.floor(counter.v / 10);
              if (tenth > lastTenth) {
                lastTenth = tenth;
                sfx.loadTick(tenth);
              }
            },
          },
          "<",
        )
        .addLabel("gate")
        .set(gate, { visibility: "visible" })
        .from("[data-gate] > *", { y: 12, opacity: 0, duration: 0.35, stagger: 0.08, ease: "steps(4)" })
        .add(() => start?.focus({ preventScroll: true }))
        // Wait here for "Press start" / "Enter without sound"
        .addPause()
        .addLabel("exit")
        .to(el, { clipPath: "inset(0 0 100% 0)", duration: 0.8, ease: "natural" }, "exit+=0.15")
        .add(() => {
          finishIntro();
        }, "exit+=0.45")
        .set(el, { display: "none" });

      fontsReady.then(() => {
        if (alive) tl.play();
      });

      enter.current = (withSound: boolean) => {
        if (entered) return;
        entered = true;
        if (gate) gate.style.pointerEvents = "none";
        setSound(withSound);
        if (withSound) sfx.boot();
        tl.play("exit");
      };

      return () => {
        alive = false;
        window.clearTimeout(fallback);
        finishIntro();
      };
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      className="preloader fixed inset-0 grid place-items-center bg-black"
      style={{ zIndex: "var(--z-preloader)", clipPath: "inset(0 0 0 0)" }}
      role="dialog"
      aria-modal="true"
      aria-label="AWS Student Builder Group"
    >
      <div className="flex flex-col items-center">
      {/* A small Builder cluster that builds in tile by tile, then the community label decodes */}
      <div aria-hidden="true" className="flex flex-col items-center [--t:clamp(3.25rem,13vw,5.25rem)] [@media(max-height:640px)]:[--t:3rem]">
        <div className="grid grid-cols-3">
          <span data-chip className="grid size-[var(--t)] place-items-center bg-black text-paper outline outline-1 -outline-offset-1 outline-grey-700">
            <AwsLogo className="w-[62%]" label="" />
          </span>
          <span data-chip className="block size-[var(--t)]">
            <Weave className="size-full" />
          </span>
          <span data-corner className="block size-[var(--t)]">
            <GlyphTile id="C3" color="orange" className="size-full" />
          </span>
          <span />
          <span data-corner className="block size-[var(--t)]">
            <GlyphTile id="A1" color="pink" className="size-full" />
          </span>
          <span data-corner className="block size-[var(--t)]">
            <GlyphTile id="D2" color="green" className="size-full" />
          </span>
          <span />
          <span />
          <span data-corner className="block size-[var(--t)]">
            <GlyphTile id="B3" color="blue" className="size-full" />
          </span>
        </div>
        <p data-word className="mt-8 font-mono text-sm text-paper sm:text-base">
          Student Builder Group
        </p>
      </div>

      {/* The gate: a real press here is what lets the site play sound */}
      <div data-gate className="mt-8 flex flex-col items-center gap-3" style={{ visibility: "hidden" }}>
        <button
          type="button"
          data-start
          onClick={() => enter.current(true)}
          className="pressable group flex h-14 items-center gap-3 bg-paper px-7 font-mono text-base text-black hover:bg-accent hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
        >
          <span aria-hidden="true" className="block h-3 w-3 bg-accent motion-safe:animate-[team-blink_1s_steps(1)_infinite] group-hover:bg-black" />
          Press start
        </button>
        <button
          type="button"
          onClick={() => enter.current(false)}
          className="link-draw min-h-11 px-2 font-mono text-sm text-grey-300 hover:text-paper"
        >
          Enter without sound
        </button>
      </div>
      </div>
      <p aria-hidden="true" className="absolute right-5 bottom-5 font-mono text-sm text-grey-300 tabular-nums sm:right-8 sm:bottom-8">
        <span data-count>000</span>
      </p>
    </div>
  );
}
