"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Lockup } from "@/components/brand/Lockup";
import { AwsLogo } from "@/components/builder/AwsLogo";
import { BRIGHT_HEX, BRIGHTS, GLYPHS, GlyphTile, type Bright } from "@/components/builder/Glyph";
import { DotMatrix, GhostGlyph } from "@/components/builder/Texture";
import { GlyphMosaic } from "@/components/builder/GlyphMosaic";
import { Weave } from "@/components/builder/Weave";
import { BuilderCursor } from "@/components/motion/BuilderCursor";
import { SiteBling } from "@/components/motion/SiteBling";
import { PixelTrail } from "@/components/motion/PixelTrail";
import { SoundFx } from "@/components/motion/SoundFx";
import { Music } from "@/components/motion/Music";
import { SoundToggle } from "@/components/motion/SoundToggle";
import { site } from "@/content/site";
import { gsap, SCRAMBLE_CHARS, useGSAP } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

export type PageLinkCard = {
  id: number;
  href: string;
  title: string;
  description: string | null;
  featured: boolean;
  site: string;
  icon: string;
};

// Desktop: a stepped cluster beside the title (AWS logo and weave in its top row); phones: a band
const DESKTOP_MAP = ["..ttaw", ".ttttt", "tttt.t", "...ttt"];
const MOBILE_MAP = ["aw.ttt", "tttt.t"];

function SiteIcon({ src, letter, className = "" }: { src: string; letter: string; className?: string }) {
  const img = useRef<HTMLImageElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    // An image that failed before hydration never fires onError
    if (img.current?.complete && img.current.naturalWidth === 0) setOk(false);
  }, []);
  return (
    <span data-icon aria-hidden="true" className={`grid shrink-0 place-items-center bg-paper ${className}`}>
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={src} alt="" width={40} height={40} loading="lazy" decoding="async" onError={() => setOk(false)} className="size-[62%] object-contain" />
      ) : (
        <span className="font-mono text-xl text-black uppercase">{letter.replace(/[^a-z0-9]/gi, "").charAt(0) || "?"}</span>
      )}
    </span>
  );
}

const CARD_BRIGHTS = ["orange", "pink", "purple", "blue", "green"] as const;
const CARD_GLYPHS = ["C3", "A2", "D3", "B3", "C2", "A3", "D2", "B2"] as const;

function LinkCard({ link, index }: { link: PageLinkCard; index: number }) {
  const num = String(index + 1).padStart(2, "0");
  const bright = CARD_BRIGHTS[index % CARD_BRIGHTS.length];
  const ghost = CARD_GLYPHS[index % CARD_GLYPHS.length];
  if (link.featured) {
    return (
      <li data-card data-featured className="relative">
        <a
          href={link.href}
          data-hover
          className="group relative isolate flex items-center gap-4 overflow-hidden px-5 pt-8 pb-6 text-black outline outline-1 -outline-offset-1 outline-transparent transition-[outline-color] duration-200 hover:outline-paper sm:gap-5 sm:p-7 sm:pt-9"
          style={{ backgroundColor: BRIGHT_HEX[bright] }}
        >
          <DotMatrix tone="dark" className="opacity-35" />
          <GhostGlyph id={ghost} color="white" className="-right-[8%] -bottom-[60%] w-[45%] mix-blend-overlay" opacity={0.6} />
          <span className="absolute top-0 right-0 bg-black px-3 py-1.5 font-mono text-xs text-paper">Featured</span>
          <SiteIcon src={link.icon} letter={link.title} className="size-14 self-start outline outline-1 outline-black/15 sm:size-20 sm:self-center" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-xs text-black/80">
              <span data-num aria-hidden="true">{num}</span> / {link.site}
            </span>
            <span className="mt-1 block font-mono text-[1.6rem] leading-tight sm:text-3xl">{link.title}</span>
            {link.description && <span className="mt-2 block text-base leading-snug text-black/85">{link.description}</span>}
          </span>
          <span aria-hidden="true" className="hidden size-14 shrink-0 place-items-center bg-black font-mono text-xl text-paper transition-[transform,background-color,color] duration-200 ease-[steps(3)] group-hover:translate-x-1 group-hover:bg-accent group-hover:text-accent-ink sm:grid">
            →
          </span>
        </a>
      </li>
    );
  }
  return (
    <li data-card className="relative">
      <a
        href={link.href}
        data-hover
        className="group scan-hover relative isolate flex items-center gap-4 overflow-hidden bg-black p-4 outline outline-1 -outline-offset-1 outline-grey-700 transition-[background-color,outline-color] duration-200 hover:bg-grey-800 hover:outline-paper sm:gap-5 sm:p-5"
      >
        <DotMatrix />
        <GhostGlyph id={ghost} color={bright} className="right-[6%] -bottom-[90%] w-[38%]" opacity={0.2} />
        {/* A strip of the card's bright on its left edge, widening on hover */}
        <span aria-hidden="true" className="absolute inset-y-0 left-0 -z-10 w-1 transition-[width] duration-300 ease-[steps(4)] group-hover:w-3" style={{ backgroundColor: BRIGHT_HEX[bright] }} />
        <span data-num aria-hidden="true" className="hidden w-7 font-mono text-sm text-grey-500 sm:block">
          {num}
        </span>
        <span className="grid shrink-0 place-items-center p-1.5" style={{ backgroundColor: BRIGHT_HEX[bright] }}>
          <SiteIcon src={link.icon} letter={link.title} className="size-11 sm:size-12" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-lg leading-tight text-paper sm:text-xl">{link.title}</span>
          {link.description && <span className="mt-1 line-clamp-2 block text-sm leading-snug text-grey-300">{link.description}</span>}
          {link.site.toLowerCase() !== link.title.toLowerCase() && <span className="mt-1 block font-mono text-xs text-grey-500">{link.site}</span>}
        </span>
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center border border-grey-700 font-mono text-lg text-paper transition-[transform,background-color,color,border-color] duration-200 ease-[steps(3)] group-hover:translate-x-1 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink sm:size-12">
          →
        </span>
      </a>
    </li>
  );
}

