"use client";

import { useRef, type CSSProperties } from "react";
import { AwsLogo } from "@/components/builder/AwsLogo";
import { BRIGHT_HEX, BRIGHTS, GLYPHS, type Bright, type GlyphId } from "@/components/builder/Glyph";
import { Weave } from "@/components/builder/Weave";
import { gsap, ScrollTrigger, useGSAP, whenIntroDone } from "@/lib/gsap";
import { makeTiles, otherBright, otherGlyph } from "@/lib/glyph-pattern";
import { sfx } from "@/lib/sound";

/**
 * A cluster of Builder glyph tiles on the grid, as on the Builder design tool's home.
 * `map` rows use: `t` tile, `a` AWS logo cell, `w` weave cell, `.` empty.
 * Motion: tiles pop in once the intro is done, single tiles turn over now and then, a fine pointer
 * flips the tile it touches, and the Pattern / Colours / Glyphs buttons reshuffle like the tool's.
 */
export function GlyphMosaic({
  map,
  seed = 7,
  className = "",
  controls = true,
  drift = false,
  style,
}: {
  map: string[];
  seed?: number;
  className?: string;
  controls?: boolean;
  /** Columns drift upward at different speeds while the hero scrolls away (desktop) */
  drift?: boolean;
  style?: CSSProperties;
}) {
  const root = useRef<HTMLDivElement>(null);
  const cols = Math.max(...map.map((r) => r.length));
  const cells = map.flatMap((row, y) => row.padEnd(cols, ".").split("").map((c, x) => ({ c, x, y })));
  const tiles = makeTiles(cells.filter((c) => c.c === "t").length, seed, cols);
  let ti = 0;

  const ops = useRef<{ pattern(): void; colours(): void; glyphs(): void }>({ pattern() {}, colours() {}, glyphs() {} });

  useGSAP(
    () => {
      const el = root.current!;
      const faces = gsap.utils.toArray<HTMLElement>("[data-face]", el);
      const state = faces.map((f) => ({ glyph: f.dataset.glyph as GlyphId, color: f.dataset.color as Bright }));
      const paint = (i: number) => {
        const f = faces[i];
        f.style.backgroundColor = BRIGHT_HEX[state[i].color];
        (f.firstElementChild as HTMLElement).style.setProperty("--glyph", `url("/brand/builder/glyphs/${state[i].glyph}.svg")`);
      };
      // Card-like turn: squash to an edge, swap, open again in hard steps
      const turn = (i: number, change: () => void, delay = 0) =>
        gsap
          .timeline({ delay })
          .to(faces[i], { scaleX: 0, duration: 0.12, ease: "steps(3)" })
          .add(() => {
            change();
            paint(i);
          })
          .to(faces[i], { scaleX: 1, duration: 0.16, ease: "steps(4)" });

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const pops = gsap.utils.toArray<HTMLElement>("[data-pop]", el);
        gsap.set(pops, { scale: 0 });
        let idle: gsap.core.Tween | null = null;
        const loop = () => {
          const i = Math.floor(Math.random() * faces.length);
          turn(i, () => {
            if (Math.random() < 0.5) state[i].glyph = otherGlyph(state[i].glyph);
            else state[i].color = otherBright(state[i].color);
          });
          idle = gsap.delayedCall(gsap.utils.random(0.9, 2), loop);
        };
        const release = whenIntroDone(() => {
          gsap.to(pops, {
            scale: 1,
            duration: 0.42,
            ease: "back.out(2.2)",
            stagger: { each: 0.035, from: "random" },
            onComplete: () => void (idle = gsap.delayedCall(1.4, loop)),
          });
        });

        if (drift) {
          // Desktop: columns slide up at different speeds as the hero leaves
          mm.add("(min-width: 1024px)", () => {
            const byCol = gsap.utils.toArray<HTMLElement>("[data-col]", el);
            byCol.forEach((c) => {
              const x = Number(c.dataset.col);
              gsap.to(c, { yPercent: -(40 + ((x * 37) % 5) * 45), ease: "none", scrollTrigger: { trigger: el, start: "top top+=96", end: "bottom top", scrub: true } });
            });
          });
        }

        return () => {
          release();
          idle?.kill();
        };
      });

      // Fine pointer: the tile under the pointer flips
      const hot = new WeakSet<HTMLElement>();
      const onEnter = (e: Event) => {
        const f = e.currentTarget as HTMLElement;
        const i = faces.indexOf(f);
        if (i < 0 || hot.has(f) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        hot.add(f);
        sfx.hover();
        turn(i, () => {
          state[i].color = otherBright(state[i].color);
          state[i].glyph = otherGlyph(state[i].glyph);
        }).then(() => void setTimeout(() => hot.delete(f), 250));
      };
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (fine) faces.forEach((f) => f.addEventListener("pointerenter", onEnter));

      const all = (change: (i: number) => void) => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const order = gsap.utils.shuffle(faces.map((_, i) => i));
        order.forEach((i, k) => {
          if (reduce) {
            change(i);
            paint(i);
          } else turn(i, () => change(i), k * 0.02);
        });
      };
      ops.current = {
        pattern: () => {
          const fresh = gsap.utils.shuffle(state.map((s) => ({ ...s })));
          all((i) => (state[i] = fresh[i]));
        },
        colours: () => all((i) => (state[i].color = BRIGHTS[Math.floor(Math.random() * BRIGHTS.length)])),
        glyphs: () => all((i) => (state[i].glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)])),
      };

      return () => {
        faces.forEach((f) => f.removeEventListener("pointerenter", onEnter));
        mm.revert();
        ScrollTrigger.refresh();
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className} style={style}>
      <div aria-hidden="true" className="grid" style={{ gridTemplateColumns: `repeat(${cols}, var(--cell))`, gridAutoRows: "var(--cell)" }}>
        {cells.map(({ c, x, y }) => {
          const key = `${x}-${y}`;
          const pos = { gridColumn: x + 1, gridRow: y + 1 };
          if (c === "t") {
            const t = tiles[ti++];
            return (
              <div key={key} data-col={x} style={pos}>
                <div data-pop className="h-full w-full">
                  <span
                    data-face
                    data-cursor="Flip"
                    data-glyph={t.glyph}
                    data-color={t.color}
                    className="relative block h-full w-full"
                    style={{ backgroundColor: BRIGHT_HEX[t.color] }}
                  >
                    <span className="glyph absolute inset-0 text-black" style={{ "--glyph": `url("/brand/builder/glyphs/${t.glyph}.svg")` } as CSSProperties} />
                  </span>
                </div>
              </div>
            );
          }
          if (c === "a")
            return (
              <div key={key} data-col={x} style={pos}>
                <div data-pop className="grid h-full w-full place-items-center bg-black text-paper">
                  <AwsLogo className="w-[62%]" label="" />
                </div>
              </div>
            );
          if (c === "w")
            return (
              <div key={key} data-col={x} style={pos}>
                <div data-pop className="h-full w-full">
                  <Weave className="h-full w-full" />
                </div>
              </div>
            );
          return null;
        })}
      </div>
      {controls && (
        <div className="mt-4 flex justify-end gap-2" data-sfx="none">
          {(
            [
              ["Pattern", "pattern", 0],
              ["Colours", "colours", 2],
              ["Glyphs", "glyphs", 4],
            ] as const
          ).map(([label, op, note]) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                sfx.palette(note);
                ops.current[op]();
              }}
              className="pressable h-10 border border-grey-500 px-3 font-mono text-xs text-paper hover:border-paper"
              aria-label={`Shuffle the glyph ${label.toLowerCase()}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
