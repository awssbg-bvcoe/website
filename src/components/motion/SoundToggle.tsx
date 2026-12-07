"use client";

import { useSyncExternalStore } from "react";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { setSound, sfx, soundOn, subscribeSound } from "@/lib/sound";

/** Speaker button: the one audio switch, sound effects and background music together (remembered in this browser). */
export function SoundToggle({ className = "" }: { className?: string }) {
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);
  return (
    <button
      type="button"
      aria-pressed={sound}
      aria-label="Sound"
      data-sfx="none"
      onClick={() => {
        setSound(!sound);
        if (!sound) sfx.power();
      }}
      className={`pressable relative grid h-12 w-12 place-items-center bg-grey-800 text-paper shadow-[4px_4px_0_0_var(--accent)] outline outline-1 outline-grey-700 hover:bg-grey-700 ${className}`}
    >
      <BrandIcon name="speaker" size={20} className={sound ? "text-accent" : "text-grey-300"} />
      {/* Muted: a diagonal bar through the speaker */}
      {!sound && <span aria-hidden="true" className="absolute h-[3px] w-8 rotate-45 bg-paper" />}
    </button>
  );
}
