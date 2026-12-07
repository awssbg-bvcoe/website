import type { CSSProperties } from "react";
import { BRIGHT_HEX, type Bright, type GlyphId } from "@/components/builder/Glyph";

/** A dot-matrix texture (the Builder ASCII feel) filling its positioned parent. `tone`: dots on dark or on a bright. */
export function DotMatrix({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const dot = tone === "light" ? "rgb(255 255 255 / 0.16)" : "rgb(0 0 0 / 0.32)";
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 ${className}`}
      style={{ backgroundImage: `radial-gradient(circle, ${dot} 1.1px, transparent 1.6px)`, backgroundSize: tone === "light" ? "14px 14px" : "12px 12px" }}
    />
  );
}

/**
 * A giant faint glyph behind a card's content. It turns a quarter in hard steps when the nearest `.group`
 * is hovered. Place inside an `isolate overflow-hidden` parent.
 */
export function GhostGlyph({ id, color, className = "", opacity = 0.18 }: { id: GlyphId; color: Bright | "white"; className?: string; opacity?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`glyph pointer-events-none absolute -z-10 aspect-square transition-transform duration-500 ease-[steps(4)] group-hover:rotate-90 ${className}`}
      style={{ color: color === "white" ? "#ffffff" : BRIGHT_HEX[color], opacity, "--glyph": `url("/brand/builder/glyphs/${id}.svg")` } as CSSProperties}
    />
  );
}
