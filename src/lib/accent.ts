/**
 * Site accent colour. Mint by default, or the colour a visitor picked in the palette (`ThemePicker`,
 * remembered in localStorage). The core team section overrides it with the colour of the member on
 * stage (and the hidden square on the stage can keep that colour after the section). CSS follows
 * through the `--mint` variable (every `*-mint` utility reads it); canvases and three.js read
 * `getAccent()` per frame.
 */
export const DEFAULT_ACCENT = "#00e582";
export const ACCENT_EVENT = "sbg:accent";
/** Fired when the visitor picks a colour in the palette */
export const BASE_EVENT = "sbg:accent-base";
export const ACCENT_STORAGE_KEY = "sbg-accent";

/** The colours a visitor can pick: the kit's brand colours (contrast checked site-wide for each) */
export const PALETTE = [
  { name: "Mint", hex: "#00e582" },
  { name: "Purple", hex: "#ad5cff" },
  { name: "Amber", hex: "#ff9900" },
  { name: "Blue", hex: "#42b4ff" },
  { name: "Magenta", hex: "#ff57e9" },
  { name: "Paper", hex: "#f2f4f5" },
] as const;

const isPaletteColour = (hex: unknown): hex is string => PALETTE.some((c) => c.hex === hex);

/**
 * Inline script for the site layout: applies a saved colour before first paint (no mint flash).
 * Only accepts palette values.
 */
export const accentBootScript = `try{var a=localStorage.getItem("${ACCENT_STORAGE_KEY}");if(${JSON.stringify(PALETTE.map((c) => c.hex))}.indexOf(a)>0)document.documentElement.style.setProperty("--mint",a)}catch(e){}`;

let current = DEFAULT_ACCENT;
let base = DEFAULT_ACCENT;
let override: string | null = null;
let version = 0;
let booted = false;

export const getAccent = () => current;
export const getBaseAccent = () => base;
/** Bumps on every change, so frame loops can cheaply check whether to re-read the colour. */
export const accentVersion = () => version;

function boot() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (isPaletteColour(saved)) base = saved;
  } catch {}
  // The boot script may already have set `--mint`; make the JS state match it
  if (base !== current) {
    current = base;
    version += 1;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", base);
  }
}
// Read the saved colour as soon as this module loads in the browser, so canvases start in it
boot();

function apply() {
  const next = override ?? base;
  if (next === current) return;
  current = next;
  version += 1;
  const root = document.documentElement;
  if (next === DEFAULT_ACCENT) root.style.removeProperty("--mint");
  else root.style.setProperty("--mint", next);
  // Browser chrome / Discord embed colour follows too
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next);
  window.dispatchEvent(new CustomEvent(ACCENT_EVENT, { detail: next }));
}

/** Temporary override (core team section); `null` returns to the visitor's colour. */
export function setAccent(hex: string | null) {
  boot();
  override = hex;
  apply();
}

/** The visitor's own colour from the palette; saved for later visits. */
export function setBaseAccent(hex: string) {
  if (!isPaletteColour(hex)) return;
  boot();
  base = hex;
  try {
    if (hex === DEFAULT_ACCENT) localStorage.removeItem(ACCENT_STORAGE_KEY);
    else localStorage.setItem(ACCENT_STORAGE_KEY, hex);
  } catch {}
  apply();
  window.dispatchEvent(new CustomEvent(BASE_EVENT, { detail: hex }));
}

export function subscribeBaseAccent(cb: () => void) {
  window.addEventListener(BASE_EVENT, cb);
  return () => window.removeEventListener(BASE_EVENT, cb);
}
