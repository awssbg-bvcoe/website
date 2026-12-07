import type { ReactNode } from "react";
import { GlyphTile, type Bright, type GlyphId } from "@/components/builder/Glyph";

/**
 * The deck-slide frame every home section uses (from the Builder Talk deck templates): a hairline
 * header band with a glyph tile in the gutter cell and the section topic in mono, then the content
 * to the right of a gutter column ruled by a vertical hairline. Phones drop the gutter column.
 */
export function SectionFrame({
  id,
  topic,
  glyph,
  color,
  labelledBy,
  aside,
  children,
  className = "",
  bodyClassName = "",
}: {
  id: string;
  topic: string;
  glyph: GlyphId;
  color: Bright;
  labelledBy?: string;
  /** Right side of the header band (a label chip, a counter) */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`relative border-t border-grey-700 ${className}`}>
      <div className="flex h-14 items-stretch border-b border-grey-700 lg:h-16">
        <GlyphTile id={glyph} color={color} className="aspect-square h-full shrink-0" />
        <p className="flex flex-1 items-center border-l border-grey-700 px-4 font-mono text-sm text-paper sm:px-6 lg:px-8">{topic}</p>
        {aside && <div className="flex items-center border-l border-grey-700 px-4 sm:px-6">{aside}</div>}
      </div>
      <div className={`relative lg:ml-16 lg:border-l lg:border-grey-700 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
