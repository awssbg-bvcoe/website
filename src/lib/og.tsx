import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** AWS Builder palette (from the Builder design tool) */
const C = {
  bg: "#000000",
  line: "#3a3a40",
  paper: "#FFFFFF",
  grey: "#A3A3AD",
  ink: "#000000",
  orange: "#FF6200",
  pink: "#FF4D8B",
  purple: "#B052FF",
  blue: "#0578FF",
  green: "#6EE750",
};

export type OgAccent = "green" | "orange" | "purple" | "blue" | "pink";

const BRIGHTS = [C.orange, C.pink, C.purple, C.blue, C.green];
const GLYPHS = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3", "D1", "D2", "D3"];

/** Layout cell: header band, gutter column and bottom band are one cell each (as in the Builder templates). */
const U = 90;
const W = OG_SIZE.width;
const H = OG_SIZE.height;

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

async function fonts() {
  const dir = join(process.cwd(), "src/assets/og");
  const [mono, sans] = await Promise.all([readFile(join(dir, "ember-modern-mono-400.ttf")), readFile(join(dir, "ember-modern-display-400.ttf"))]);
  return [
    { name: "Ember Modern Mono", data: mono, weight: 400 as const, style: "normal" as const },
    { name: "Ember Modern Display", data: sans, weight: 400 as const, style: "normal" as const },
  ];
}

/** Official Builder artwork: AWS logo (white wordmark, orange smile), the weave, and the 12 glyphs (black). */
async function art() {
  const dir = join(process.cwd(), "public/brand/builder");
  const [aws, weave, ...glyphs] = await Promise.all([
    readFile(join(dir, "aws-logo.svg"), "utf8"),
    readFile(join(dir, "weave.svg"), "utf8"),
    ...GLYPHS.map((g) => readFile(join(dir, "glyphs", `${g}.svg`), "utf8")),
  ]);
  return {
    aws: dataUri(aws.replaceAll("currentColor", C.paper)),
    weave: dataUri(weave),
    glyphs: glyphs.map((g) => dataUri(g.replace("<svg ", '<svg width="150" height="150" '))),
  };
}

