"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          setDone(false);
        }
      }}
      className="pressable inline-flex h-11 items-center gap-2 border border-grey-500 px-3 font-mono text-xs text-paper hover:border-paper hover:bg-paper hover:text-black"
      aria-label={`${label} ${text}`}
    >
      <span aria-live="polite">{done ? "Copied" : label}</span>
    </button>
  );
}
