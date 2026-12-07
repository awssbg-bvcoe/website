"use client";

import { useRef } from "react";
import { BrandIcon } from "@/components/brand/BrandIcon";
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
      tl.from("[data-corner]", { scale: 0.6, opacity: 0, duration: 0.5, stagger: 0.05, ease: "snap" })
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
      className="preloader fixed inset-0 grid place-items-center bg-grey-850"
      style={{ zIndex: "var(--z-preloader)", clipPath: "inset(0 0 0 0)" }}
      role="dialog"
      aria-modal="true"
      aria-label="AWS Student Builder Group"
    >
      <div className="flex flex-col items-center">
      <div aria-hidden="true" className="relative grid aspect-square w-[min(68vw,22rem)] place-items-center [@media(max-height:640px)]:w-[min(56vw,15rem)]">
        {(["top-0 left-0", "top-0 right-0 rotate-90", "bottom-0 right-0 rotate-180", "bottom-0 left-0 -rotate-90"] as const).map(
          (pos) => (
            <span key={pos} data-corner className={`absolute ${pos} block size-6`}>
              <span className="absolute top-0 left-0 h-2 w-6 bg-accent" />
              <span className="absolute top-0 left-0 h-6 w-2 bg-accent" />
            </span>
          ),
        )}
        <div className="flex flex-col items-center gap-6 text-center">
          <span data-chip>
            <BrandIcon name="chip" size={72} className="text-accent" />
          </span>
          <p data-word className="font-mono text-sm font-bold tracking-tight text-paper sm:text-base">
            AWS Student Builder Group
          </p>
        </div>
      </div>

      {/* The gate: a real press here is what lets the site play sound */}
      <div data-gate className="mt-8 flex flex-col items-center gap-3" style={{ visibility: "hidden" }}>
        <button
          type="button"
          data-start
          onClick={() => enter.current(true)}
          className="pressable group flex h-14 items-center gap-3 bg-accent px-7 font-mono text-lg font-bold tracking-tight text-accent-ink uppercase shadow-[6px_6px_0_0_#FFFFFF] hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
        >
          <span aria-hidden="true" className="block h-3 w-3 bg-accent-ink motion-safe:animate-[team-blink_1s_steps(1)_infinite]" />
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