/** Small stable hash so each card picks its own glyphs and colours (same text, same card). */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Shared Open Graph card in the AWS Builder system, after the Builder tool's LinkedIn "Event" and
 * "Headline and image" templates: black canvas; hairlines rule off a header band, a gutter column and
 * a bottom band; the kicker on a bright chip; an Ember Modern Mono headline; a cluster of glyph tiles
 * on the right (or the destination's logo on a white tile, for short links); and the sign-off band:
 * AWS logo, weave, "Student Builder Group" and the place.
 * `lines` are the headline rows (max 3, short). With exactly two rows the second sits on the accent chip.
 */
export async function renderOg({
  lines,
  kicker,
  accent = "orange",
  footer = "Student Builder Group",
  icon = null,
}: {
  lines: string[];
  kicker: string;
  accent?: OgAccent;
  footer?: string;
  /** Destination logo (PNG/JPEG/SVG data URI) shown on a white tile in place of the glyph cluster */
  icon?: string | null;
}) {
  const a = C[accent];
  const rows = lines.slice(0, 3);
  const longest = Math.max(...rows.map((l) => l.length));
  // Ember Modern Mono advance is about 0.6em; keep the longest row (plus the chip's 0.3em padding) inside ~600px
  const size = Math.min(86, Math.floor(600 / ((longest + 0.5) * 0.62)));
  const [fontData, { aws, weave, glyphs }] = await Promise.all([fonts(), art()]);

  // Pick glyphs and colours for this card (k * 2 steps through the five brights, so neighbours differ)
  const seed = hash(kicker + rows.join("|"));
  const pick = (k: number) => ({ g: glyphs[(seed + k * 7) % glyphs.length], c: BRIGHTS[((seed >>> 3) + k * 2) % BRIGHTS.length] });
  // Tile cells on the U grid, counted from the right edge (col 1 = rightmost) and from the header band (row 1)
  const cells: [number, number][] = icon
    ? [
        [1, 1],
        [5, 1],
        [1, 3],
        [2, 4],
        [4, 4],
      ]
    : [
        [1, 1],
        [2, 1],
        [3, 1],
        [1, 2],
        [2, 2],
        [3, 2],
        [4, 2],
        [1, 3],
        [2, 3],
        [1, 4],
        [3, 4],
      ];
  const tiles = cells.map(([col, row], k) => ({ x: W - col * U, y: row * U, ...pick(k) }));

  const hairline = { position: "absolute" as const, backgroundColor: C.line, display: "flex" };

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: C.bg, fontFamily: "Ember Modern Display", color: C.paper }}>
        {/* Hairlines: header band, bottom band, gutter column */}
        <div style={{ ...hairline, left: 0, top: U, width: W, height: 1 }} />
        <div style={{ ...hairline, left: 0, top: H - U, width: W, height: 1 }} />
        <div style={{ ...hairline, left: U, top: 0, width: 1, height: H - U }} />
        <div style={{ ...hairline, left: 2 * U, top: H - U, width: 1, height: U }} />

        {/* Header band: a glyph tile in the gutter cell, then the kicker chip */}
        <div style={{ position: "absolute", left: 0, top: 0, width: U, height: U, backgroundColor: a, display: "flex" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={glyphs[seed % glyphs.length]} alt="" width={U} height={U} />
        </div>
        <div style={{ position: "absolute", left: U + 40, top: 0, height: U, display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", backgroundColor: a, color: C.ink, padding: "10px 16px", fontFamily: "Ember Modern Mono", fontSize: 22 }}>{kicker}</div>
        </div>

        {/* Glyph cluster on the right */}
        {tiles.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: t.x, top: t.y, width: U, height: U, backgroundColor: t.c, display: "flex" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.g} alt="" width={U} height={U} />
          </div>
        ))}

        {icon && (
          /* Destination logo on a white tile, three cells square */
          <div
            style={{
              position: "absolute",
              left: W - 4 * U,
              top: U,
              width: 3 * U,
              height: 3 * U,
              backgroundColor: C.paper,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon} alt="" width={160} height={160} style={{ objectFit: "contain" }} />
          </div>
        )}

        {/* Headline */}
        <div
          style={{
            position: "absolute",
            left: U + 40,
            top: U,
            height: H - 2 * U,
            width: W - U - 40 - 5 * U,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            fontFamily: "Ember Modern Mono",
            fontSize: size,
            lineHeight: 1.15,
          }}
        >
          {rows.map((line, i) =>
            rows.length === 2 && i === 1 ? (
              <div key={i} style={{ display: "flex" }}>
                <div style={{ display: "flex", backgroundColor: a, color: C.ink, padding: "0 0.15em", whiteSpace: "nowrap" }}>{line}</div>
              </div>
            ) : (
              <div key={i} style={{ display: "flex", color: C.paper }}>
                {line}
              </div>
            ),
          )}
        </div>

        {/* Sign-off band: AWS logo cell, weave, label and place */}
        {/* The AWS logo gets a two-cell-wide slot so it reads at share-preview sizes */}
        <div style={{ position: "absolute", left: 0, top: H - U, width: 2 * U, height: U, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={aws} alt="AWS" width={112} height={67} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={weave} alt="" width={U} height={U} style={{ position: "absolute", left: 2 * U + 1, top: H - U + 1 }} />
        <div style={{ position: "absolute", left: 3 * U + 30, top: H - U, height: U, display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: "Ember Modern Mono" }}>
          <div style={{ display: "flex", fontSize: 38, lineHeight: 1.05, color: C.paper }}>{footer}</div>
          <div style={{ display: "flex", fontSize: 24, lineHeight: 1.1, color: C.grey, marginTop: 4 }}>BVCOE, New Delhi</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fontData },
  );
}
