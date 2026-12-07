import { BRIGHT_HEX, BRIGHTS, GLYPHS } from "@/components/builder/Glyph";
import { gsap } from "@/lib/gsap";

let layer: HTMLDivElement | null = null;
function getLayer() {
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:85;overflow:hidden";
  document.body.appendChild(layer);
  return layer;
}

/**
 * Throws a shower of small Builder glyph tiles from a viewport point. Moves are quantised to an 8px grid
 * and eased in hard steps, so the burst reads as tiles, not particles. No-op under reduced motion.
 */
export function burstTiles(x: number, y: number, count = 10, spread = 140) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const l = getLayer();
  for (let i = 0; i < count; i++) {
    const size = gsap.utils.random([12, 16, 20]);
    const t = document.createElement("span");
    t.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;background:${BRIGHT_HEX[gsap.utils.random(BRIGHTS as unknown as (typeof BRIGHTS)[number][])]}`;
    const g = document.createElement("span");
    g.className = "glyph absolute inset-0 text-black";
    g.style.setProperty("--glyph", `url("/brand/builder/glyphs/${gsap.utils.random(GLYPHS as unknown as string[])}.svg")`);
    t.appendChild(g);
    l.appendChild(t);
    const a = gsap.utils.random(0, Math.PI * 2);
    const d = gsap.utils.random(spread * 0.35, spread);
    gsap.to(t, {
      x: Math.round((Math.cos(a) * d) / 8) * 8,
      y: Math.round((Math.sin(a) * d + 30) / 8) * 8,
      rotate: gsap.utils.random([0, 90, 180, 270]),
      opacity: 0,
      duration: gsap.utils.random(0.55, 0.95),
      ease: "steps(7)",
      onComplete: () => t.remove(),
    });
  }
}
