import { BRIGHTS, GLYPHS, type Bright, type GlyphId } from "@/components/builder/Glyph";

/** Small seeded RNG (mulberry32), so server and client render the same pattern. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Tile = { glyph: GlyphId; color: Bright };

/**
 * Fill `count` tiles: no two neighbours in reading order share a colour or a glyph family,
 * like the Builder tool's glyph patterns.
 */
export function makeTiles(count: number, seed: number, cols = 8): Tile[] {
  const r = rng(seed);
  const out: Tile[] = [];
  for (let i = 0; i < count; i++) {
    const left = i % cols ? out[i - 1] : undefined;
    const up = out[i - cols];
    let t: Tile;
    let guard = 0;
    do {
      t = { glyph: GLYPHS[Math.floor(r() * GLYPHS.length)], color: BRIGHTS[Math.floor(r() * BRIGHTS.length)] };
      guard++;
    } while (
      guard < 30 &&
      ((left && (left.color === t.color || left.glyph[0] === t.glyph[0])) || (up && (up.color === t.color || up.glyph[0] === t.glyph[0])))
    );
    out.push(t);
  }
  return out;
}

/** Another glyph from a different family than `g` */
export function otherGlyph(g: GlyphId, r = Math.random) {
  const pool = GLYPHS.filter((x) => x[0] !== g[0]);
  return pool[Math.floor(r() * pool.length)];
}

/** Another bright than `c` */
export function otherBright(c: Bright, r = Math.random) {
  const pool = BRIGHTS.filter((x) => x !== c);
  return pool[Math.floor(r() * pool.length)];
}
