"use client";

import { useEffect, useSyncExternalStore } from "react";
import { mountMusic, musicOn, setMusic, subscribeMusic } from "@/lib/music";
import { soundOn, subscribeSound } from "@/lib/sound";

/**
 * "BGM" button: background music on/off (remembered in this browser). Mounting it also runs the
 * music on this page. With the speaker (sound effects) off, the music is silent too.
 */
export function MusicToggle() {
  const music = useSyncExternalStore(subscribeMusic, musicOn, () => true);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);
  useEffect(() => mountMusic(), []);
  const on = music && sound;
  return (
    <button
      type="button"
      aria-pressed={music}
      aria-label="Background music"
      title={sound ? undefined : "Turn sound on to hear the music"}
      data-sfx="none"
      onClick={() => setMusic(!music)}
      className="pressable relative grid h-12 w-12 place-items-center bg-grey-800 font-mono text-xs font-bold tracking-tight shadow-[4px_4px_0_0_var(--mint)] outline outline-1 outline-grey-700 hover:bg-grey-700"
    >
      <span aria-hidden="true" className={on ? "text-mint" : "text-grey-300 line-through decoration-2"}>
        BGM
      </span>
    </button>
  );
}
