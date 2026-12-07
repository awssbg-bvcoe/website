import type { CSSProperties } from "react";

/**
 * The 12 AWS Builder glyphs (official shapes from the Builder design tool, public/brand/builder/glyphs).
 * Four families, three steps each: A chain, B crescent, C node, D arc.
 */
export const GLYPHS = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3", "D1", "D2", "D3"] as const;
export type GlyphId = (typeof GLYPHS)[number];

/** The five Builder brights used for glyph tiles and labels */
export const BRIGHTS = ["orange", "pink", "purple", "blue", "green"] as const;
export type Bright = (typeof BRIGHTS)[number];
export const BRIGHT_HEX: Record<Bright, string> = {
  orange: "#ff6200",
  pink: "#ff4d8b",
  purple: "#b052ff",
  blue: "#0578ff",
  green: "#6ee750",
};

/** A glyph on its own, drawn in currentColor (CSS mask, so it takes any colour). */
export function Glyph({ id, className = "", style }: { id: GlyphId; className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      className={`glyph block ${className}`}
      style={{ "--glyph": `url("/brand/builder/glyphs/${id}.svg")`, ...style } as CSSProperties}
    />
  );
}

/**
 * A glyph tile: a square of a Builder bright with the glyph in black, as the brand uses them on the grid.
 * Size comes from the parent (width/height classes); the glyph fills the tile like the tool's tiles.
 */
export function GlyphTile({
  id,
  color,
  className = "",
  style,
}: {
  id: GlyphId;
  color: Bright | "white" | "black";
  className?: string;
  style?: CSSProperties;
}) {
  const bg = color === "white" ? "#ffffff" : color === "black" ? "#000000" : BRIGHT_HEX[color];
  return (
    <span aria-hidden="true" className={`relative block ${className}`} style={{ backgroundColor: bg, ...style }}>
      <Glyph id={id} className={`absolute inset-0 ${color === "black" ? "text-paper" : "text-black"}`} />
    </span>
  );
}