const noopSubscribe = () => () => {};

/** Share card: a white Builder pass (AWS logo cell + weave band), the QR, and its actions. */
function QrPass({ qrSvg, pageUrl }: { qrSvg: string; pageUrl: string }) {
  const [copied, setCopied] = useState(false);
  // Native share sheet where the browser has one (phones); false during SSR
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      sfx.copied();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the URL is visible on the card */
    }
  };
  const share = () => navigator.share?.({ title: `${site.name} at BVCOE`, url: pageUrl }).catch(() => {});
  // Render the SVG onto a canvas at 1024px for a crisp PNG
  const download = () => {
    const img = new Image();
    const blob = new Blob([qrSvg], { type: "image/svg+xml" });
    const src = URL.createObjectURL(blob);
    img.onload = () => {
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 32, 32, size - 64, size - 64);
      URL.revokeObjectURL(src);
      const a = document.createElement("a");
      a.download = "awssbg-bvcoe-links-qr.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
      sfx.copied();
    };
    img.src = src;
  };

  const btn = "pressable flex h-11 items-center justify-center gap-2 px-4 font-mono text-sm";
  return (
    <section data-reveal aria-labelledby="qr-title" className="relative isolate overflow-hidden bg-purple text-black">
      <DotMatrix tone="dark" />
      <div className="flex h-14 items-stretch border-b border-black/15">
        <span className="grid aspect-square h-full place-items-center bg-black text-paper">
          <AwsLogo className="w-[62%]" label="AWS" />
        </span>
        <Weave className="h-full" />
        <h2 id="qr-title" className="flex flex-1 items-center px-4 font-mono text-sm">
          Share this page
        </h2>
        <span className="flex items-center bg-black px-3 font-mono text-xs text-paper">Scan me</span>
      </div>
      <div className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-5 px-5 pt-5 sm:grid-cols-[10rem_1fr]">
        <div
          className="relative bg-paper p-1.5 outline outline-1 outline-black [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          role="img"
          aria-label={`QR code for ${pageUrl}`}
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <p className="min-w-0 font-mono text-sm leading-snug">
          <span className="block break-all">{pageUrl.replace(/^https?:\/\//, "").replace(/\/links$/, "")}</span>
          <span className="block text-black/80">/links</span>
        </p>
      </div>
      {/* Perforation: notches cut into both edges with a dashed tear line */}
      <div aria-hidden="true" className="relative mt-5 h-6">
        <span className="absolute top-0 -left-3 size-6 bg-black" />
        <span className="absolute top-0 -right-3 size-6 bg-black" />
        <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-black/25" />
      </div>
      <div className="flex flex-wrap gap-2 p-5 pt-3">
        <button type="button" onClick={copy} className={`${btn} bg-black text-paper hover:bg-accent hover:text-accent-ink`}>
          {copied ? "Copied" : "Copy link"}
        </button>
        {canShare && (
          <button type="button" onClick={share} className={`${btn} border border-black hover:bg-black hover:text-paper`}>
            Share
          </button>
        )}
        <button type="button" onClick={download} className={`${btn} border border-black hover:bg-black hover:text-paper`}>
          Download QR
        </button>
        <span role="status" className="sr-only">
          {copied ? "Link copied" : ""}
        </span>
      </div>
    </section>
  );
}

/**
 * /links in the AWS Builder system: a hairline header band, a big mono "Links" title beside a live glyph
 * cluster (a band on phones), link cards as flat slides (featured white, the rest black and ruled),
 * a white Builder pass for the QR and outlined mono pills for the socials.
 */
export function LinksPage({ links, qrSvg, pageUrl }: { links: PageLinkCard[] | null; qrSvg: string; pageUrl: string }) {
  const root = useRef<HTMLElement>(null);
  const burstLayer = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const title = q("[data-title]")[0] as HTMLElement;
        gsap.set(title, { opacity: 0 });
        const intro = gsap.timeline({ defaults: { ease: "snap" } });
        intro
          .from(q("[data-kicker]"), { opacity: 0, y: 12, duration: 0.4 })
          .set(title, { opacity: 1 }, 0.1)
          .to(title, { duration: 0.8, scrambleText: { text: "Links", chars: SCRAMBLE_CHARS, speed: 0.6, revealDelay: 0.15 } }, 0.1)
          .from(q("[data-sub]"), { opacity: 0, y: 16, duration: 0.5 }, 0.4)
          .from(q("[data-card]"), { opacity: 0, y: 28, duration: 0.6, stagger: 0.06 }, 0.45)
          .from(q("[data-reveal]"), { opacity: 0, y: 28, duration: 0.6, stagger: 0.08 }, 0.6);

        // Pressing the title decodes it again
        const onTitle = () => {
          sfx.spin(0);
          gsap.to(title, { duration: 0.6, scrambleText: { text: "Links", chars: SCRAMBLE_CHARS, speed: 1 }, overwrite: true });
        };
        title.addEventListener("click", onTitle);
        return () => title.removeEventListener("click", onTitle);
      });

      // Fine pointers: a card's number scrambles on hover
      mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
        const offs = (q("[data-hover]") as HTMLElement[]).map((el) => {
          const num = el.querySelector<HTMLElement>("[data-num]");
          const enter = () => num && gsap.to(num, { duration: 0.4, scrambleText: { text: num.textContent!, chars: SCRAMBLE_CHARS, speed: 1 }, overwrite: true });
          el.addEventListener("pointerenter", enter);
          return () => el.removeEventListener("pointerenter", enter);
        });
        return () => offs.forEach((off) => off());
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  // Glyph-tile burst from the tap point on every card press (the link still navigates normally)
  const burst = (e: React.PointerEvent) => {
    if (!(e.target as HTMLElement).closest("[data-card] a") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = burstLayer.current;
    if (!layer) return;
    for (let i = 0; i < 12; i++) {
      const t = document.createElement("span");
      const color = BRIGHT_HEX[BRIGHTS[(Math.random() * BRIGHTS.length) | 0] as Bright];
      Object.assign(t.style, { position: "fixed", left: `${e.clientX - 10}px`, top: `${e.clientY - 10}px`, width: "20px", height: "20px", background: color });
      const g = document.createElement("span");
      g.className = "glyph absolute inset-0 text-black";
      g.style.setProperty("--glyph", `url("/brand/builder/glyphs/${GLYPHS[(Math.random() * GLYPHS.length) | 0]}.svg")`);
      t.appendChild(g);
      layer.appendChild(t);
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const d = 50 + Math.random() * 80;
      gsap.to(t, { x: Math.round((Math.cos(a) * d) / 8) * 8, y: Math.round((Math.sin(a) * d) / 8) * 8, opacity: 0, duration: 0.6, ease: "steps(6)", onComplete: () => t.remove() });
    }
  };

  const socials = [
    ...site.socials.map((s) => ({ label: s.label, href: s.href, external: true })),
    { label: "Email", href: `mailto:${site.contactEmail}`, external: false },
  ];

  return (
    <main ref={root} id="main" data-no-burst onPointerDown={burst} className="relative isolate min-h-[100dvh] overflow-x-clip bg-black text-paper">
      <header className="relative z-10 flex items-center justify-between gap-4 border-b border-grey-700 px-4 py-4 sm:px-8">
        <Link href="/" className="flex h-12 items-center text-paper">
          <Lockup compact textClassName="max-sm:sr-only" awsClassName="max-sm:hidden" />
          <span className="sr-only">Back to the main site</span>
        </Link>
        <Link href="/" className="pressable group flex h-11 items-center gap-2 border border-grey-500 px-4 font-mono text-sm text-paper hover:border-paper hover:bg-paper hover:text-black">
          Main site
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </Link>
      </header>

      {/* Title band: big mono title on the left, a live glyph cluster on the right (a band on phones) */}
      <section className="relative border-b border-grey-700 [--cell:calc((100vw-2rem)/6)] sm:[--cell:calc((100vw-4rem)/6)] lg:[--cell:clamp(3.5rem,5vw,5rem)]">
        <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-8 px-4 pt-12 pb-10 sm:px-8 lg:pt-16 lg:pb-14">
          <div>
            <p data-kicker className="font-mono text-xs tracking-[0.12em] text-paper uppercase sm:text-sm">
              AWS Student Builder Group · BVCOE
            </p>
            <h1 className="mt-5 font-mono text-[clamp(3.5rem,16vw,8rem)] leading-none text-paper">
              <span className="sr-only">AWS Student Builder Group at BVCOE: </span>
              <span data-title className="cursor-pointer select-none">
                Links
              </span>
            </h1>
            <p data-sub className="mt-6 max-w-[34ch] text-lg leading-snug text-grey-300 sm:text-xl">
              Every link from the <span className="bg-accent px-1 text-accent-ink">AWS Student Builder Group</span> at BVCOE. One tap away.
            </p>
          </div>
          <GlyphMosaic map={DESKTOP_MAP} seed={31} className="hidden shrink-0 lg:block" />
        </div>
        <GlyphMosaic map={MOBILE_MAP} seed={17} className="px-4 pb-8 sm:px-8 lg:hidden" />
      </section>

      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-10 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-14">
        {/* Left: QR and socials (sticky on desktop) */}
        <div className="hidden flex-col gap-8 lg:sticky lg:top-8 lg:col-span-5 lg:flex lg:self-start">
          <QrPass qrSvg={qrSvg} pageUrl={pageUrl} />
          <Socials items={socials} />
        </div>

        {/* Right: the links */}
        <div className="lg:col-span-7">
          {links === null ? (
            <p data-reveal className="flex items-center gap-4 p-5 text-grey-300 outline outline-1 outline-grey-700">
              <GlyphTile id="C1" color="orange" className="size-10 shrink-0" />
              The links are taking a breather. Try again in a moment.
            </p>
          ) : links.length === 0 ? (
            <p data-reveal className="flex items-center gap-4 p-5 text-grey-300 outline outline-1 outline-grey-700">
              <GlyphTile id="A1" color="green" className="size-10 shrink-0" />
              Links are on their way. Follow us below for now.
            </p>
          ) : (
            <ul aria-label="Links" className="flex flex-col gap-3 sm:gap-4">
              {links.map((link, i) => (
                <LinkCard key={link.id} link={link} index={i} />
              ))}
            </ul>
          )}

          <div className="mt-12 flex flex-col gap-8 lg:hidden">
            <QrPass qrSvg={qrSvg} pageUrl={pageUrl} />
            <Socials items={socials} />
          </div>
        </div>
      </div>

      {/* Extra room at the bottom right for the floating sound button */}
      <footer className="relative border-t border-grey-700 px-4 pt-6 pb-24 text-center font-mono text-sm text-grey-300 sm:px-8 sm:pb-6">
        Made with <span aria-hidden="true" className="text-accent">&lt;3</span>
        <span className="sr-only">love</span> by{" "}
        <a href={site.maker.href} target="_blank" rel="noreferrer" className="link-draw text-paper [--u-bottom:-2px] [--u-inset:0]">
          {site.maker.name}
        </a>
      </footer>

      <div ref={burstLayer} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50" />
      <PixelTrail />
      <BuilderCursor />
      <SiteBling />
      <SoundFx />
      <div className="fixed right-4 bottom-4 z-40 flex gap-3 sm:right-6 sm:bottom-6">
        <Music />
        <SoundToggle />
      </div>
    </main>
  );
}

function Socials({ items }: { items: { label: string; href: string; external: boolean }[] }) {
  return (
    <nav data-reveal aria-label="Follow us" className="flex flex-wrap gap-2">
      {items.map((s) => (
        <a
          key={s.label}
          href={s.href}
          {...(s.external ? { target: "_blank", rel: "noreferrer" } : {})}
          className="pressable inline-flex h-11 items-center gap-2 border border-grey-500 px-4 font-mono text-sm text-paper hover:border-paper hover:bg-paper hover:text-black"
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}
