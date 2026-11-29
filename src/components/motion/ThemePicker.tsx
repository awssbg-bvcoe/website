"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { DEFAULT_ACCENT, getBaseAccent, PALETTE, setBaseAccent, subscribeBaseAccent } from "@/lib/accent";
import { setSound, sfx, soundOn, subscribeSound } from "@/lib/sound";

/** Floating controls, bottom-right: sound on/off and the site colour palette (both remembered in this browser). */
export function ThemePicker() {
  const [open, setOpen] = useState(false);
  const base = useSyncExternalStore(subscribeBaseAccent, getBaseAccent, () => DEFAULT_ACCENT);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Escape or a click outside closes it
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        sfx.close();
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      data-sfx="none"
      className="fixed right-4 bottom-4 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6"
      style={{ zIndex: "var(--z-nav)" }}
    >
      <div
        id={panelId}
        role="group"
        aria-label="Site colour"
        inert={!open}
        data-open={open}
        className="theme-panel bg-grey-800 p-3 shadow-[6px_6px_0_0_var(--mint)] outline outline-1 outline-grey-700"
      >
        <p className="mb-2 font-mono text-xs font-bold tracking-wide text-paper uppercase">Site colour</p>
        <ul className="grid grid-cols-3 gap-2">
          {PALETTE.map((c, i) => {
            const on = c.hex === base;
            return (
              <li key={c.hex}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setBaseAccent(c.hex);
                    sfx.palette(i);
                  }}
                  className="pressable flex w-16 flex-col items-center gap-1 p-1 font-mono text-[0.7rem] text-grey-300 hover:text-paper aria-pressed:text-paper"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-9 w-9 outline-offset-2 ${on ? "outline outline-2 outline-paper" : ""}`}
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex gap-3">
      <button
        type="button"
        aria-pressed={sound}
        aria-label="Sound effects"
        onClick={() => {
          setSound(!sound);
          if (!sound) sfx.power();
        }}
        className="pressable relative grid h-12 w-12 place-items-center bg-grey-800 text-paper shadow-[4px_4px_0_0_var(--mint)] outline outline-1 outline-grey-700 hover:bg-grey-700"
      >
        <BrandIcon name="speaker" size={20} className={sound ? "text-mint" : "text-grey-300"} />
        {/* Muted: a diagonal bar through the speaker */}
        {!sound && <span aria-hidden="true" className="absolute h-[3px] w-8 rotate-45 bg-paper" />}
      </button>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Site colour"
        onClick={() => {
          if (open) sfx.close();
          else sfx.open();
          setOpen(!open);
        }}
        className="pressable group grid h-12 w-12 place-items-center bg-grey-800 shadow-[4px_4px_0_0_var(--mint)] outline outline-1 outline-grey-700 hover:bg-grey-700"
      >
        {/* 2x2 pixel palette: the current colour plus three others */}
        <span aria-hidden="true" className="grid grid-cols-2 gap-[3px] transition-transform duration-300 group-hover:rotate-90">
          <span className="block h-2.5 w-2.5 bg-mint" />
          {PALETTE.filter((c) => c.hex !== base && c.name !== "Paper")
            .slice(0, 3)
            .map((c) => (
              <span key={c.hex} className="block h-2.5 w-2.5" style={{ backgroundColor: c.hex }} />
            ))}
        </span>
      </button>
      </div>

      <style>{`
        .theme-panel { clip-path: inset(100% 0 0 0); visibility: hidden; transition: clip-path 280ms steps(6), visibility 0s linear 280ms; }
        .theme-panel[data-open="true"] { clip-path: inset(0 -12px -12px 0); visibility: visible; transition: clip-path 280ms steps(6), visibility 0s; }
        @media (prefers-reduced-motion: reduce) { .theme-panel, .theme-panel[data-open="true"] { transition: none; } }
      `}</style>
    </div>
  );
}
