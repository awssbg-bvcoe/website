"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Lockup } from "@/components/brand/Lockup";
import { nav, site } from "@/content/site";
import { gsap, ScrollTrigger, useGSAP, whenIntroDone } from "@/lib/gsap";
import { sfx } from "@/lib/sound";

export function Nav() {
  const root = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstMenuLink = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    window.__lenis?.start();
    if (returnFocus) menuButton.current?.focus({ preventScroll: true });
  }, []);

  // Menu: hold the page still while open, Escape closes, focus goes to the first link
  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    firstMenuLink.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(root.current, { yPercent: -120 });
        return whenIntroDone(() =>
          gsap.to(root.current, {
            yPercent: 0,
            duration: 0.7,
            delay: 0.35,
            ease: "snap",
          }),
        );
      });

      // Logo gains a solid plate once the hero type is behind it; a stepped bar tracks page progress
      const logo = q("[data-nav-logo]")[0] as HTMLElement;
      const bar = q("[data-nav-progress]")[0] as HTMLElement;
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          logo.classList.toggle("is-plated", self.scroll() > 120);
          // 40 hard steps so the bar fills like pixels, not a smooth line
          gsap.set(bar, { scaleX: Math.round(self.progress * 40) / 40 });
        },
      });

      // A green block slides under the link of the section in view
      const links = q("[data-nav-link]") as HTMLElement[];
      const marker = q("[data-nav-marker]")[0] as HTMLElement;
      const moveTo = (link: HTMLElement | null) => {
        if (!link) {
          gsap.to(marker, { opacity: 0, duration: 0.2, overwrite: "auto" });
          links.forEach((l) => l.removeAttribute("aria-current"));
          return;
        }
        links.forEach((l) =>
          l === link
            ? l.setAttribute("aria-current", "true")
            : l.removeAttribute("aria-current"),
        );
        gsap.to(marker, {
          x: link.offsetLeft,
          width: link.offsetWidth,
          opacity: 1,
          duration: 0.35,
          ease: "snap",
          overwrite: "auto",
        });
      };
      // Recompute from whichever trigger is active, so a long jump can never leave a stale marker
      let current: HTMLElement | null | undefined;
      const sync = () => {
        const i = triggers.findIndex((t) => t.isActive);
        const next = i >= 0 ? links[i] : null;
        if (next !== current) {
          current = next;
          moveTo(next);
        }
      };
      const triggers: ScrollTrigger[] = links.map((link) =>
        ScrollTrigger.create({
          trigger: document.querySelector(link.getAttribute("href")!),
          start: "top 55%",
          end: "bottom 55%",
          // The nav mounts before the pinned sections; measure after their pin spacers exist
          refreshPriority: -1,
          onToggle: () => gsap.delayedCall(0, sync),
        }),
      );

      return () => {
        triggers.forEach((t) => t.kill());
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <>
      <header
        ref={root}
        className="fixed inset-x-0 top-0 flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-5"
        style={{ zIndex: "var(--z-nav)" }}
      >
        <span
          data-nav-progress
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-accent"
        />
        <a
          href="#top"
          data-nav-logo
          className="group flex h-12 items-center px-0 text-paper transition-[background-color,padding,box-shadow] duration-300 ease-out [&.is-plated]:bg-black [&.is-plated]:px-3 [&.is-plated]:shadow-[inset_0_0_0_1px_var(--grey-700)]"
        >
          <Lockup
            compact
            textClassName="max-sm:sr-only"
            awsClassName="max-sm:hidden"
            collegeClassName="max-[359px]:hidden sm:max-lg:hidden"
          />
        </a>

        <nav
          aria-label="Primary"
          className="relative flex h-12 items-stretch border border-grey-700 bg-black p-1"
        >
          {/* Below md the section links live in the full-screen menu; Join stays in the bar */}
          <button
            ref={menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            data-sfx="none"
            onClick={() => {
              if (open) {
                sfx.close();
                close();
              } else {
                sfx.open();
                setOpen(true);
              }
            }}
            className="pressable relative flex items-center gap-2 px-3 font-mono text-sm text-paper hover:bg-grey-800 md:hidden"
          >
            <span aria-hidden="true" className="grid gap-[3px]">
              <span
                className={`block h-[2px] w-4 bg-current transition-transform duration-200 ${open ? "translate-y-[6px] rotate-45" : ""}`}
              />
              <span
                className={`block h-[2px] w-4 bg-current transition-opacity duration-200 ${open ? "opacity-0" : ""}`}
              />
              <span
                className={`block h-[2px] w-4 bg-current transition-transform duration-200 ${open ? "-translate-y-[6px] -rotate-45" : ""}`}
              />
            </span>
            {open ? "Close" : "Menu"}
          </button>
          <span
            data-nav-marker
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-0 w-0 bg-paper opacity-0"
          />
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-nav-link
              className="nav-link pressable relative hidden items-center px-2.5 font-mono text-sm text-paper transition-colors aria-[current]:text-black md:flex lg:px-4"
            >
              {item.label}
            </a>
          ))}
          {/* The link-in-bio page (its own route, so it takes no part in the section marker) */}
          <a
            href="/links"
            className="nav-link pressable relative hidden items-center gap-1.5 px-2.5 font-mono text-sm text-paper md:flex lg:px-4"
          >
            Links
            <span aria-hidden="true" className="text-[0.7em] text-grey-300">↗</span>
          </a>
          <a
            href={site.joinUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => open && close(false)}
            className="pressable relative ml-1 flex items-center gap-2 bg-paper px-3 font-mono text-sm text-black transition-[transform,background-color] hover:bg-accent sm:px-4"
          >
            Join
            <span aria-hidden="true">→</span>
          </a>
        </nav>
      </header>

      {/* Full-screen menu (sibling of the header: the header animates its transform, which would trap a fixed child) */}
      <div
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        inert={!open}
        data-open={open}
        className="site-menu fixed inset-0 flex flex-col justify-end bg-black px-4 pt-24 pb-10 sm:px-8 md:hidden"
        style={{ zIndex: "calc(var(--z-nav) - 1)" }}
      >
        <ul className="flex flex-col gap-2">
          {nav.map((item, i) => (
            <li key={item.href} className="overflow-hidden">
              <a
                ref={i === 0 ? firstMenuLink : undefined}
                href={item.href}
                onClick={() => close(false)}
                className="menu-link flex items-center justify-between border-b border-grey-700 py-3 font-mono text-[clamp(2.25rem,11vw,4rem)] leading-none text-paper hover:text-accent focus-visible:text-accent"
                style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
              >
                {item.label}
                <span aria-hidden="true" className="text-[0.5em]">→</span>
              </a>
            </li>
          ))}
          <li className="overflow-hidden">
            <a
              href="/links"
              onClick={() => close(false)}
              className="menu-link flex items-center justify-between border-b border-grey-700 py-3 font-mono text-[clamp(2.25rem,11vw,4rem)] leading-none text-paper hover:text-accent focus-visible:text-accent"
              style={{ transitionDelay: open ? `${120 + nav.length * 60}ms` : "0ms" }}
            >
              Links
              <span aria-hidden="true" className="text-[0.5em]">↗</span>
            </a>
          </li>
        </ul>
        <p className="mt-10 font-mono text-sm text-grey-300">
          Student Builder Group · BVCOE, New Delhi
        </p>
      </div>

      <style>{`
      .site-menu { clip-path: inset(0 0 100% 0); visibility: hidden; transition: clip-path 420ms steps(8), visibility 0s linear 420ms; }
      .site-menu[data-open="true"] { clip-path: inset(0 0 0 0); visibility: visible; transition: clip-path 420ms steps(8), visibility 0s; }
      .menu-link { transform: translateY(105%); transition: transform 500ms cubic-bezier(0.23, 1, 0.32, 1), color 150ms ease; }
      .site-menu[data-open="true"] .menu-link { transform: translateY(0); }
      @media (prefers-reduced-motion: reduce) {
        .site-menu, .site-menu[data-open="true"], .menu-link { transition: none; }
      }
    `}</style>
    </>
  );
}
