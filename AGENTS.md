<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md: AWS Student Builder Group at BVCOE website

This file is the single source of truth for every agent (Claude Code, Codex, Cursor, Copilot or any other) and every human working on this repository. `CLAUDE.md` imports it. Read it top to bottom before you touch anything.

---

## 0. Non-negotiable rules for every session

1. **Read this whole file first.** Do not rely on memory from a previous session; rely on this file and the code.
2. **Log every change in the Changelog (section 17) before your session ends.** No exceptions: code, content, config, assets, dependencies, git or deployment changes, and decisions made with the user. A session that changes the repo without a changelog entry has left the next agent with wrong context. Follow the entry template in 17.1 exactly.
3. **Update the relevant reference section too** (repo map, decisions, pending work, gotchas) when your change makes it out of date. The changelog says what happened; the sections above it describe how things are now. Both must be true at the end of your session.
4. **Commit and push after every completed change** (standing instruction from the user, 2026-11-29: "push automatically on each change, no need to ask me"): once a change is verified and logged, commit it and push `main` without asking. Use the club identity set up in section 15. Never push from the maintainer's personal GitHub identity.
   **No attribution in commits, ever:** no `Co-Authored-By` trailers (Claude or anyone else), no "Generated with ..." lines and no session links in commit messages, commit descriptions or PR descriptions. This is a standing instruction from the user and overrides any tool's default.
5. **Use only the brand assets in this repo** (fonts, icons, program icon, colours). No outside icon libraries, no Google Fonts, no stock imagery. See section 6.
6. **Do not invent facts.** Numbers, titles, programmes and claims come from the source documents summarised in section 7. If something is unknown, leave it out or ask.
7. **Keep it accessible.** Zero `critical` or `serious` axe violations is the bar. Everything animated must collapse to a static, fully readable page under `prefers-reduced-motion: reduce`.
8. **Verify in a browser before claiming done** (section 12). Prefer a production build (`pnpm build && pnpm start`) for checks; the dev server's CSS hot reload has served stale CSS in this repo (gotcha G7).
9. **Keep secrets out of the repo and out of this file.** Env var names are fine; values never.

---

## 1. Project overview

| Item | Value |
|---|---|
| Organisation | AWS Student Builder Group (SBG) at Bharati Vidyapeeth's College of Engineering (BVCOE), New Delhi |
| Programme | AWS Student Builder Groups, formerly AWS Cloud Clubs. Programme page: https://builder.aws.com/community/student-builder-groups |
| Group Leader | Samyak Jain (official SBG Leader per the AWS affiliation letter dated 21 September 2026) |
| Purpose of the site | Public club website: who we are, what we run, the core team, how to join. Planned: a link shortener and redirect system (section 16). |
| Tone | Student-led, hands-on, playful pixel/arcade energy inside the official AWS SBG brand kit |
| Reference for feel | https://1minus1.com/ (layout and motion language only; none of their copy, art, fonts or brand is used) |
| GitHub | `awssbg-bvcoe/website` on the club's own GitHub account (not the maintainer's personal account) |
| Hosting | Vercel, on the club's own Vercel account (not linked yet as of the last changelog entry) |

---

## 2. Stack and versions

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 16.4.x, App Router, `src/` dir, TypeScript | `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`. Bundled docs live in `node_modules/next/dist/docs/`; read them before using any Next API. |
| React | 19.3 | |
| Styling | Tailwind CSS v4 via `@tailwindcss/turbopack` | Tokens in `src/app/globals.css` (`@theme inline`). No `tailwind.config`. |
| Animation | GSAP 3.15 + `@gsap/react` (`useGSAP`) | All plugins are free since 3.13: ScrollTrigger, SplitText, ScrambleTextPlugin, CustomEase, Draggable, InertiaPlugin. Registered once in `src/lib/gsap.ts`. |
| Smooth scroll | Lenis 1.3 | Driven by the GSAP ticker (`autoRaf: false`). |
| OG images | `next/og` `ImageResponse` | Shared renderer in `src/lib/og.tsx`. |
| Package manager | pnpm 12 | `pnpm-workspace.yaml` has `allowBuilds` with `sharp: false`. |
| Node | 24 LTS is Vercel's default; local dev ran on Node 26 | |

Do not add Motion (framer-motion), three.js/R3F, icon libraries, UI kits or font services without the user's approval and a changelog entry (three.js was removed with the 2026-12-07 rebrand).

---

## 3. Commands

```bash
pnpm install              # install
pnpm dev                  # dev server (Turbopack). Port 3000 by default; use --port to change
pnpm build                # production build (also type-checks)
pnpm start --port 3101    # serve the production build for verification
pnpm lint                 # ESLint (eslint-config-next). Must be clean.
npx tsc --noEmit          # types. `LayoutProps` errors before the first build are expected (generated types)
```

Stopping servers safely: do **not** use `pkill -f next-server` or `pkill -f "next start"` from a shell whose command line contains that same text; it kills the shell itself (exit 144). Kill by port instead:

```bash
for p in $(ss -ltnp | grep -E ":3101 " | grep -o "pid=[0-9]*" | cut -d= -f2); do kill $p; done
```

---

## 4. Repository map

```
AGENTS.md                      this file (single source of truth + changelog)
CLAUDE.md                      imports AGENTS.md for Claude Code
next.config.ts                 cacheComponents, partialPrefetching, Tailwind turbopack loader
public/brand/builder/glyphs/*.svg  the 12 AWS Builder glyphs (A1..D3), official shapes from the Builder design tool
public/brand/builder/weave.svg     the Builder weave mark; aws-logo.svg, aws-block.svg, aws-block-orange.svg: the tool's AWS logo variants
public/brand/icons/*.svg       11 old SBG kit icons (white set; only the speaker is still used)
public/brand/mark/chip.svg     program icon (the "chip"), white
public/icons/*.png             192, 512 and maskable 512 PNG icons for the manifest (the weave from src/app/icon.svg; maskable: the weave at 60% on black for the safe zone)
public/brand/mark/aws.svg      AWS logo (smile), vector from the official SBG presentation template (ppt/media/image9.svg)
public/brand/mark/bvp.png      Bharati Vidyapeeth crest (full colour, 375x180, trimmed, metadata stripped), from ~/projects/optica-website/public/college-logo.png
db/migrations/*.sql            plain SQL migrations (001 links/clicks/sessions, 002 /links page columns), applied in name order by scripts/migrate.mjs (`pnpm db:migrate`)
scripts/migrate.mjs            migration runner (Neon Pool over WebSocket, one transaction per file, schema_migrations table)
src/proxy.ts                   short links: people get a rewrite to /warp/{slug} (countdown page), bots/HEAD/?direct get a 307; click recording via waitUntil; cookie gate for /admin
src/app/
  layout.tsx                   root: fonts (next/font/local), metadata, skip link
  (site)/layout.tsx            public site only: accent boot script, SmoothScroll, PixelTrail, ThemePicker, SoundFx (admin, 404, /links and warp skip them)
  (site)/page.tsx              Nav + main(Hero, About, Programs, Team, Heads, Advisor, Join, Partner) + Footer
  admin/                       links admin: layout (noindex), page (dashboard), login/, links/[id]/ (stats, QR, edit, delete), actions.ts (server actions)
  api/auth/github|callback|logout   hand-written GitHub OAuth (state cookie, allowlist, DB sessions)
  api/admin/qr/[slug]          SVG QR download (admin only)
  globals.css                  tokens, z-index scale, Lenis CSS, custom classes in @layer components
  links/page.tsx               public link-in-bio page (cached via getPageLinks, tag links-page); links/opengraph-image.tsx + twitter-image.tsx
  warp/[slug]/page.tsx         short-link countdown page (noindex; looks the link up again, 404s if inactive)
  warp/[slug]/opengraph-image.tsx + twitter-image.tsx   per-short-link share card (title, destination name, logo)
  og/game/route.tsx            share card for the 404 game (not-found pages cannot use the file convention)
  warp/[slug]/icon/route.ts    destination icon for that link only (not an open proxy); sandboxed CSP, CDN-cached, ?v=<hash of destination>
  not-found.tsx                404 page with the Packet run game (also reached via /press-start)
  opengraph-image.tsx          home OG image (uses src/lib/og.tsx)
  twitter-image.tsx            re-exports opengraph-image
  icon.svg                     favicon: the Builder weave (copy of public/brand/builder/weave.svg)
  apple-icon.png               180px home-screen icon (the weave, rendered from icon.svg with rsvg-convert)
  robots.ts / sitemap.ts       robots.txt (blocks /admin, /api/; blocks everything on non-production Vercel deploys) and image sitemap
  manifest.ts                  web app manifest (icons in public/icons/)
  llms.txt/route.ts            plain-text summary for AI search, built from site.ts/team.ts
  fonts/builder/*.woff2        Ember Modern Mono (headlines) and Ember Modern Display (body), from the Builder tool
  fonts/*.woff2                subset Amazon Ember Display 300/500/700/800 (`font-ui`); old Ember Mono files kept unused
src/assets/og/*.ttf            TTF subsets for Satori (OG images cannot use woff2)
src/content/
  site.ts                      site constants, nav, programs, stats, BrandIconName type, joinUrl, socials
  team.ts                      core team (`team`), heads (`heads`, `tbd` for unfilled roles) and faculty advisor data (photo and links optional)
src/lib/
  db.ts                        lazy Neon HTTP query function (`sql()`), server-only; `fetchOptions: { cache: "no-store" }` (G22)
  site-origin.ts               request origin from headers (works on previews and custom domains)
  auth/constants.ts            cookie names (kept separate so the proxy stays light)
  auth/session.ts              allowlist, create/verify/end/revoke sessions (SHA-256 token hashes in admin_sessions)
  links/validate.ts            SLUG_RE, RESERVED, parseLinkInput, deviceClass, referrerHost
  links/destination.ts         describeDestination(url): friendly name (Google Forms, WhatsApp group, AWS Builder Center...) + pinned Google product icons; urlVersion()
  links/share.ts               shareInfo(slug) (live links only), accentFor(name), wrapLines()
  links/icon.ts                findOgIcon() (PNG/JPEG/SVG data URI for Satori, WebP/ICO fall back to Google's PNG); findIcon(): pinned icon > icons the page declares (best apple-touch-icon/SVG/sized) > /apple-touch-icon.png > Google favicon service; all server-side, private hosts never fetched, 6h per-instance memo
  links/repo.ts                link queries, 30s per-instance lookup cache, stats queries
  burst.ts                     burstTiles(x, y, count, spread): a shower of small glyph tiles from a viewport point (fixed layer, 8px-quantised moves, `steps(7)`)
  glyph-pattern.ts             seeded RNG, makeTiles (no neighbours share colour or glyph family), otherGlyph, otherBright
  gsap.ts                      plugin registration, custom eases, SCRAMBLE_CHARS, PRELOADER_DONE event, whenIntroDone(), reducedMotion()
  sound.ts                     interface sounds synthesised with Web Audio (no files; soft glassy/tactile set through a small generated room reverb and a compressor): `sfx.hover/click/select/power/palette/open/close/grab/drop/whoosh/swoosh/loadTick/boot/heroIn/coin/fail/start`, `setSound`, `soundOn`; plays only after a user gesture and while on (localStorage `sbg-sound`="off" mutes)
  music.ts                     background music: generative 8-bit loop (84 BPM, Am F C G; triangle bass, 25% pulse arpeggio and melody, soft kick/hat), lookahead scheduler, `mountMusic` (no own on/off: follows the speaker)
  accent.ts                    site accent: PALETTE, getAccent(), accentVersion(), setAccent(hex|null) (temporary override, core team), setBaseAccent(hex) (visitor's palette pick, localStorage `sbg-accent`), accentBootScript (applies the saved colour before paint); sets `--mint` on <html> + theme-color meta, fires `sbg:accent` / `sbg:accent-base`
  seo.ts                       isNonProductionDeploy, abs(), indexableImages, homeJsonLd() (schema.org Organization + WebSite), jsonLdScript()
  og.tsx                       renderOg({ lines, kicker, accent, footer }) shared OG card
src/components/
  admin/                       LinkForm (useActionState, per-field errors), CopyButton, DeleteButton, AdminHeader, ClicksChart + Breakdown
  brand/BrandIcon.tsx          renders kit icons as CSS masks (inherit currentColor); holds aspect ratios
  brand/Lockup.tsx             chip + mono wordmark lockup, then divider + AWS logo, then divider + college crest; iconClassName, awsClassName, collegeClassName, textClassName props
  motion/SmoothScroll.tsx      Lenis + ScrollTrigger sync; holds scroll until intro is done
  motion/PixelTrail.tsx        global accent pixel cursor trail (desktop fine pointer only)
  builder/Glyph.tsx            Glyph, GlyphTile, GLYPHS, BRIGHTS, BRIGHT_HEX
  builder/GlyphMosaic.tsx      glyph-tile clusters from a text map (pop in, turn, hover flip, Pattern/Colours/Glyphs shuffle)
  builder/SectionFrame.tsx     the deck-slide frame of every home section (header band + gutter column); animated: rule draws, tile spins in and keeps turning, topic decodes
  builder/AsciiField.tsx       hero background: live ASCII field (waves + a morphing glyph drawn in characters + pointer ripples; `energy` ref)
  builder/Texture.tsx          DotMatrix (dot texture, light or dark) and GhostGlyph (giant faint glyph that turns on `.group` hover)
  builder/TileWipe.tsx         full-width band of glyph tiles between sections, popped and flipped by scroll
  motion/SiteBling.tsx         grid spotlight (fine pointers), glyph-tile burst on every press, magnetic `[data-magnet]` buttons
  motion/BuilderCursor.tsx     desktop cursor: default reticle, lock-on, drag, glyph, view, text, hide
  builder/Weave.tsx, AwsLogo.tsx  the weave mark and the AWS logo (inline SVG)
  motion/ThemePicker.tsx       floating controls (bottom-right): sound on/off and the site colour palette
  motion/SoundToggle.tsx       speaker on/off button (used by ThemePicker and /links); master switch for effects and music
  motion/Music.tsx             no UI; mounting it runs the background music on that page (home and /links)
  motion/SoundFx.tsx           page-wide interface sounds by event delegation (hover tick, press blip; `data-sfx="none"` opts out)
  about/LedMatrix.tsx          dot-matrix ticker (5x7 font, white dots) with pointer painting in the accent
  programs/ProgramVisual.tsx   per-program animated panels (request flow, CLF-C02 domains, career ladder, S3 lab terminal)
  sections/Nav.tsx             fixed nav, logo plate after 120px scroll
  sections/Hero.tsx            hero: kicker, decoding mono headline, buttons, glyph mosaic (desktop right, phone band)
  sections/About.tsx           statement + chips + three numbers + dot-matrix strip
  sections/Programs.tsx        sticky stacking cards
  sections/Team.tsx            core team as an arcade character select held on scroll (sticky rail): scrolling steps through all six before the section releases
  sections/Heads.tsx           heads: draggable board (desktop), sticky sideways pass (mobile), the mechanics the core team used before 2026-11-26
  sections/Advisor.tsx         faculty advisor: tilted portrait + stamp, scrambled name, role, bio, credential tiles
  sections/Join.tsx            "Build with us" + join card
  sections/Partner.tsx         sponsorship/collaboration: "Partner with us", white Builder partner pass (stats, barcode, mailto), 2x2 hairline grid of ways to work together
  sections/Footer.tsx          black closing slide: lockup band + glyph strip, marquee, link pills, legal line, 404 game link
  links/LinksPage.tsx          /links UI: decoding "Links" title + glyph cluster, featured (white) + regular (hairline) cards with destination icons, white QR pass (copy, share, PNG download), socials
  warp/WarpRedirect.tsx        5s pixel hyperspace warp (canvas) + HUD, then location.replace
  game/PacketGame.tsx          canvas snake-style game with keyboard, swipe and d-pad
```

---

## 5. Page structure and section contracts

Order on `/`: Nav (fixed) > Hero (`#top`) > About (`#about`) > Programs (`#programs`) > Team (`#team`) > Heads (`#heads`, not in the nav) > Advisor (`#advisor`, not in the nav) > Join (`#join`) > Partner (`#partner`, in the nav and linked from the footer) > Footer.

| Section | Layout family | Key behaviour | Content source |
|---|---|---|---|
| Hero | Builder tool home: kicker + headline + buttons left, glyph mosaic right | See 9.4 | `site.ts`, hard-coded headline from the brand banner ("Learn. Build. Deploy. Scale.") |
| About | Deck "Statement" + "Three numbers" in a SectionFrame | Headline lines decode in, "AWS." on an accent chip wipes in, three label chips (who can join), a hairline grid of the three real numbers counting up in steps, the dot-matrix ticker strip, a 3-tile corner cluster; body words brighten on scroll | `stats` in `site.ts` |
| Programs | Sticky stack of deck slides | Cards stick at the top (CSS sticky, G21), rise flat as they arrive, the covered card scales to 0.92 under a black shade layer. Each card (made richer 2026-12-07, user: "these cards look a little too plain now"): header band (glyph tile, label, a live 3-tile `GlyphMosaic` strip from `sm`, "0X / 04"); left: faint dot matrix, a giant ghost of the card's glyph in its bright turning with scroll, mono title that decodes as the card arrives, tags popping in (first as a bright chip), body; right: a panel in the card's bright with a black dot-matrix texture and the program visual in a black window that drops in | `programs` in `site.ts` (`glyph`, `color`) |
| Team | Arcade character select held on scroll, in a SectionFrame | Title "The core team" ("team" on the accent chip, which takes the member's colour while held). **Nobody can scroll past without seeing all six** (user, 2026-11-26): `[data-team-panel]` holds the whole section and is CSS `sticky` inside `[data-team-rail]`; on every `refreshInit` its `top` centres it below the nav (96px from `lg`, 80px below) when it fits with 32px spare, otherwise `viewport - height - 32`, and the rail is panel height + 6 x step (step = `max(320px, 0.6 x viewport height)` from 1024px, a full viewport height below); a ScrollTrigger maps progress to the member (`floor(progress x 6)`), releasing after Aamir. Counter "0X / 06" with six blocks lit in the member's colour; roster of six tiles (`role="tablist"`, roving tabindex, arrows/Home/End; photo-only squares on phones with the name `sr-only`, rows with name and role on `lg`), picked tile outlined white with a blinking square in the member's colour; stage (`role="tabpanel"`): header band (member's glyph tile turning in + "Player 0X / 06" + the easter-egg square), ruled portrait (16:10 phones, 2:1 under 680px tall), mono name, role chip in the member's colour, focus line, ghost index number (CSS `content`, decorative). **Site theme**: while held the site accent is the member's colour; **easter egg**: the outlined square keeps that colour after the section (`aria-pressed`, label "Keep {first name}'s colour for the rest of the site"; in memory only). Picking a tile scrolls to that member's step (`scrollTarget`). Switching: colour flash, portrait wipes up in `steps(8)` with a scanline in the member's colour, name scrambles, role chip wipes in, glyph turns, the 8-bit pickup sound. Reduced motion: same hold and stepping, no switch animations | `team` in `team.ts` |
| Heads | Draggable board / mobile sticky horizontal pan, in a SectionFrame | Title "The heads". Cards are small slides (glyph tile + role band, ruled portrait, mono name, focus). Desktop: a 48px hairline-grid board (`lg:h-[58rem]`), five cards placed by share of the free width, Draggable with inertia and bounds, drags snap to whole cells, grab/drop sounds. Mobile (<1024px): board sticks and vertical scroll pans through every card (see 9.5), cards scale 0.92 > 1 > 0.92 as they cross. Reduced motion on mobile: native horizontal scroll-snap, focusable | `heads` in `team.ts` |
| Advisor | Deck "Speaker" layout in a SectionFrame | Ruled 4:5 portrait wiping up in `steps(10)` with a white "Faculty Advisor" chip and a 3-tile glyph cluster on its corner; label h2, decoding mono name, title, role, role detail, bio; credentials as a hairline row of three cells with glyph tiles; after the intro a white outline walks across the credentials and each glyph turns a quarter. Reduced motion: static | `advisor` in `team.ts` |
| Join | Deck "Call to action" in a SectionFrame | Title "Build / with us" fills from a grey outline to solid white in 16 steps as it scrolls through; perks as hairline rows with glyph tiles; white CTA card (glyph cluster on its corner, black "Join the group →"); hovering or pressing the CTA throws a burst of small glyph tiles | `site.joinUrl` |
| Partner | Title + white Builder pass + hairline 2x2 grid, in a SectionFrame | Title chars rise in random order; the pass (AWS logo cell + weave + "Partner pass" band, real stats row, perforation, barcode with an accent scan line, black "Write to us →", the address scrambling on hover, LinkedIn fallback) rises in; ways to work together as a hairline 2x2 grid with glyph tiles turning on hover. Reduced motion: static | `site.contactEmail`, `partnerWays`, `stats` |
| Footer | Black closing slide | Band with Back to top, the lockup and a 5-tile glyph strip; GSAP marquee "Learn. Build. Deploy. Scale." (velocity-driven, letters step up into the accent on hover); white email button and outlined mono pills (Partner with us, AWS Builder Center, Instagram, LinkedIn); legal line, "Made with <3 by Samyak Jain", the 404 game link; extra bottom/right padding for the floating buttons | `site.programUrl`, `site.socials`, `site.maker` |

Each layout family appears once on the page. Do not add a marquee-style element besides the footer's without the user asking.

---

## 6. Brand system

**Since 2026-12-07 the site uses the AWS Builder design system** (the 2026 Builder community identity), taken from the official AWS Builder design tool (`awsbuildercommunitydesign.manyone.com`, password-protected; the password is never written in this repo, its commits or logs). The older AWS SBG kit (`~/Downloads/01- Creative Assets _ Fonts, Icons, Etc.`: mint, Grey 850, the pixel "chip", Ember Mono bold) is retired except for the kit icons still used by `BrandIcon` (sound button, a few admin/game spots). Copies of everything in use live in this repo.

What the tool showed (reviewed 2026-12-07 across 69 formats / 17 channels / 60 templates, including the 20-layout Talk deck): a pure black canvas; a modular square grid made visible only as grey hairlines that divide header bands, gutter columns and cells; headlines in Ember Modern Mono at its one regular weight; body in Ember Modern Display; an orange accent; glyph tiles (black glyph on a bright square) clustered on grid cells, often in staircases; the weave mark beside the AWS logo; community labels ("Student Builder Group") and white or bright label chips with black mono text; photos in ruled cells; an ASCII dot-matrix subject; no shadows, tilts or rounded corners.

### 6.1 Colours (tokens in `globals.css`)

| Token / utility | Hex | Use |
|---|---|---|
| `grey-850` | `#000000` | Canvas (jet black) |
| `grey-800` | `#141418` | Raised surfaces, hover fills |
| `grey-700` | `#3a3a40` | Hairlines (section rules, outlines) |
| `grey-500` | `#5c5c66` | Secondary outlines, outline text |
| `grey-300` | `#a3a3ad` | Secondary text |
| `paper` | `#ffffff` | Text, white chips and buttons, white passes |
| `accent` / `accent-ink` | live, default `#ff6200` / `#000000` | The one live accent (`--accent` on `<html>`): highlighted words on chips, active states, the progress bar |
| `orange` `pink` `purple` `blue` `green` | `#ff6200` `#ff4d8b` `#b052ff` `#0578ff` `#6ee750` | Builder brights: glyph tiles, label chips, member colours |
| `*-deep` | `#a6360d` `#8f0a3e` `#580e98` `#013357` `#3b4400` | Deep tones (the weave mark) |

Live accent (`src/lib/accent.ts`): default orange; the visitor's palette pick (Orange, Pink, Purple, Blue, Green; `ThemePicker`, localStorage `sbg-accent`, applied before paint) is the base; the core team section overrides it with the member's colour while held, and the hidden square keeps one. Canvases read `getAccent()`. Text on any bright or on white is black; text on black is white or grey-300. All six accents were contrast-checked before the rebrand; the 2026-12-07 home page passes axe with the orange default.

### 6.2 Typography

| Role | Font | File | Tailwind |
|---|---|---|---|
| Headlines, labels, buttons, numbers | Ember Modern Mono (regular only) | `src/app/fonts/builder/EmberModernMono-Regular.woff2` | `font-mono` |
| Body | Ember Modern Display (regular only) | `src/app/fonts/builder/EmberModernDisplay-Regular.woff2` | `font-sans` (default) |
| Dense interface text (optional) | Amazon Ember Display 300/500/700/800 | `src/app/fonts/ember-display-*.woff2` | `font-ui` |

- The Builder faces ship one weight. `font-synthesis: none` is set on `body`, so `font-bold` never fakes bold; do not use bold or uppercase for headings: the brand's headings are regular-weight mono in sentence case.
- Headline sizes are set per section with `clamp()`; leading about 1.05 to 1.12; tracking 0 to -0.02em.
- Outline text (`.text-outline`) survives only in Join's outline-to-fill title.

### 6.3 Glyphs, logo, weave, icons

- **Glyphs** (`public/brand/builder/glyphs/{A1..D3}.svg`, official shapes from the tool, black on a 150 viewBox): four families, three steps each: A chain, B crescent, C node, D arc. Use `Glyph` (mask, takes `currentColor`) or `GlyphTile` (bright square + black glyph) from `src/components/builder/Glyph.tsx`; `BRIGHTS`/`BRIGHT_HEX`/`GLYPHS` live there. Clusters: `GlyphMosaic` (text map: `t` tile, `a` AWS logo cell, `w` weave cell, `.` empty). Neighbouring tiles never share a colour or a glyph family (`makeTiles` in `src/lib/glyph-pattern.ts`, seeded so server and client match).
- **AWS logo** (`AwsLogo`, inline SVG from the tool's `primary` logo: wordmark in `currentColor`, smile orange `#FF6200`; `mono` makes the smile currentColor too). Official artwork: never redraw or recolour beyond those two treatments. Files of the tool's variants are kept in `public/brand/builder/aws-*.svg`.
- **Weave** (`Weave`, `public/brand/builder/weave.svg`): the 5x5 mark of brights and deep tones; it sits right after the AWS logo (lockup, pass headers, the hero mosaic, the Press start cluster).
- **Lockup** (`src/components/brand/Lockup.tsx`): AWS logo, weave, "Student Builder Group / BVCOE, New Delhi" in mono, then a hairline and the **Bharati Vidyapeeth crest** (`public/brand/mark/bvp.png`, official, own colours, never recoloured; user request 2026-11-24). Props `compact`, `aws`, `awsClassName`, `college`, `collegeClassName`, `textClassName`. The nav hides the label text below 640px (`max-sm:sr-only`) and the AWS logo below 640px; the crest hides below 360px and from 640 to 1023px.
- **Kit icons** (`BrandIcon`, `public/brand/icons/*.svg`, old SBG kit; G3/G4 still apply to that kit) remain only where no glyph fits (the speaker on the sound button). Prefer glyphs everywhere else.
- No third-party icon sets, no hand-drawn icons. Arrows and play marks are text glyphs (`→`, `▶`) as the tool uses them.

### 6.4 Layout, shape and copy rules

- **Section frame** (`src/components/builder/SectionFrame.tsx`, from the Talk deck): every home section starts with a hairline header band (glyph tile in the gutter cell, topic in mono, optional right cell) and puts content right of a 64px gutter column ruled by a hairline (`lg` only). Sections are separated by full-width hairlines.
- **Radius 0, no shadows, no tilts.** Life comes from glyph tiles, accent chips, hairline structure and stepped motion (pops, turns, decodes, stepped wipes).
- **No large white surfaces** (user, 2026-12-07: "white colour looks boring", "white's not good here either"): cards and passes are black with a dot matrix, or solid Builder brights with black text, a dark dot matrix (`DotMatrix tone="dark"`) and a white ghost glyph in `mix-blend-overlay`; white stays only for small chips, primary buttons, the QR backing and icon tiles. Secondary text on brights is `text-black/80` or darker (contrast).
- **Label chips**: `bg-paper` or a bright with black mono text (`text-xs`/`text-sm`, `px-3 py-2`). Highlighted headline words sit on an accent chip (`bg-accent text-accent-ink px-[0.15em]`).
- **Buttons**: primary = white with black mono text and `→`; secondary = outlined (`border-paper` or `border-grey-500`) mono; on white surfaces, black buttons.
- **Dark theme only, jet black.** No light mode.
- **No em-dashes or en-dashes in visible copy.** No scroll cues, no version labels, no fake metrics, no decorative status dots.
- One label per intent: "Join the group" is the join CTA (nav uses "Join").

## 7. Content facts and sources

Source documents (on the maintainer's machine, not in the repo): five core team appointment letters, the "AWS SBG Core Team KT Call" deck, and the AWS affiliation letter. Facts used on the site:

- Programme: "AWS Student Builder Groups (formerly AWS Cloud Clubs) are student-led communities where students explore, create and innovate with AWS." 1,000+ groups, 68+ countries. Members learn cloud and AI through hands-on events, workshops and projects. Membership open to any learner aged 18+.
- Term expectations: host 6+ events in the 12-month term, grow membership, get recognised on campus, publish on AWS Builder Center, attend monthly check-ins, mentor a successor.
- Event types: hands-on workshops, certification prep, career sessions, demos and labs.
- Affiliation letter: groups "exist exclusively for educational purposes" and welcome "members of all disciplines, years, and majors".

Core team (decided with the user: use the **appointment letter titles**, not the deck titles):

| Name | Title on site | Deck title (not used) |
|---|---|---|
| Samyak Jain | Group Leader | Group Leader |
| Aamir Ali Zaidi | Head of Community & Partnerships | Outreach Lead |
| Tanisha Kaur | Creative Director | Design |
| Chetna Negi | Social Media Strategist | Social Media |
| Pakhshi Luthra | Treasurer | Treasurer |
| Arya Bhardwaj | General Secretary | General Secretary |

Photos (supplied 2026-11-11) live in `public/team/<name-slug>.jpg`: 960x720 (the card's 4:3 frame), cropped waist-up with the face at about 38% height, JPEG q82 progressive, all EXIF/GPS metadata stripped. All six members have photos (Tanisha's was replaced on 2026-11-11 with a 3024x4032 original, now 960x720 like the rest). The pixel monogram remains the fallback for any future member without a photo. To add or replace one: crop to 4:3 the same way, strip metadata, save under `public/team/`, set `photo` in `team.ts`.

Core team order (array order in `team.ts`, user-specified; it is the roster and attract-mode order): Samyak, Arya, Pakhshi, Chetna, Tanisha, Aamir.

Heads (user, 2026-11-26; they work under the core team; titles decided with the user): Vansh Tyagi, Event Operations Head (user's "EM + Logistics Head"); Bhumika Rawat, Content & Documentation Head ("CnD"); Gaurangi Chawla, Design Head; Jiya Rawat, Outreach Head; Tejasvi Yadav, Social Media Head (user, 2026-12-08; the role was a `tbd` card before). `tbd: true` stays supported for any future unfilled role ("?" monogram, left out of JSON-LD, "to be announced" in `/llms.txt`). Photos `public/team/vansh-tyagi.jpg`, `bhumika-rawat.jpg`, `gaurangi-chawla.jpg`, `jiya-rawat.jpg` and `tejasvi-yadav.jpg` (960x720 like the core team; Bhumika's from a 3673px HEIC). Focus lines describe the role only. Never publish phone numbers, emails, addresses or ID numbers from the source PDFs.

Faculty advisor: **Dr. Yugnanda Puri**. Title "Dean of Research and Development, BVCOE, New Delhi" (`advisor.title`, shown first under her name; user asked 2026-11-24 for the full form, never "R&D"). Role "President, Institute Innovation Cell" with "IIC (AICTE, Ministry of Education)"; credentials Ph.D. in Optical Communication, Dean of Research and Development, Associate Professor. Source: the faculty advisor section of `~/projects/optica-website` (she advises both clubs). By user decision nothing Optica-specific is shown (no "Founded BVP Optica", no Optica bio, no Optica quote; no quote at all until she gives one for this club). Photo `public/team/yugnanda-puri.jpg` (800x1000, 4:5, from the Optica site's `yugnanda_mam.jpg`, metadata stripped).

Club contact email: `awssbg.bvcoe@gmail.com` (`site.contactEmail`, supplied by the user 2026-11-11). Used by the partner section (mailto with subject "Partnership with AWS Student Builder Group, BVCOE") and the footer. The partner offers (`partnerWays` in `site.ts`) stay within what the programme does: sponsored events, sessions/demos/labs, careers and mentoring, co-hosting with other clubs (from the KT deck). No tiers, prices or sponsor names are stated; add them only from real material.

Legal line in the footer: "AWS Student Builder Groups exist exclusively for educational purposes. Amazon Web Services, AWS and related marks are trademarks of Amazon.com, Inc. or its affiliates." Keep it.

---

## 8. CSS architecture

- `globals.css` order: `@import "tailwindcss"` > `:root` tokens > `@theme inline` > base element rules > `@layer components { ... }` > preloader/reduced-motion rules.
- **All custom classes go inside `@layer components`** (`.bg-pixel-grid`, `.text-outline`, `.brand-icon`, `.pressable`). Unlayered CSS beats Tailwind's layered utilities, so an unlayered `.brand-icon { display: inline-block }` silently overrode `hidden` (G6).
- `html` and `body` have `overflow-x: clip`. Pinned ScrollTrigger sections are sized to `window.innerWidth` (which includes the scrollbar) and caused sideways scroll without it (G5). Use `clip`, not `hidden`, so `position: sticky/fixed` keep working.
- z-index scale (CSS vars): `--z-content 1`, `--z-trail 40`, `--z-nav 50`, `--z-preloader 100`. In the hero the copy sits at `z-[2]` and the mosaic at `z-[1]`.
- `.bg-pixel-grid` (takes `--cell`) is legacy and no longer used on the site; grids are drawn as hairlines (borders or a `linear-gradient` background, as on the heads board). `.glyph` is the mask class for glyphs.
- `.pressable` gives `scale(0.97)` on `:active`. GSAP inline transforms (magnetic buttons) override it while active; that is acceptable.

---

## 9. Motion architecture

### 9.1 Registry and conventions (`src/lib/gsap.ts`)

- Import GSAP and plugins **only** from `@/lib/gsap` so registration happens once.
- Custom eases: `smooth` (0.5,0,0,1, default), `natural` (0.8,0,0.2,1), `snap` (0.23,1,0.32,1). Default duration 0.8.
- Every animated component uses `useGSAP({ scope })` + `gsap.matchMedia()` and returns `mm.revert()`. Gate motion with `(prefers-reduced-motion: no-preference)`; gate pointer effects with `(hover: hover) and (pointer: fine)`; gate pinning with `(min-width: 1024px)`.
- Initial hidden states (`gsap.set(..., { opacity: 0 })`) must live **inside** the no-preference branch so reduced-motion users see everything.
- `ScrollTrigger.config({ ignoreMobileResize: true })` is set in the registry so mobile address-bar show/hide does not re-layout pins.
- Never `window.addEventListener("scroll")`. Use ScrollTrigger or IntersectionObserver.
- `gsap.quickTo` needs real property names: `rotation`, not the `rotate` alias (G8). The alias produced hundreds of "rotate not eligible for reset" warnings.
- One element, one owner per transform channel. When two systems move the same element, split them across nested wrappers or across channels (`x/y` vs `xPercent/yPercent`). Example: stickers use outer `[data-sticker]` (mouse parallax `x/y` and scroll scatter `xPercent/yPercent`) > `[data-sticker-drag]` (Draggable `x/y` and click spin) > `[data-sticker-inner]` (burst-in and idle float).

### 9.2 Intro (removed 2026-12-07)

The loading screen and the "Press start" / "Enter without sound" gate (`Preloader.tsx`) were removed at the user's request ("let's remove the loading animation and enter button, let's make it open directly"). The page now opens straight on the hero: no `inert` page, no `sbg-seen` session flag, no `html[data-seen]` script. `whenIntroDone(cb)` in `src/lib/gsap.ts` is kept as the single hook and fires at once (no `.preloader` exists); the hero intro (decode, fades) runs on load. Sound: browsers still allow audio only after a real gesture, so effects and music start on the visitor's first tap, click or key (the unlock in `sound.ts` dispatches `sbg:audio-ready`, which starts the music); the hero sound (`heroIn`) is deferred to that first gesture if it comes within 6s. Earlier text in this file and the changelog describing the Press start gate is history.

### 9.3 Lenis

`new Lenis({ lerp: 0.1, autoRaf: false, anchors: false })` (touch scrolling is **fully native** on phones, with the phone's own momentum: Lenis only smooths the wheel. On 2026-11-26 Lenis drove touch (`syncTouch`, inertia exponent 0, then 1.5, then 1.6); on 2026-11-29 the user asked to restore normal phone scrolling because it felt glitchy. Do not turn `syncTouch` back on), `lenis.on("scroll", ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t * 1000))`, `lagSmoothing(0)`. Exposed as `window.__lenis` for `scrollTo` (footer back-to-top, verification scripts). In-page `#section` links are handled by one document click listener in `SmoothScroll.tsx` (Lenis's own `anchors` option is off because it rushed long jumps through the pinned sections): `lenis.scrollTo(target, { duration: durationFor(distance), easing: easeInOutCubic })` from `src/lib/scroll.ts` (duration 0.9s + distance/3200, clamped 1.1 to 2.4s), then focus moves to the section (`tabindex=-1`, `preventScroll`) and the hash is pushed to history. Modifier clicks keep browser behaviour; user scrolling interrupts the glide; under reduced motion Lenis is not created and links jump natively. The footer back-to-top uses the same helpers. Elements with `data-lenis-prevent` opt out.

### 9.3.1 Sound effects (added 2026-11-29; whole set replaced 2026-12-07)

> **Current set (2026-12-07, user: "the new theme doesn't match the 8bit audio we have right now, need new audio for everything"):** every effect and the music were re-synthesised in a clean, modern, digital style (no square waves, no chiptune), all in D minor, with small random stereo pans (`StereoPannerNode`) on UI sounds and the room reverb + compressor kept. FM/additive plucks and bells, filtered-noise air and transients, soft sub thumps. Same API, plus `sfx.tick()` (cursor mode change, ~silent, throttled 60ms), `sfx.flip(i)` (glyph tile turning), `sfx.rise()` (upward filtered sweep landing on a soft thump at ~0.8s, the takeover start) and `sfx.impact()` (deep clean sub hit with an airy tail and a faint bell, the takeover wall landing). The core team `select` is now a two-note FM pluck a fifth apart (the 8-bit pickup the user had restored on 2026-11-29 is gone with the rest of the 8-bit set). Game: rising pluck arpeggio / climbing bell per chip / two falling tones over a low thump. Warp engine: smooth hyperdrive (softer tones, less resonance), same controls. Music: **"Build Signal"** (`music.ts`), original, 120 BPM in D minor (Dm Bb F C), round kick, swung hats, clap on 2 and 4, sub bass ducking under each kick, FM pluck arpeggio, wide detuned pad, sparse bell hook; 32 bars (~64s) looping: intro (8, filter opening, hats at bar 3, kick at 5) > groove (8) > breakdown (4, drums out, filtered, pad and hook) > build (4, noise riser and clap roll) > drop (8, hook an octave up with an echo, open hats); its own limiter; level 0.07. The descriptions below are of the earlier sets and kept as history.

User: "add in some very cool sound effects on the website too"; on 2026-11-29 they pointed at bencho.dev/sounds (a paid library: downloads need Bencho Pro and its licence could not be read, so nothing was taken from it) and asked for the sounds to be made here instead. `src/lib/sound.ts` synthesises a soft, tactile set in that spirit, all designed in code: sine/triangle voices with millisecond attacks and exponential decays, filtered noise for clicks and air, a generated 0.9s stereo room impulse (`ConvolverNode`, per-voice wet send) and a `DynamicsCompressor` on the master (gain 0.55); pitched sounds use D major pentatonic. Names: hover = Glint (2.3kHz glass tick), click = Tick (felt click), select = the original 8-bit pickup (two square-wave notes a fifth apart, C major pentatonic, pitch climbing per member, no reverb; user said "the old sound on the core team was better", so it was restored on 2026-11-29), power = Glitter (shower of bells over a swell), palette = Pick (pluck per colour), open/close = Inhale/Exhale (air swell up/down), grab/drop = Card slide/Card place (swish/soft thud), whoosh = Toss, swoosh = Swoop (down)/Ascend (up), loadTick = Murmur, boot = Boot (air rise into a warm chord), heroIn = Twinkle (rising plinks + thud), start = Wake, coin = Pip, fail = Groan (detuned fall). Measured peaks (headless, analyser on the output): hover 0.06, palette open 0.06, close 0.08, scroll 0.07, team select 0.17, palette pick 0.19, boot 0.23; tune with the master gain. No audio files, nothing autoplays: browsers only let audio start inside a real gesture, and which events count differs (a touch `pointerdown` does not on phones, only `touchend`/`click`; Safari wants `click`/`touchend`/`keydown`; scrolling, wheel and hover never count). So `sound.ts` listens (capture, passive) to `pointerdown`, `pointerup`, `touchend`, `click` and `keydown`, and on each: creates the context if needed, plays a 1-sample silent buffer (iOS only wakes Web Audio when something plays inside the gesture) and calls `resume()`; listeners are removed only once the context reports `running` (then a deferred intro sound plays). Bug fixed 2026-11-29: the first version unlocked once on `pointerdown`, so on phones the context was created suspended and stayed silent until the mute/unmute button's click resumed it (user: "why do i have to first mute and unmute then only sounds start playing"). On by default; the speaker button next to the palette (`aria-pressed`, label "Sound effects", a bar through the icon when muted) turns it off and stores `sbg-sound=off`; turning it on plays the power-up. Where sounds play: `SoundFx` (home page) ticks when a mouse enters a link/button/tab (fine pointer only, throttled 45ms) and blips on press (and on keyboard activation); core team member change (`select`, pitch climbs with the member); easter-egg square (`power` when keeping, click when releasing); palette open/close and a note per colour; phone menu open/close; heads cards and hero stickers grab/drop, sticker spin whoosh; **scroll whoosh** (`swoosh`, from `SoundFx` via a page-wide ScrollTrigger's `getVelocity()`: one band-passed noise rush per fast swipe or wheel flick above 1300px/s, falling in pitch scrolling down and rising scrolling up, louder with speed; re-arms when the speed drops under 450px/s, 400ms cooldown, slow scrolling is silent); **loading and hero sounds** (user: "loading sound, hero page load sound"): the loading screen ticks a rising blip per tenth of its counter (`loadTick`) and plays a sweep into a chord as it wipes away (`boot`); on repeat visits in the session (no loading screen) the hero plays a scatter of blips as the letters land and a thud for the card (`heroIn`). Browsers block sound before the first gesture, so on a fresh page these are usually silent: `boot`/`heroIn` are then deferred and play on the first tap/click/key if it comes within 6s (ticks are dropped); Firefox's `navigator.getAutoplayPolicy("audiocontext") === "allowed"` lets them play straight away; 404 Packet run start, chip eaten (`coin`), game over (`fail`) (the game uses the stored on/off but has no toggle on its page). **Warp page** (`/{slug}` countdown; user: "warp sound effect needed on it"): `createWarpEngine()` in `sound.ts` is a continuous voice (two detuned saws through a resonant low-pass, a sub an octave down, looped band-passed noise) whose pitch, filter and air follow the canvas warp speed every frame (`update(speed / 12, running)`; a quiet idle hum while held), plus a radar blip per countdown digit (`countTick`, rising toward 1), the jump at the closing flash (`warpJump`: noise rush, low boom, bright chord) and, in preview, the engine fades and a landing chime plays (`arrive`); Replay restarts it. `SoundFx` is mounted there too (button clicks). Visitors arrive from another site, so the browser usually blocks audio until they tap Hold/Resume/Jump now or press a key; the engine then starts mid-flight. Admin preview (`?preview`) is the way to hear the whole warp (press Replay). The engine is stopped right before `location.replace` and on a Jump now click, because on phones an app link (WhatsApp, Instagram) opens the app without unloading the page and the hum kept playing behind it (user-reported, fixed 2026-11-29); it restarts when the page comes back from the back/forward cache. Site-wide, `sound.ts` suspends the AudioContext on `pagehide` and when the page is hidden, and resumes it when shown again. **/links**: `SoundFx` (hover ticks, card press blips), a floating `SoundToggle` bottom-right, `copied` on Copy link and Download QR, `spin` when a LINKS title tile is clicked. Reduced motion does not mute (sound is separate); the toggle does.

#### Background music (added 2026-11-29)

User: "can we have an ambient audio always playing as well, following the theme of the website, something 8-bit". They then asked for a copy of a commercial song ("Dopamine" by Highscore, from 0:25); that was declined (copyright, and audio cannot be listened to here) and they asked for "an original one, fast euphoric minor with arpeggios". `src/lib/music.ts` is that track, **"Deploy Rush"**, composed for this site and generated live (no files): 150 BPM in E minor over i-VI-III-VII (Em, C, G, D, one bar each); 12.5%-duty pulse arpeggio in 16ths through two octaves of the chord (`ARP` shape), ducked on each kick for a pumping feel; triangle bass bouncing octaves in 8ths; four-on-the-floor sine kick, off-beat noise hats, snare on 2 and 4; an 8-bar lead hook (`HOOK`, 25% pulse). Form, 32 bars (about 51s) then loops: intro groove (8, snare joins at bar 5) > hook (8) > breakdown (4: no drums, bus low-passed to 900Hz, long bass, detuned saw pad) > build (4: snare roll 8ths then 16ths, getting louder, filter opening to 6.5kHz) > climax (8: hook an octave up with a diatonic third below, pad, sparkle arp layer). Bus level `LEVEL` 0.07 into the master (halved twice at the user's request), fade-in on start. A 25ms `setInterval` schedules 120ms ahead on the AudioContext clock (roughly 10 to 15 short oscillators per beat). It plays on the home page and /links (wherever `Music` is mounted), not on warp pages, only while the speaker is on and audio is running: it starts after Press start (`sbg:audio-ready` from `sound.ts`), "Enter without sound" keeps it off, the tab-hidden suspend pauses it. There is no separate music button (user: "hide the bgm mute button, merge with one single audio mute button"): the speaker (`SoundToggle`, name "Sound") switches effects and music together.

### 9.4 Hero (glyph grid + ASCII field + the takeover)

Static layer (since 2026-12-07; the mosaic maps have no interior gaps: the user read the two empty cells copied from the tool's patterns as missing tiles): kicker "AWS Student Builder Group · BVCOE", the headline "Learn. Build. / Deploy. Scale." in Ember Modern Mono decoding in line by line (an `sr-only` copy carries the name; lines, kicker and body sit on black so they read over the field), white "Join the group →" and outlined "▶ See programs"; the `GlyphMosaic` (8x8 map with the AWS logo and weave in its top row) top-right on desktop, a 7-column band under the copy on phones. No shuffle buttons (removed 2026-12-07, user: "why do we have this pattern colour and random buttons in the hero section?"): clicking the cluster reshuffles its pattern, colours or glyphs at random with a note; hovering flips single tiles; the cursor label on tiles is "Shuffle".

**ASCII field** (2026-12-07, user: "the hero section lost its charm ... crazy animations"): `AsciiField` fills the hero behind everything (layer opacity 0.77, raised 10% from 0.7 on 2026-12-07 at the user's request: "a little brighter, just 10%"): a canvas of mono characters (`" .:-=+*#%@"`, 15px cells, 13 on phones, ~30fps, paused off screen and in hidden tabs) whose density sums drifting waves, a big Builder glyph rasterised into the grid (right two thirds on desktop, centred on phones) that morphs to another glyph every 5.2s, a glow round the pointer and expanding ripple rings from pointer moves and presses; characters near the pointer take the accent. An `energy` ref (0..1) brightens and speeds it. Reduced motion: one still frame.

**The takeover** (desktop, `min-width: 1024px` + no-preference; user asked for "some crazy animation transition from hero to next section like there was before"): the hero pins (`end: +=230%`, `scrub: 0.7`). Timeline: the field's energy climbs to 1; the two headline lines shear apart (`xPercent ±70`, `skewX ±12`, `steps(8)`, on `[data-shear]` wrappers) as the whole copy column (`[data-hero-copy]`) fades out in steps and the mosaic scales off from its corner (the takeover only animates wrappers the intro never touches: animating the intro's own elements restored their hidden intro state when scrolling back to the top, G13); a 16 x 10 wall of glyph tiles (`makeTiles` seed 29, cells 100vw/16) floods the screen in a grid stagger from the top-right corner (`steps(3)`), with `sfx.rise()` as it starts and `sfx.impact()` as it lands (once per downward pass); the statement "Learn cloud / by building on it." ("building" on an accent chip) waits under the wall, which flips away (`scaleX` 0) in a grid stagger from the centre while the statement lines rise in steps and the chip wipes on; the field settles to 0.3; the statement holds until the pin releases and the hero scrolls away into About. The wall tiles start at an inline `transform: scale(0)` (never a Tailwind `scale-0` class: that sets the CSS `scale` property, which GSAP's transform cannot override). Phones: no pin (G21); the first `TileWipe` gives the transition. Reduced motion: no pin, no wall.

### 9.5 Other sections

- Section frames (`SectionFrame`, client component): when the band enters, its bottom rule draws across in `steps(14)`, the glyph tile spins in from -180deg in steps and the topic decodes; while the band is on screen the tile turns to a new glyph and colour every 2.4 to 4.2s (and at once on hover, with `sfx.flip`).
- Tile wipes (`TileWipe`, after the hero, between About and Programs, between Heads and Advisor, before Partner): a 16-tile row (8 on phones) scrubbed by scroll: tiles pop up in a wave from one side (`steps(4)`), turn a quarter, then flip away towards the other side.
- Desktop cursor (`BuilderCursor`, home and /links; fine pointers only, the system cursor is hidden except in form fields; its layer sits at `z-index: calc(var(--z-preloader) + 10)` so it shows over the Press start screen): accent dot + a lagging reticle of four corner brackets; links/buttons: the reticle locks round the element in the accent (`data-cursor` adds a white label tag, e.g. "Join"); `[data-cursor-drag]` (heads cards): a filled accent square, "Drag" / "Drop"; glyph tiles (`[data-face]`, `[data-sf-tile]`, `[data-glyph-cursor]`, wall tiles): the cursor becomes a white glyph that turns with movement, "Flip"; photos (`img`, `[data-cursor-view]`): an 88px frame, "View"; headings: an accent I-beam sized to the font; the game board (`role=application`) or `[data-cursor-hide]`: hidden. Mode changes play `sfx.tick`. The mode is stored as `html[data-cursor-mode]` (not `data-cursor`: an attribute of that name on `<html>` made every element find `<html>` as a labelled target).
- Section frames: each section's own GSAP lives inside its content `div` (the frame is a server-safe wrapper), so section `ref`s point at that inner `div`.
- About: headline lines decode (`scrambleText`) and the "AWS." accent chip wipes in with `steps(6)`; chips and corner tiles pop; body words brighten 0.55 > 1 on scroll (0.55 keeps them above 4.5:1); the three numbers count up in `steps()` to the real values (`sr-only` copies keep the final values); the dot-matrix ticker scrolls "LEARN + BUILD + DEPLOY + SCALE + HANDS-ON CLOUD AND AI + OPEN TO EVERY BRANCH +" (only the glyphs A B C D E G H I L N O P R S U W Y - + space exist in its 5x7 font).
- Program visuals (`ProgramVisual.tsx`): loop only while on screen, rest on their final frame under reduced motion: Workshops = a pulse stepping You > API Gateway > Lambda > DynamoDB and back; Certification = the four real CLF-C02 domains filling to their weights (24/30/34/12%) then a stamp; Careers = a chip climbing four rungs; Labs = `aws s3 mb/cp/ls` with the CLI's real output typed by stepped `clip-path`. Flat black panel with a hairline.
- Programs: sticky stack held by **CSS sticky, not ScrollTrigger pins** (G21): every `[data-stack-card]` is `motion-safe:sticky motion-safe:top-0` with `zIndex: i + 1`, so each card stays stuck until the list ends and the next one covers it. A stuck element moves, so it cannot be a trigger: each card has a zero-height `[data-stack-mark]` sibling in flow before it, and every Programs ScrollTrigger uses those markers. Animate the inner wrapper, never the card. The shade overlay (`[data-stack-shade]`, `bg-grey-850` to 0.65 opacity) darkens a covered card. Do not fade the card itself; it became see-through and ghosted text (fixed bug).
- Heads, mobile (`max-width: 1023px` + no-preference): scroll-jacked horizontal pan. **No ScrollTrigger pin** (G21): `[data-board]` is CSS `position: sticky` (top = centred when it fits the viewport, else 0) inside `[data-board-rail]`, whose height is set to board height + distance on every `refreshInit`. A plain ScrollTrigger on the rail (start `top top+=stickyTop`, `end: +=distance x 2.5`) drives `[data-track]` (the `ul`) `x` to `-distance` with `scrub: true` (no lag; `EFFORT = 2.5` px of scroll per px of pan, user asked for more scrolling per card). The pan starts `dwell` = 0.35 x viewport height after the board locks (trigger start `top top+=stickyTop - dwell`), so the first card is always seen; the rail is board height + dwell + distance x 2.5. The track no longer has `data-lenis-prevent-touch` (it handed touches on the cards back to native momentum scrolling); distance = last card's right edge + track right padding - track width, recomputed on refresh. Native scroll on the track is disabled while pinned (`overflowX: visible`, snap off). Each card swings `rotate 6 > 0 > -6` and `scale 0.94 > 1 > 0.94` as it crosses the screen (`containerAnimation`). A 4px mint progress bar (`[data-team-progress]`) at the board's bottom edge fills with pin progress. The board has no negative margins: the section has no horizontal padding below `lg`, the heading and paragraph carry `px-4 sm:px-8` instead (G15).
- Nav links: About, Programs, Team, Partner (`nav` in `site.ts`), then **Links** (`/links`, its own route with a small `↗`; not part of the section marker; added 2026-12-07) + Join (opens `site.joinUrl`, the WhatsApp invite, in a new tab; it no longer scrolls to `#join`). From `md` (768px) they sit in the bar. Below `md` the bar shows only the logo, a "Menu" button and Join; the section links open in a full-screen menu (`#site-menu`, `role="dialog"`, `aria-modal`, `inert` when closed) that wipes down in `steps(8)` with links rising in turn. Opening stops Lenis and focuses the first link; Escape or the button closes and returns focus to the button; a menu link closes the menu and the global anchor handler (9.3) glides to the section. The overlay is a sibling of `<header>`, not a child: the header animates its transform, which would make a fixed child position against the header (G16 family). Reduced motion: no transitions. Links is also the last item of the phone menu. Measured (with Links): 390 bar ends at 359px; 768 full nav 269 to 721 of 768 (link padding `px-2.5`, `lg:px-4`); 1024 ends at 977; 1440 at 1393.
- Nav: 4px accent progress bar at the very top, filled in 40 hard steps; a white block (`[data-nav-marker]`, tweens with `overwrite: "auto"`) slides under the link of the section in view and the link turns black with `aria-current`. The section triggers use `refreshPriority: -1` (G18) and the marker is derived from whichever trigger is active (`sync()`), never from toggle order. Links draw an accent underline on hover (`.nav-link`); Join is a white button with an arrow.
- Heads, desktop: Draggable with inertia inside the board, drags snap to 48px cells, `onPress` raises z-index and scales 1.04, `onRelease` steps back; the desktop branch first clears any leftover `transform/translate/overflowX/scrollSnapType` on `[data-track]` (G16).
- Join: outline-to-fill title scrubbed in 16 steps; perks rise; the white card rises and its corner tiles pop; the CTA bursts small glyph tiles (moves quantised to 8px, `steps(6)`).
- Partner: title chars rise from masks in random order; the pass rises; barcode bars switch on randomly; an accent scan line loops over the bars; the email scrambles on hover.
- Footer: GSAP marquee whose `timeScale` follows scroll velocity (reverses on scroll up) with a velocity skew; letters step up into the accent on hover.
- Global hover layer (`globals.css`, `@layer components`): `.pressable` steps up 2px on hover and presses on click (fine pointers); `.nav-link` / `.link-draw` underline draws in; `.scan-hover` sweeps a scanline over portraits on hover.
- Site bling (`SiteBling`, home and /links): a **grid spotlight** (fine pointers): a fixed 48px hairline grid over the page, shown only in a 220px radial mask round the pointer (`.grid-spotlight`, `--gx/--gy`); a **press burst**: every press (not in form fields, the game, or `[data-no-burst]`) throws 8 glyph tiles (6 on touch) with `sfx.flip` (/links and the Join CTA keep their own bursts and opt out); **magnetic buttons** (`[data-magnet]`: hero CTAs, Join CTA, Write to us) lean toward the pointer. Program cards and the advisor portrait carry a giant faint ghost of a glyph (in the card's bright / pink) turning in `steps(8)` with scroll; footer marquee letters turn into a glyph tile for 0.7s when hovered; each core team switch throws 12 tiles out of the stage (`burstTiles`).
- Global pixel trail: canvas with `mix-blend-mode: difference`, accent squares, fine pointers without reduced motion only.

## 10. three.js scene (removed)

The three.js voxel chip (`ChipScene.tsx`) and the `three` dependency were removed with the 2026-12-07 rebrand (the hero is a glyph mosaic now). Earlier changelog entries describe it.

## 11. Accessibility rules

- Skip link to `#main` in the layout. Landmarks: `header` (nav), `main#main`, `footer`.
- Split text: use `aria: "none"` when an `sr-only` copy provides the name, or split a heading element itself (SplitText adds `aria-label` to the split element, which is invalid on a bare `span`).
- Accessible names must contain the visible text (`label-content-name-mismatch`). Prefer no `aria-label` on links that already have visible text; hide parts visually with `sr-only`, not `display: none`.
- Scrollable regions must be focusable (`tabIndex={0}`).
- Decorative layers (glyph mosaics, glyph tiles, the weave, the trail, ghost numbers) are `aria-hidden` (ghost numbers are CSS `content`).
- 404 game: the board is a focusable `role="application"` with an `sr-only` `role="status"` line. Keys only act when focus is on the game or on `body`, so links and buttons keep Enter/Space. D-pad buttons work via `onPointerDown` (touch latency) and `onClick` with `detail === 0` (keyboard and assistive tech). Starting a run moves focus to the board.
- Contrast: body copy on brand blocks at full opacity only.

---

## 12. Verification recipe

1. `pnpm lint` clean, `pnpm build` clean.
2. `pnpm start --port 3101`, then with Playwright MCP: `browser_resize` to 1440x900 and 390x844 (768 has not been checked yet), navigate, wait about 3.5s for the intro, screenshot the hero, scroll with `window.__lenis.scrollTo(y, { immediate: true })` and screenshot each section.
3. Overflow check: `document.documentElement.scrollWidth === clientWidth`.
4. axe: scroll through the page first (so `once` reveals have run), inject `https://cdn.jsdelivr.net/npm/axe-core@4/axe.min.js`, run `axe.run()` and map violations to `{ id, impact, nodes }`. Bar: zero critical and serious.
5. Console: `browser_console_messages` at level `warning` must be empty. Only read counts and the first line; never paste full logs.
6. Performance: Chrome DevTools MCP `performance_start_trace` with `reload: true` on the production server. Last measured (localhost, no throttling): LCP 97 ms, CLS 0.00.
7. Delete `.playwright-mcp/` afterwards (it is git-ignored, but keep the tree clean). Playwright can only save screenshots inside the repo.

---

## 13. SEO, metadata and OG images

- Metadata in `layout.tsx`: title template `%s | AWS SBG BVCOE`, description, canonical `/`, author/creator (Samyak Jain), keywords, full `openGraph` (title, description, url, site_name, type, locale) and `twitter` (`summary_large_image`, title, description). `og:image` / `twitter:image` with type, width, height and alt are emitted by the `opengraph-image.tsx` / `twitter-image.tsx` file conventions. `metadataBase` = `site.url` = `NEXT_PUBLIC_SITE_URL`, else `https://$VERCEL_PROJECT_PRODUCTION_URL` (Vercel system env), else localhost, so share images are always absolute https on Vercel (WhatsApp and Discord need that). `theme-color` is mint `#00e582`: Discord uses it for the embed side bar (it also tints mobile browser chrome).
- `renderOg({ lines, kicker, accent, footer, icon })` in `src/lib/og.tsx` produces the 1200x630 card in the AWS Builder system (rebuilt 2026-12-07, modelled on the Builder tool's LinkedIn Event / Headline templates): black canvas on a 90px cell with grey hairlines ruling a header band, a bottom band and a gutter column; an accent glyph tile in the corner cell and the kicker on an accent chip; the headline in Ember Modern Mono regular, white, sized so the longest row plus the chip padding fits about 600px (with exactly two lines the second sits on the accent chip, `nowrap`); an 11-tile glyph cluster on the right picked from a stable hash of the text (the same card always looks the same); bottom band: AWS logo (white wordmark, orange smile) 112x67 centred in a two-cell slot (the gutter hairline stops at the band), weave, footer label (default "Student Builder Group", 38px) and "BVCOE, New Delhi" (24px); enlarged 2026-12-07 because both read too small in previews. Short links: the destination icon on a white 3x3-cell tile with five glyph tiles round it. `OgAccent` names (green, orange, purple, blue, pink) map to the Builder brights; default orange. Fonts: `src/assets/og/ember-modern-mono-400.ttf` and `ember-modern-display-400.ttf` (converted from the Builder woff2 with fonttools, `flavor=None`, then subset to Latin with `pyftsubset`); glyphs, weave and logo are read from `public/brand/builder/` and passed as data URIs. `twitter-image.tsx` re-exports.
- Crawling and indexing (added 2026-11-12):
  - `robots.txt` (`src/app/robots.ts`): allow `/`, disallow `/admin` and `/api/`, `Sitemap:` and `Host:` from `site.url`. When `VERCEL_ENV` is set and is not `production` it disallows everything, and the page metadata switches to `noindex` (`isNonProductionDeploy` in `src/lib/seo.ts`).
  - `sitemap.xml` (`src/app/sitemap.ts`): one URL (the site is one page; `#sections` are not URLs) with an image sitemap of the share card, team portraits and the advisor photo. Add an entry for every new public route.
  - Structured data: `src/app/(site)/page.tsx` renders `homeJsonLd()` as `application/ld+json` (Organization with logo, socials (`sameAs`), email, contact point, parent CollegeOrUniversity, programmes as free offers, members via OrganizationRole incl. the faculty advisor; plus WebSite). Built from `site.ts`/`team.ts`, so content edits flow into it. `<` is escaped (Next's JSON-LD guidance).
  - Metadata: expanded keywords, `category: education`, googleBot `max-image-preview: large`, `max-snippet: -1`, `max-video-preview: -1`, `formatDetection` off, `<html lang="en-IN">`, verification tags from `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` (only rendered when set).
  - `manifest.webmanifest`, `apple-icon.png` and `public/icons/*` give install/home-screen icons; `llms.txt` summarises the group for AI assistants.
  - `site.url` is inlined at build time: `NEXT_PUBLIC_SITE_URL` must be the final production domain on Vercel or canonical, sitemap and robots point at the wrong host.
- Share cards per route (added 2026-11-12, user asked for OG images for every route and every short link):
  | Route | Card |
  |---|---|
  | `/` and every route without its own (admin) | `src/app/opengraph-image.tsx` ("Learn. Build. / Deploy. Scale.", orange) |
  | `/links` | `src/app/links/opengraph-image.tsx` ("Every link. / One tap.", purple) |
  | 404 / `/press-start` (any unknown path) | `/og/game` via `not-found.tsx` metadata ("Packet run. / Press start.", amber) |
  | `/{slug}` short links | `src/app/warp/[slug]/opengraph-image.tsx`: kicker = destination name (Google Forms, WhatsApp group, ...) or host; headline = the link's title (or `/slug`) wrapped to 3 lines of 18 chars at word boundaries, plus an "on {destination}" accent line when the title is one line and does not already name it; destination logo on a tilted paper tile in the accent colour (`accentFor`: Google purple, WhatsApp mint, Instagram magenta, AWS/LinkedIn/Discord/X blue, YouTube/Unstop/Devfolio/Luma amber, else mint); ended/unknown links get "This link / has ended." |
  `renderOg` takes an optional `icon` data URI (PNG/JPEG/SVG; Satori cannot draw WebP or ICO). The card render is retried without the icon if an exotic SVG fails.
- Short-link previews: the proxy rewrites link-preview crawlers (`isPreviewBot`: WhatsApp, Facebook/Meta, X, Discord, Telegram, Slack, LinkedIn, Skype/Teams, Pinterest, Reddit, iMessage/Applebot, Bing/Google preview tools, ...) to `/warp/{slug}`, whose `generateMetadata` emits the link's title, description (or "Opens {destination}. Shared by the AWS Student Builder Group at BVCOE."), `og:url` = the short link, Twitter large card and the card above; Next puts metadata in `<head>` for these bots. Crawlers do not run JS, so they never redirect. Search bots (Googlebot), scripts and `?direct` still get a 307. Preview fetches are recorded as `bot` clicks (left out of every number).
- Satori rules: every element needs `display: flex` when it has children; fonts must be TTF/OTF/WOFF (not woff2), read with `readFile(join(process.cwd(), "src/assets/og/..."))`.

---

## 14. Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Vercel (all environments), `.env.local` | Canonical URL for metadata and OG |
| `DATABASE_URL` | Vercel (from the Neon integration), `.env.local` | Pooled Neon connection, used by the app |
| `DATABASE_URL_UNPOOLED` | `.env.local` (and Vercel if migrations ever run there) | Direct connection for `pnpm db:migrate` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Vercel (prod OAuth app), `.env.local` (local OAuth app) | GitHub sign-in for /admin. Two OAuth apps on the club GitHub account because each allows one callback: `<origin>/api/auth/callback` |
| `ADMIN_GITHUB_USERS` | Vercel, `.env.local` | Comma-separated GitHub usernames allowed into /admin. Removing a name locks that person out on their next request (the allowlist is re-checked on every session read) |
| `GOOGLE_SITE_VERIFICATION` | Vercel (Production), optional | Token from Google Search Console's HTML-tag method; renders `<meta name="google-site-verification">` |
| `BING_SITE_VERIFICATION` | Vercel (Production), optional | Token from Bing Webmaster Tools; renders `<meta name="msvalidate.01">` |

Database: Neon Postgres 18, region AWS ap-southeast-1 (Singapore), database `neondb`. Set the Vercel Function Region to Singapore (sin1) to sit next to it. Tables: `links`, `link_clicks`, `admin_sessions`, `schema_migrations`.

---

## 15. Git, GitHub and deployment identity

This repo deliberately uses the **club's** GitHub account, not the maintainer's personal one.

| Setting | Value |
|---|---|
| Remote `origin` | `git@github-club:awssbg-bvcoe/website.git` |
| SSH host alias | `github-club` in `~/.ssh/config` > `github.com`, key `~/.ssh/id_ed25519_club`, `IdentitiesOnly yes` |
| Repo-local `core.sshCommand` | `ssh -i ~/.ssh/id_ed25519_club -o IdentitiesOnly=yes` (forces the club key even for `github.com` URLs) |
| Repo-local `user.name` | `awssbg-bvcoe` |
| Repo-local `user.email` | `355285939+awssbg-bvcoe@users.noreply.github.com` |
| Default branch | `main` |
| Auth check | `ssh -T git@github-club` should answer "Hi awssbg-bvcoe!" (exit code 1 is normal) |

- The `gh` CLI on the maintainer's machine is logged into personal accounts, not the club account. Do not use `gh` to create or modify club resources unless the user logs the club account in first.
- Never change global git config. Never commit with another identity.
- Commit messages are plain: no co-author trailers, no "Generated with" lines, no session links (rule 4 in section 0). Commit and push after every completed change without asking (user, 2026-11-29).
- Vercel: the project must be created under the club's Vercel account. The Vercel CLI on the machine was outdated (58.x vs 65.x) when checked.

---

## 16. Pending work and open decisions

| Item | Status | Notes |
|---|---|---|
| First commit and push | Done 2026-11-11 | `main` pushed to `awssbg-bvcoe/website` |
| Team photos and LinkedIn/GitHub links | Waiting on user | Drop files into `public/team/`, set `photo` and `links` in `team.ts` |
| Group-specific join URL | Done 2026-11-23 | `site.joinUrl` = `https://awssbg-bvcoe.vercel.app/whatsapp-invite` (a short link on this site; the `whatsapp-invite` link must exist and be on in /admin). Socials done (Instagram `awssbg.bvp`, LinkedIn `aws-student-builder-group-bvp`) |
| Link shortener + redirects | Built 2026-11-11 | Needs the GitHub OAuth apps and `ADMIN_GITHUB_USERS` set before anyone can sign in (see section 14) |
| Rotate the Neon password | Recommended | The connection string was pasted into a chat transcript on 2026-11-11 |
| Vercel project + domain | Not started | Club Vercel account |
| 768px verification | Not done | |
| Reduced-motion browser pass of the new hero | Not done | Logic is gated, but not visually verified |
| Mid-range phone performance | Not measured | Glyph mosaics, team/heads holds and the dot-matrix canvas on real hardware |

### 16.1 Link shortener (as built)

> **Look since 2026-12-07 (AWS Builder rebrand):** the design details below for the warp page and /links describe the pre-rebrand look (mint, hard shadows, ribbons, tilted LINKS tiles, marching borders). Behaviour is unchanged; the current look is: **warp** = white/grey streaks with rare bright sparks and accent tunnel rings (canvas reads `getAccent()`), the digit in Ember Modern Mono regular in a hairline frame with an accent bar, a black warp pass with a hairline header band (weave, "Warp pass", white Preview chip, status chip: accent In transit / white On hold / green Arrived), From/To rows ruled by hairlines, an accent 40-block bar, white "Jump now →" and outlined Hold/Resume/Replay, a 3-tile glyph cluster in the bottom-right (desktop), the closing flash in the accent with the destination icon on white. **/links** = hairline header band (lockup, outlined "Main site →"), a big mono "Links" that decodes in (clicking it plays `sfx.spin` and decodes again) with a GlyphMosaic cluster (AWS logo + weave cells) on the right on desktop and a band on phones; featured cards white with an accent "Featured" chip and a black → block, regular cards black with a hairline, a mono index, the destination icon on white and a bordered →; no tilt (the number scramble on hover stays); presses burst small glyph tiles; the QR card is a white Builder pass (AWS logo cell, weave, "Share this page", purple "Scan me" chip, perforation, mono buttons); socials as outlined mono pills. **404** = "404" in mono with the dot as an accent square (an `sr-only` "." keeps the heading text), hairline-banded game HUD (Deployed on an accent chip, Best), black board with faint hairlines, white snake head and accent body, the chip to collect drawn as a glyph tile (random glyph and bright each time; images preloaded once), black d-pad with hairlines. **Admin** = black canvas, white primary mono buttons (accent on hover), outlined secondary buttons, outlined pink Delete, status chips (Live green, Expired orange, Off outlined grey, On /links purple), login card with a glyph-tile header band.

- Decisions (user): GitHub sign-in limited to an allowlist; links at the root (`/{slug}`).
- Redirect path: `src/proxy.ts` matches single-segment paths (`/:slug((?!_next)[^/.]+)`). `isUsableSlug` (regex + `RESERVED`) filters first, then `findActiveLink` (enabled, not expired; 30s per-instance cache, cleared on the instance that writes). People (GET with a non-bot user agent) and link-preview crawlers (`isPreviewBot`) get a **rewrite** to `/warp/{slug}` (the address bar keeps the short link; crawlers read the per-link share card from its metadata); other bots, requests without a user agent, non-GET from non-preview clients and `?direct` get a plain **307**. Both carry `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`.
- Warp page (`src/app/warp/[slug]/page.tsx` + `src/components/warp/WarpRedirect.tsx`, added 2026-11-12; user asked for a very blingy 5s countdown whose warp speeds up and redirects at its end, a manual button, equally good on mobile, and then "polished, not vibe coded"). Layout: lockup top-left and a small `WARP 1.0 to 9.9` readout top-right; a giant solid paper mono digit with a hard mint offset shadow (`text-shadow: 0.06em 0.06em 0 mint`); on each tick the real next number drops in from above in `steps(4)` (the digit span is `inline-block` so the transform applies) and the whole digit kicks. Never show any other number in between: random glitch digits read as the count going backwards (user-reported); under it one solid **warp pass** card (same ticket language as the Partner pass: hard mint shadow, `outline-grey-700`, dashed perforation) holding status chip (In transit mint / On hold amber), From `/slug`, To host (big) + full URL, a 40-block bar with %, **Jump now** (real link, always works) and **Hold**/Resume (also Escape), and the line "Not moving? Tap Jump now." Canvas: square star streaks snapped to a 2px grid in mint/paper/grey with 4% rare kit-colour sparks, and a mint-only tunnel of square rings twisting in 7.5deg steps; speed on a cubic ramp, a slight magenta/blue ring split and a shake only in the last 20 to 30%, a mint square opening from the centre in `steps(7)` for the last 450ms, then `location.replace(url)` at 5000ms (a `setTimeout` is the source of truth, so a hidden tab still redirects). `pageshow` from the back/forward cache lands in the held state. Reduced motion: still frame, plain countdown, no flash, still redirects at 5s. Heights under 700px get tighter spacing (`[@media(max-height:700px)]:`); the digit is sized `clamp(6rem, min(40vw, 30dvh), 17rem)`. Canvas 200 stars/7 rings under 768px, 420/9 above, DPR capped at 2. `/warp/{slug}` visited directly still works (no click recorded); a missing slug renders the 404 page with status 200 (the page streams).
- Destination icon (added 2026-11-12, user asked to see the logo of the site being redirected to; common destinations: AWS Builder Center, Google Forms, WhatsApp, Instagram): the pass card's To row shows a paper tile (hard mint shadow) with the destination's icon, the friendly name (or host) and the host/URL under it; the closing mint flash shows the same icon. The image is `/warp/{slug}/icon?v=...`, fetched and cached by our server, so visitors' browsers never contact a third party. No icon or a load failure shows the name's first letter instead (also handled when the image failed before hydration). Third-party SVGs are served with `Content-Security-Policy: ...; sandbox` and `nosniff` so they can never run script on our origin. Add new common destinations to `RULES` in `src/lib/links/destination.ts` (name, optional pinned icon).
- Warp preview (added 2026-11-12): `/warp/{slug}?preview` plays the whole warp and never redirects; at the end the flash pulls back, the chip reads Arrived, the digit shows 0 and Hold becomes **Replay**. Admins can preview links that are off or expired (`getLinkBySlug` when `currentAdmin()`); for others `?preview` only works on active links. Buttons: "Preview" on every dashboard row and "Preview warp" on the link detail page (new tab).
- /links page (added 2026-11-12; user asked for a very blingy link-in-bio page controlled like optica's, functionality from optica, design our own):
  - Data: migration `002_links_page.sql` adds `title` (<= 80), `description` (<= 140), `listed` (default **false**, so existing private links never appear by surprise), `featured`, `sort_order` (+ partial index). Validation: a listed link needs a title; featured only applies when listed. New links get `sort_order = max + 1`.
  - Admin: the link form has a "Card on /links" fieldset (title, description, Show on /links, Featured). The dashboard has an "On /links" section in page order (featured first) with up/down buttons (`moveLinkAction` -> `moveLink`: rewrites the whole listed order in one `update ... from unnest(ids, positions)` statement; moves never cross the featured/regular boundary) and badges on each row. Live state is shown ("hidden: link is off or expired").
  - Public: `getPageLinks()` (`"use cache"`, `cacheTag("links-page")`, `cacheLife("minutes")`; on a database error it returns `null` with `cacheLife("seconds")` so an outage is never cached long) returns listed, enabled, titled, unexpired links. Every admin write (save, toggle, delete, move) calls `updateTag("links-page")`, so the page updates on the next request. Cards link to `/{slug}?direct`: clicks are counted by the proxy and there is no 5s warp on a link-in-bio.
  - Design: Tapes under the header (strip `-mt-4`, height `clamp(140px, 11.5vw, 185px)`, tapes at `top: max(0.5rem, 2vw)`, **no vertical overflow clipping**: the tilted ends reach about 3vw beyond the strip; the page clips sideways); "LINKS" as five solid brand tiles (mint, purple, amber, blue, magenta) with paper hard shadows that drop in, bob, glitch (tile flashes paper, letter scrambles) and spin on click; PixelRain + pixel grid behind; featured cards are mint with a marching dashed border and an amber "Featured" sticker; regular cards are dark with a numbered index, the destination icon tile (`/warp/{slug}/icon`), title, description, site name (hidden when it equals the title) and a 6x6 pixel arrow block; fine pointers get a cursor tilt and number scramble; every press bursts brand-colour pixels from the tap point. QR pass (purple shadow): QR of `site.url + /links`, Copy link, Share (only where `navigator.share` exists), Download QR (PNG rendered at 1024px). Desktop: title/QR/socials sticky on the left, cards on the right; phones: title, cards, QR, socials. Reduced motion: static.
  - SEO: in the sitemap; own OG/Twitter image (`renderOg`, purple accent, "Every link. / One tap.").
- Adding a new top-level route? Add its first segment to `RESERVED` in `src/lib/links/validate.ts`, or an existing short link could shadow it in the proxy.
- Auth: `/api/auth/github` sets a 10-minute `state` cookie (path `/api/auth`) and redirects to GitHub (`read:user`); `/api/auth/callback` compares state in constant time, exchanges the code, reads `/user`, lowercases the login and checks `ADMIN_GITHUB_USERS`; sessions are 32 random bytes in an httpOnly SameSite=Lax cookie (`sbg_admin`, 7 days) and only their SHA-256 is stored. Logout is POST only and revokes the row. The proxy redirects `/admin*` without a cookie to `/admin/login`; every page and server action still calls `currentAdmin()` itself.
- Admin UI: dashboard (totals, create form, list with status, 7-day and total clicks, last click, copy, on/off, link to detail); detail page (30-day IST daily chart with hover tooltips and an sr-only table, top referrers/countries/devices, bot count, QR preview + SVG download, edit form, delete with confirm). Toggle is a single `update ... set enabled = not enabled` (no lost updates).
- Validation: slug `^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$` (also enforced by a DB check constraint), not reserved, unique; URL must parse, be http(s), at most 2048 chars, and not point at another short link on this host; note at most 280; expiry must be in the future.

### 16.2 Original target spec (kept for reference)

Improve on the maintainer's earlier project (`~/projects/optica-website`, Neon raw SQL, `/[slug]` page with a 5s JS countdown, no analytics). Target:

- Real HTTP redirects (307/308) at `/{slug}` via a route that checks reserved names first (`about, programs, team, join, admin, api, press-start, _next` and every real route), with optional `?preview` interstitial for humans and OG metadata for bots.
- Click analytics recorded after the response (`after()`): timestamp, referrer, country, device class; no raw IPs.
- Slug validation (charset `[a-z0-9-]`, length limits, reserved list), URL validation (`https:` and `http:` only; reject `javascript:` and `data:`), optional expiry, per-link QR code and per-link OG image via `renderOg`.
- Cached lookups with tag invalidation on edit (`cacheComponents` is on; read the Next 16 caching docs first).
- Admin: login rate limiting, server-side session revocation, transactional reorder, numeric ID validation. Weak spots found in optica to avoid: unvalidated slugs and schemes, no rate limit, stateless 7-day sessions, non-transactional reorder, lost-update toggles, `Number(id)` NaN.

---

## 17. Changelog (mandatory)

### 17.1 Rules and entry template

- Every session that changes anything adds an entry **at the top of 17.2** (newest first) before it ends. If the session is interrupted, the next session reconstructs what it can from `git status`/`git diff` and logs it.
- Be specific: list every file added, changed or removed, why, any user decision, anything verified and how, anything left broken or unverified. Another agent must be able to continue without asking what happened.
- Record user decisions verbatim enough to be unambiguous.
- Never put secrets, tokens, personal phone numbers, emails or addresses in entries.

Template:

```
#### YYYY-MM-DD: <short title>
- Agent/tool: <e.g. Claude Code (model)>
- Requested by user: <what they asked, in one or two lines>
- Decisions: <user choices and assumptions made>
- Files added: <paths + one-line purpose>
- Files changed: <paths + what changed>
- Files removed: <paths>
- Dependencies: <added/removed/upgraded with versions>
- Config/infra: <git, Vercel, env, accounts>
- Verified: <commands run, browser checks, axe/perf numbers, breakpoints>
- Not verified / known issues: <be honest>
- Follow-ups: <what the next session should do>
```

### 17.2 Entries

#### 2026-12-12: Admin access for arya-404-error and bhumiika05
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add access to admin page to these two accounts" (github.com/arya-404-error, github.com/bhumiika05).
- Config/infra: both usernames appended to `ADMIN_GITHUB_USERS` in `.env.local` (git-ignored; local only). No code change: the allowlist is env-only (`allowedLogins()` in `src/lib/auth/session.ts`, comma-separated, lowercased).
- Follow-ups (user): add `arya-404-error,bhumiika05` to `ADMIN_GITHUB_USERS` on Vercel (Production) and redeploy; production reads the Vercel value, not `.env.local`.

#### 2026-12-08: Tejasvi Yadav, Social Media Head
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "Tejasvi Yadav SM head, social media; crop and use the picture properly" (3024x4032 phone photo).
- Files added: `public/team/tejasvi-yadav.jpg` (crop 2000x1500 from (586,1399), face at about 35% height, resized to 960x720, metadata stripped, progressive q82, 135 KB).
- Files changed: `src/content/team.ts` (the `tbd` Social Media Head card replaced by Tejasvi Yadav with photo, focus "Runs the group's socials. Turns every event into posts people share.", tone green; stale "Photo to come" comment on Jiya removed). She now appears in JSON-LD and `/llms.txt` automatically.
- Verified (production build): crop checked visually; card with photo on the desktop heads board (1440x900) and at the end of the phone pan (390x844), image loaded; `/llms.txt` lists "Tejasvi Yadav, Social Media Head"; lint and build clean.

#### 2026-12-07: Share cards: bigger AWS logo and Student Builder Group label
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the open graph images need to be fixed a little; the student builder group text is too small; AWS logo as well too small".
- Files changed: `src/lib/og.tsx` (bottom band: AWS logo 58x35 to 112x67 in a two-cell-wide slot; the gutter's vertical hairline now stops at the band and a short hairline separates the logo slot; weave moved one cell right; label 24 to 38px, place line 18 to 24px). Every card goes through `renderOg`, so all routes and short links change.
- Verified (production build): `/opengraph-image`, `/links/opengraph-image`, `/og/game` and `/warp/whatsapp-invite/opengraph-image` render 200 image/png and were checked visually (label clear of the headline and tiles); lint and build clean.
- Not verified: live previews (WhatsApp and others cache cards per URL; new shares pick up the change after deploy).

#### 2026-12-07: Loading screen and Press start gate removed; site opens directly
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "let's remove the loading animation and enter button, let's make it open directly".
- Files removed: `src/components/motion/Preloader.tsx`.
- Files changed: `src/app/(site)/layout.tsx` (Preloader unmounted); `src/app/layout.tsx` (the `sbg-seen` before-paint script and the empty `<head>` removed); `src/app/globals.css` (`.preloader` rules removed); `src/components/sections/Hero.tsx` (`heroIn` plays on every load, deferred to the first gesture, instead of only on repeat visits); `src/lib/gsap.ts` (comment: `whenIntroDone` now always fires at once). Details in 9.2.
- Consequence: without the Press start press, sound and music can only begin on the visitor's first tap/click/key (browser rule); "Enter without sound" is gone, the speaker button is the only way to mute.
- Verified (production build): 1440x900 and 390x844 fresh loads show the hero copy at full opacity within 1.5s with Lenis running and the page not inert; wheel scrolling works at once; after the takeover scroll and back to the top the headline, body and buttons are all back (screenshots); no console warnings or errors; lint and build clean.

#### 2026-12-07: Links page in the nav
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "also add the links page in the navbar".
- Files changed: `src/components/sections/Nav.tsx` (a "Links ↗" item to `/links` after the section links, from `md`; nav link padding `px-2.5 lg:px-4` so the bar still fits at 768; Links added as the last item of the phone menu, closing the menu on tap). It is a plain route link, so the section marker ignores it. `links` was already reserved in `validate.ts`.
- Verified (production build): bar fits with no overflow at 768x1024 (nav 269 to 721), 1024x768 (to 977) and 1440x900 (to 1393), logo never overlapped; 390x844 menu lists Links; screenshot at 768; lint and build clean.

#### 2026-12-07: Every card richer; no white cards; About fills its right side; colour ticker
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "actually all cards look a little plain, fix all others as well apart from these"; then (screenshots) "this section has a lot of dead space" (About on a 1920 screen), "very plain cards" (the numbers), "white colour looks boring" (the dot-matrix ticker), "white's not good here either" (/links QR pass and featured cards).
- Files added: `src/components/builder/Texture.tsx` (`DotMatrix`, `GhostGlyph`).
- Files changed:
  - `About.tsx`: a big live glyph cluster fills the right side from `xl` (the small corner cluster stays below `xl`); the three numbers are solid bright blocks (orange, blue, green) with black text, a dark dot matrix, a white overlay ghost glyph and a black corner tile turning on hover; the stats are a `ul` (a `dl` with decorative children failed axe `definition-list`).
  - `LedMatrix.tsx`: lit dots take the Builder brights letter by letter (orange, pink, purple, blue, green, white); painted dots stay the accent.
  - `Team.tsx`: stage header gains a live 3-tile strip (plus a cell kept for the easter-egg square); the portrait sits in a panel of the member's colour with a dark dot matrix; the details side has a dot matrix and the member's ghost glyph. The hold still fits: stage bottom at most 659 of 720 (1280x720) and 608 of 640 (360x640).
  - `Heads.tsx`: portraits in a panel of the head's colour with a dark dot matrix; dot matrix and ghost glyph behind name and focus.
  - `Advisor.tsx`: credential cells get a dot matrix and a ghost glyph.
  - `Join.tsx`: perks flood with their bright on hover (stepped wipe); the CTA card is pink with a dark dot matrix and a white overlay ghost glyph (was white).
  - `Partner.tsx`: the pass is green (was white) with stronger rules; way tiles get a dot matrix and ghost glyph and flood with their bright on hover.
  - `LinksPage.tsx`: featured cards in brights (orange, pink...) with a black Featured chip; the QR pass is purple with the QR on a white backing and a black Scan me chip; regular cards get a dot matrix, a ghost glyph, a bright strip on the left edge that widens on hover and the icon on a bright tile.
- Verified (production build): screenshots of About (desktop cluster, number blocks, colour ticker), the team stage, heads, advisor, Join, Partner and /links at 1440x900; axe whole home page at 1440 and 390 and /links: 0 critical/serious once animations settle (one run caught roster text mid-fade); no horizontal overflow; no console warnings; lint and build clean.

#### 2026-12-07: Program cards made richer
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the Build card): "these cards look a little too plain now".
- Files changed: `src/components/sections/Programs.tsx` (right panel filled with the card's bright + dot-matrix texture, visual in a black window; 3-tile live glyph strip in the header band; ghost glyph moved behind the title side and visible; faint dot matrix behind the text; title decodes, tags pop and the window drops in as each card arrives).
- Verified (production build): all four cards at 1440x900 and 390x844 (screenshots); axe on `#programs` 0 critical/serious; no horizontal overflow; no console warnings; lint and build clean.

#### 2026-12-07: Hero ASCII field 10% brighter
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "can we make the ascii art a little more prominent and visible, a little brighter, just 10% from now".
- Files changed: `src/components/sections/Hero.tsx` (`AsciiField` layer opacity 0.7 to 0.77).
- Verified: lint and build clean.

#### 2026-12-07: More bling: grid spotlight, press bursts, magnets, ghost glyphs, tile letters, team burst
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "is there any way to add even more bling??"
- Files added: `src/lib/burst.ts`, `src/components/motion/SiteBling.tsx` (details in 9.5).
- Files changed: `src/app/(site)/layout.tsx`, `src/components/links/LinksPage.tsx` (SiteBling mounted; /links main opts out of the global burst); `src/app/globals.css` (`.grid-spotlight`); `src/components/sections/Hero.tsx`, `Join.tsx`, `Partner.tsx` (`data-magnet`; Join CTA `data-no-burst`); `Programs.tsx` (ghost glyph per card, turning with scroll); `Advisor.tsx` (ghost glyph behind the portrait; the wrapper is `isolate` so the `-z-10` ghost is not painted behind the section); `Footer.tsx` (letters turn into glyph tiles on hover); `Team.tsx` (tile burst on each switch).
- Verified (production build, 1440x900): screenshots of the spotlight grid and a press burst over About, a program card's ghost glyph, the advisor ghost (after the isolate fix), and a footer letter as a tile; axe 0 critical/serious; no console warnings; lint and build clean.

#### 2026-12-07: Shuffle buttons removed from the glyph mosaics
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "why do we have this pattern colour and random buttons in the hero section?" (they were a nod to the Builder tool's Glyphs panel and read as stray controls).
- Files changed: `src/components/builder/GlyphMosaic.tsx` (no `controls` prop or buttons; a click on the cluster runs a random one of pattern/colours/glyphs with `sfx.palette`; tile cursor label "Shuffle"); `src/components/sections/Hero.tsx`, `Footer.tsx`, `src/components/links/LinksPage.tsx` (prop removed).
- Verified (production build, 1440x900): no buttons left in the hero; a click on a tile changed the cluster's colours/glyphs; lint and build clean.

#### 2026-12-07: Hero text comes back after scrolling to the top; mosaic gaps filled
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the hero with only the mosaic): "scrolling to the top gives this screen, where is the text?"; then (close-up of the mosaic): "why do we have these two tiles missing randomly?"
- Cause (text): G13 again. The takeover timeline is built while the intro still holds the headline lines, kicker, body and buttons at opacity 0; reversing it to the top restored that intro state. Converting to `fromTo` fixed only the tweens starting at 0 (line 1, kicker); later-starting ones (line 2, body, buttons) still came back hidden.
- Fix: the takeover now animates only wrappers the intro never touches: each line sits in a `[data-shear]` wrapper (x/skew), and the whole copy column `[data-hero-copy]` fades as one; wall, statement and chip tweens are `fromTo` with `immediateRender: false`.
- Gaps: the desktop and phone mosaic maps had two deliberate empty cells (copied from the tool's black squares); they are filled now.
- Files changed: `src/components/sections/Hero.tsx`.
- Verified (production build, 1440x900, first visit with "Enter without sound" and a repeat visit): after scrolling to 0.5, 1.2, 2.0, 1.0, 0.4 screens and back to 0, both lines, kicker, body, buttons and mosaic are at opacity 1 with no transform (screenshot); lint and build clean.

#### 2026-12-07: Cursor visible on the Press start screen
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the Press start screen): "the cursor is not visible on this screen".
- Cause: the cursor layer was at z-index 90, under the preloader (100), while the system cursor is hidden site-wide.
- Files changed: `src/components/motion/BuilderCursor.tsx` (layer at `calc(var(--z-preloader) + 10)`).
- Verified (production build, 1440x900, first visit): over Press start the cursor is in lock mode with the reticle visible round the button (screenshot); the dot shows on plain areas; lint and build clean.

#### 2026-12-07: Hero takeover, ASCII field, animated section frames, tile wipes, Builder cursor, new audio
- Agent/tool: Claude Code (Claude Opus 5.5), with one parallel sub-agent for the audio (sound.ts and music.ts only).
- Requested by user: "the hero section lost its charm; I need some crazy animation transition from hero to next section like there was before; I want a lot of bling on the website, crazy animations left and right; the new theme doesn't match the 8-bit audio, need new audio for everything; bring it back, not in the same way but doing something new with what we have now; even better, crazier, cooler; a cursor that changes and behaves differently with components in each section, desktop only".
- Files added: `src/components/builder/AsciiField.tsx`, `src/components/builder/TileWipe.tsx`, `src/components/motion/BuilderCursor.tsx` (details in 9.4 and 9.5).
- Files changed: `src/components/sections/Hero.tsx` (ASCII field behind everything, the pinned desktop takeover with wall and statement, sounds); `src/components/builder/SectionFrame.tsx` (client component with the band animation and turning tile); `src/components/builder/GlyphMosaic.tsx` (faces carry `data-cursor="Flip"`); `src/app/(site)/page.tsx` (four tile wipes); `src/app/(site)/layout.tsx`, `src/components/links/LinksPage.tsx` (cursor mounted); `src/components/sections/Heads.tsx` (`data-cursor-drag` on cards); `src/components/sections/Team.tsx` (`data-cursor-view` on the stage photo); `src/app/globals.css` (cursor rules); `src/lib/sound.ts`, `src/lib/music.ts` (new audio set and track, see 9.3.1).
- Bugs found and fixed during the work: the cursor stored its mode as `data-cursor` on `<html>`, so every element matched `<html>` as a labelled target (tag showed "glyph"/"lock" and the reticle locked to the page corner): renamed to `data-cursor-mode`; the statement faded out before the pin released, leaving an empty screen: it now holds and scrolls away with the hero; a `lines` reference outside its scope in the takeover.
- Verified (production build): takeover frames captured at 0, 0.25, 0.55, 0.95, 1.3, 1.7, 2.1 and 2.45 screens of scroll at 1440x900 (shear, flood, full wall, flip-away, statement, release); every cursor mode over real elements (button lock, tile "Flip", heading I-beam, photo "View", heads card "Drag", plain default) with screenshots; after Press start the new music plays (output peak about 0.03 at 1440 and 390); axe on the whole page at 1440 and 390: 0 critical/serious; no console warnings (one run showed "AudioContext was not allowed to start" warnings that could not be reproduced with an instrumented AudioContext: none is created before a gesture); no horizontal overflow; lint and build clean.
- Not verified: how the new audio sounds (levels only); real phones; frame rate of the ASCII field on low-end hardware (5,000 cells at ~30fps on a 1440 screen).

#### 2026-12-07: Builder favicon and app icons; reference sections updated
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: part of the full AWS Builder rebuild.
- Files changed: `src/app/icon.svg` (the weave instead of the mint chip), `src/app/apple-icon.png` (180px), `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (the weave; maskable at 60% on black), rendered with rsvg-convert; `AGENTS.md` sections 2, 4, 5, 6, 8, 9.2, 9.4, 9.5, 10, 11, 13, 16 rewritten or corrected for the Builder system (earlier changelog entries keep the old wording as history).
- Verified: icons checked visually.

#### 2026-12-07: AWS Builder rebrand, phase 4: /links, warp, 404, admin, share cards
- Agent/tool: Claude Code (Claude Opus 5.5), with three parallel sub-agents (one per area, each limited to its own files; the main session verified and integrated).
- Requested by user: full rebuild of every page in the AWS Builder system.
- Files changed: `src/components/links/LinksPage.tsx` (rewritten look, see the note at the top of 16.1); `src/components/warp/WarpRedirect.tsx` (restyle + canvas palette; all behaviour and sounds kept); `src/components/game/PacketGame.tsx`, `src/app/not-found.tsx` (restyle; game logic, controls, sounds kept; the pickup is a glyph tile); `src/app/admin/layout.tsx`, `page.tsx`, `login/page.tsx`, `links/[id]/page.tsx`, `src/components/admin/{AdminHeader,CopyButton,DeleteButton,LinkForm,ClicksChart}.tsx` (restyle; forms, actions, charts, a11y kept); `src/lib/og.tsx` (rewritten share card, see 13; the second line's accent chip is `nowrap` and the size leaves room for its padding after the first render wrapped "Deploy. / Scale." inside the chip); `src/lib/links/share.ts` (unknown destinations default to orange); `src/lib/gsap.ts` (`whenIntroDone` fires at once on pages without the intro screen: on /links the glyph tiles waited for an intro that never comes and stayed invisible); `src/app/layout.tsx` (Amazon Ember Display no longer preloaded: nothing uses `font-ui` now, and the 404 page warned about unused preloads).
- Files added: `src/assets/og/ember-modern-mono-400.ttf`, `ember-modern-display-400.ttf`.
- Files removed: `src/assets/og/ember-mono-700.ttf`, `ember-display-500.ttf`, `ember-display-700.ttf`; `src/app/fonts/ember-mono-400.woff2`, `ember-mono-700.woff2`; `src/components/hero/PixelRain.tsx`, `Tapes.tsx` (no longer used anywhere).
- Verified (production build): share cards for `/`, `/links`, a short link (WhatsApp, with icon), `/og/game` and an unknown short link render 200 image/png and were checked visually; `/links`, `/warp/whatsapp-invite?preview` and `/press-start` at 1440x900 and 390x844 and `/admin/login` at 1440x900: axe 0 critical/serious, no horizontal overflow, no console warnings; /links shows its glyph cluster (17 tiles desktop, 10 phone); the warp preview reaches Arrived with Replay; the game starts and ends normally; lint and build clean.
- Not verified: the signed-in admin pages in a browser (need a session); real phones; live link previews in WhatsApp/LinkedIn after deploy.

#### 2026-12-07: AWS Builder rebrand, phase 3: every home section
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: full rebuild in the AWS Builder system (same content and features).
- Approach: every section now sits in one shared frame taken from the Builder Talk deck: a hairline header band (glyph tile in the gutter cell + the topic in mono), then content right of a 64px gutter column ruled by a hairline (no gutter on phones). Headlines are Ember Modern Mono at regular weight; highlighted words sit on accent label chips; label chips (white / bright with black mono text) replace badges; hard offset shadows, sticker tilts, pixel-grid backgrounds and outline-text titles are gone; motion is decode (scramble), tile pops and stepped wipes.
- Files added: `src/components/builder/SectionFrame.tsx`.
- Files changed:
  - `src/components/sections/Nav.tsx`: black bar with a hairline, mono links in sentence case, the section marker is a white block with black text, Join is a white button with an arrow; phone menu: black, links as hairline rows with arrows; marker tweens use `overwrite: "auto"` (an opacity tween left a white box after the last section).
  - `About.tsx`: rewritten (statement headline decoding in, "AWS." on an accent chip, three label chips, a hairline grid of the three numbers counting up, the dot-matrix ticker as a strip with white dots, a 3-tile corner cluster).
  - `Programs.tsx`: same sticky stack (G21) but each card is a deck slide (header band with the program's glyph tile, label and "0X / 04"; mono title; first tag as a bright chip, others outlined; visual in a ruled panel); cards rise flat instead of tilting. `site.ts` programs now carry `glyph` + `color` (orange, blue, purple, green) instead of icon/tone.
  - `Team.tsx`: same hold and stepping logic; title "The core team" with the member-coloured chip; roster tiles flat with a white outline when picked and the blinking square in the member's colour; stage = header band (member's glyph tile turning in + "Player 0X / 06"), ruled portrait, name, role as a chip in the member's colour; the scanline takes the member's colour; ghost number drawn with CSS `content` (decorative, out of contrast checks).
  - `Heads.tsx`: same desktop board and phone pan; cards are small slides (glyph tile + role band, portrait, name, focus); the board is a 48px hairline grid and drags move in whole cells; no tilts. `team.ts` heads lost their icons.
  - `Advisor.tsx`: rewritten in the deck's speaker layout (ruled portrait with a white "Faculty Advisor" chip and a glyph cluster on its corner, decoding name, credentials as a hairline row whose glyph tiles turn as a white outline walks across them).
  - `Join.tsx`: rewritten (outline-to-fill title kept; perks as hairline rows with glyph tiles; white CTA card with a glyph cluster; the CTA throws a burst of small glyph tiles).
  - `Partner.tsx`: the partner pass is a white Builder pass (AWS logo cell + weave + "Partner pass" band, stats row, perforation, barcode with an accent scan line, black "Write to us →"); ways to work together as a 2x2 hairline grid with glyph tiles.
  - `Footer.tsx`: black closing slide (Back to top + lockup band with a 5-tile glyph strip, big mono marquee whose letters step up into the accent, outlined mono link pills, legal line, maker credit, 404 game link; bottom padding keeps the floating buttons off the links).
  - `Preloader.tsx`: Press start screen rebuilt as a 3x3 Builder cluster (AWS cell, weave, four glyph tiles popping in) with the label decoding; Press start is a white mono button with a blinking accent square.
  - `ThemePicker.tsx`, `SoundToggle.tsx`: flat black buttons with a hairline.
  - `src/components/about/LedMatrix.tsx`: lit dots white, painted dots in the accent.
- Files removed: `src/components/about/LifeGrid.tsx`, `DeployBar.tsx` (old pixel-kit cells).
- Verified (production build): full-page screenshots at 1440x900 and 390x844 including the Press start screen, the team hold and the heads board/pan; no horizontal overflow; no console warnings (after resolving intro targets up front: delayed intro callbacks used selector strings outside the component scope, which GSAP reported as not found); axe on the whole page at 1440 and 390: 0 violations; lint and build clean.
- Not verified: real phones; 768px.

#### 2026-12-07: AWS Builder rebrand, phase 2: glyph-grid hero
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: full rebuild in the AWS Builder system; hero built around a glyph grid (user's choice over keeping the 3D chip).
- Files added: `src/components/builder/GlyphMosaic.tsx` (a cluster of glyph tiles from a text map: `t` tile, `a` AWS logo cell, `w` weave cell, `.` empty; tiles pop in after the intro in random order, a random tile turns over every 0.9 to 2s (squash to an edge in `steps(3)`, swap glyph or colour, open in `steps(4)`), a fine pointer flips the tile it touches (with the hover tick), and Pattern / Colours / Glyphs buttons reshuffle the whole cluster like the Builder tool's Glyphs panel (each with a note); desktop columns drift up at different speeds as the hero scrolls away; reduced motion: static, buttons still reshuffle instantly); `src/lib/glyph-pattern.ts` (seeded RNG so server and client match, `makeTiles` with no shared colour or glyph family between neighbours, `otherGlyph`, `otherBright`).
- Files changed: `src/components/sections/Hero.tsx` (rewritten: kicker "AWS Student Builder Group · BVCOE", headline "Learn. Build. / Deploy. Scale." in Ember Modern Mono that decodes in line by line, body line, white "Join the group →" and outlined "▶ See programs" buttons in the tool's style; desktop mosaic 8 columns by 8 rows on the right under the nav with the AWS logo and weave in its top row, cell `min(5.6vw, (100svh - 9rem) / 8.6)`; phones/tablets: a 7-column band under the copy; the hero sound on repeat visits stays).
- Files removed: `src/components/three/ChipScene.tsx`, `src/components/hero/Stickers.tsx`, `src/components/hero/CliTicker.tsx` (the old hero scene).
- Dependencies removed: `three`, `@types/three`.
- Verified (production build): screenshots at 1440x900, 1905x963 and 390x844 (mosaic beside the headline on desktop, band under the copy on phones); no horizontal overflow; no console warnings; lint and build clean.

#### 2026-12-07: AWS Builder rebrand, phase 1: foundation (tokens, fonts, brand components)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "you can see how we have a completely new theme; I need a major rework of our existing website as well; you can look at all the assets" (the official AWS Builder design tool, password-protected; the password is never written anywhere in the repo). Decisions (user, via questions): full rebuild of every page in the new system with the same content and features; a glyph-grid hero replacing the three.js chip; the palette button offers the five Builder brights. User: "i hope we will also have a jet black blackest BG" (yes: `#000000`).
- Research (in the browser, logged in): the tool's 69 formats in 17 channels and all 60 template cards were reviewed (LinkedIn, Instagram, X, Facebook, WeChat, YouTube, Reddit, Meetup, Web, Slides incl. the 20-layout Talk deck, Backgrounds, Print, Google Demand Gen, Other). System found: pure black canvas; a modular square grid drawn with grey hairlines; headlines in Ember Modern Mono (regular weight, no bold); body in Ember Modern Display; accent orange `#FF6200`; brights pink `#FF4D8B`, purple `#B052FF`, blue `#0578FF`, green `#6EE750` with deep tones `#A6360D` `#8F0A3E` `#580E98` `#013357` `#3B4400`; 12 glyphs in four families (A chain, B crescent, C node, D arc; steps 1 to 3) shown black on bright square tiles clustered on grid cells; the weave mark (5x5 brights and deep tones) beside the AWS logo (white wordmark, orange smile); community labels such as "Student Builder Group"; coloured mono label chips ("Location / University"); white chips; an ASCII dot-matrix subject.
- Files added: `public/brand/builder/glyphs/{A1..D3}.svg` (12 official glyph shapes, black, viewBox 150), `public/brand/builder/weave.svg`, `public/brand/builder/aws-logo.svg`, `aws-block.svg`, `aws-block-orange.svg` (official logo variants), `src/app/fonts/builder/EmberModernMono-Regular.woff2` (30 KB), `EmberModernDisplay-Regular.woff2` (97 KB); `src/components/builder/Glyph.tsx` (`Glyph`, `GlyphTile`, `GLYPHS`, `BRIGHTS`, `BRIGHT_HEX`), `Weave.tsx`, `AwsLogo.tsx` (inline SVG, wordmark currentColor, orange smile).
- Files changed: `src/app/globals.css` (tokens: canvas `#000000`, raised `#141418`, hairline `#3a3a40`, greys `#5c5c66`/`#a3a3ad`, paper `#ffffff`, live `--accent` default orange + `--accent-ink` black, brights and deep tones as `orange/pink/purple/blue/green(-deep)` colours; `--font-sans` = Ember Modern Display, `--font-mono` = Ember Modern Mono, `--font-ui` = Amazon Ember Display; `font-synthesis: none` so the one-weight faces never fake bold; `.glyph` mask class); `src/app/layout.tsx` (Builder fonts loaded, old Ember Mono dropped; theme colour orange); `src/components/brand/Lockup.tsx` (AWS logo + weave + "Student Builder Group / BVCOE, New Delhi" + crest; same props); `src/lib/accent.ts` (default orange, palette = Orange, Pink, Purple, Blue, Green); 47 files by a mechanical rename (`mint` utility/var to `accent`, tone keys mint>green, amber>orange, magenta>pink, old kit hex values to the Builder ones; tone maps then set by hand: green `#6EE750`).
- Verified: lint and build clean; production screenshots of the whole home page at 1440x900 show the new canvas, fonts, accent and lockup everywhere (section layouts still the old ones: phases 2 to 4 rebuild them).
- Not verified: axe in this intermediate state.
- Follow-ups: phase 2 glyph-grid hero; phase 3 every home section; phase 4 /links, warp, 404, admin and OG cards; then rewrite sections 4 to 10 of this file for the new system.

#### 2026-11-29: New background track "Deploy Rush" (original, fast, euphoric, minor)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: the music from "Dopamine" by Highscore (from 0:25), recreated exactly; declined (it is someone else's song; the agent also cannot hear audio) with two offers (use the real file if they hold the rights, or an original); user: "make an original one, fast euphoric minor with arpeggios"; mid-task: "reduce the volume to half of its current".
- Files changed: `src/lib/music.ts` (rewritten: the composition and arrangement described in 9.3.1; level 0.07, half of the 0.14 it was written at).
- Verified (production build, 1440x900, analyser on the output over a full 52s loop after Press start): RMS steady about 0.04 per two bars with the breakdown dip (0.026 at bars 16 to 17) and back up through the build and climax; max peak 0.23 (before halving); no console errors; lint and build clean.
- Not verified: listening on real speakers (only levels were measured).

#### 2026-11-29: One sound button for effects and music
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "hide the bgm mute button, merge with one single audio mute button".
- Files added: `src/components/motion/Music.tsx` (runs the music, no UI).
- Files removed: `src/components/motion/MusicToggle.tsx`.
- Files changed: `src/lib/music.ts` (own on/off preference removed; plays whenever sound is on); `src/components/motion/SoundToggle.tsx` (accessible name "Sound", covers music); `src/components/motion/ThemePicker.tsx`, `src/components/links/LinksPage.tsx` (BGM button replaced by `<Music />`).
- Verified (production build, emulated iPhone): after Press start music played (peak 0.06); the Sound button silenced it (0) and turning it back on brought it back (0.08); only the Sound and Site colour buttons remain (screenshot); no console errors; lint and build clean.

#### 2026-11-29: Background music quieter
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "lower volume" (right after the music was added).
- Files changed: `src/lib/music.ts` (`LEVEL` 0.32 to 0.16, half as loud; effects unchanged).
- Verified: lint and build clean.

#### 2026-11-29: 8-bit background music
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "can we have an ambient audio always playing as well, following the theme of the website, something 8-bit".
- Decisions: generated live (no files, nothing to license), quiet and sparse so it sits under the effects; starts with Press start (browsers allow nothing earlier); its own "BGM" button so people can keep effects without music; the speaker stays the master switch; home page and /links only.
- Files added: `src/lib/music.ts`, `src/components/motion/MusicToggle.tsx`.
- Files changed: `src/lib/sound.ts` (`AUDIO_READY_EVENT`, `audioGraph()`, `audioRunning()`); `src/components/motion/ThemePicker.tsx` and `src/components/links/LinksPage.tsx` (BGM button beside the speaker).
- Verified (production build, 1440x900, analyser on the output): after Press start the music ran steadily (peaks 0.07 to 0.2 per second over 9s); BGM off went silent within a second, stored `sbg-music=off`, aria-pressed false; BGM on brought it back; speaker off silenced it; button row screenshot (BGM struck through while muted); no console errors; lint and build clean.
- Not verified: real speakers/phones, long-run CPU on low-end phones (about 20 short oscillators per second).

#### 2026-11-29: Warp sound stops after the redirect on phones
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the audio isn't stopping on mobile after redirect".
- Cause: on phones the destination is often an app link (WhatsApp group, Instagram); the app opens but the browser keeps the warp page alive in the background, so the engine voice kept running.
- Files changed: `src/components/warp/WarpRedirect.tsx` (engine stopped before `location.replace` and on Jump now; restarted on a back/forward-cache return); `src/lib/sound.ts` (AudioContext suspended on `pagehide` and when the page is hidden, resumed when visible).
- Verified (production build, emulated iPhone, destination answered with 204 so the page stays alive like an app hand-off): output peak per second 0.27/0.13/0.22/0.25/0.49 through the warp and jump, then 0 from the redirect on; lint and build clean.
- Not verified: a real phone opening WhatsApp.

#### 2026-11-29: Warp engine sound on short-link pages; sounds on /links
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in sound effect on the /<slug> links page as well; warp sound effect needed on it; and also on /links page".
- Decisions: the warp gets a continuous engine that follows the warp speed, countdown blips and a jump sound; it can only be heard after the visitor's first tap or key on that page (browser rule; they arrive from another site), so admins hear it fully via preview + Replay. /links gets the same interface sounds, its own mute button, copy/download and tile-spin sounds. Details in 9.3.1.
- Files added: `src/components/motion/SoundToggle.tsx` (speaker button extracted from ThemePicker).
- Files changed: `src/lib/sound.ts` (`createWarpEngine`, `countTick`, `warpJump`, `arrive`, `copied`, `spin`); `src/components/warp/WarpRedirect.tsx` (engine per frame, ticks, jump, arrival, `SoundFx`); `src/components/links/LinksPage.tsx` (`SoundFx`, toggle, copy/download/spin sounds); `src/components/motion/ThemePicker.tsx` (uses `SoundToggle`).
- Bug found and fixed during the work: on /links the toggle's own `relative` class beat the passed `fixed`, so it sat half off-screen at the bottom-left; it now sits in a fixed wrapper (311,780 at 390x844; 1353,828 at 1440x900).
- Verified (production build): `/warp/whatsapp-invite?preview` at 1440x900, Hold then Resume (a gesture): output peak per 0.5s rose 0.11 > 0.14 > 0.22 > 0.27 > 0.34, jump 0.59, then silence after arrival; Replay shown; no console errors. /links 390x844: Copy link made sound, toggle present, axe 0 critical/serious, no horizontal overflow; lint and build clean.
- Not verified: real speakers/phones; a real redirect (non-preview) with sound, which needs a gesture within the 5 seconds.

#### 2026-11-29: Core team sound back to the original 8-bit pickup
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the old sound on the core team was better".
- Files changed: `src/lib/sound.ts` (`select` restored to the first version: square wave, note then a fifth above after 70ms, C major pentatonic `CHIP_SCALE`, dry; gain 0.09 into the 0.55 master to match the old 0.3 into 0.16). Every other sound keeps the redesign.
- Verified (production build): a core team member change created two square-wave oscillators; lint and build clean.

#### 2026-11-29: "Press start" screen so sound plays from the start
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "is there any way to simulate a fake autoclick so audio plays automatically?" (answer: no; scripted clicks are untrusted and never unlock audio in any browser); then "yes add the press start screen".
- Decisions: the gate appears when the loading counter reaches 100 on the first visit of a session; "Enter without sound" mutes; reduced motion and repeat visits skip it (details in 9.2).
- Files changed: `src/components/motion/Preloader.tsx` (gate buttons, timeline pause, `enter()` with an entered flag, sound on/off, boot sound in the press; fallback now jumps to the gate; overlay is a modal dialog).
- Bugs found and fixed during the work: a `set(pointerEvents: none)` placed at the exit label rendered at the pause point (same time), so the buttons ignored taps; and the "already exited" check compared the playhead with the exit label, which is also the pause point; both replaced (pointer events turned off in `enter()`, an `entered` flag).
- Verified (production build): 1440x900 gate visible with focus on Press start, page behind inert, axe 0 violations on the overlay; Press start played the boot sound (output peak 0.23), finished the intro and removed `inert`; 390x844 "Enter without sound" tap stored `sbg-sound=off` and the speaker button showed off; a repeat visit in the session skipped the screen; screenshots at 390x844 and 360x640 (gate fits, 381 to 493 on 640); lint and build clean.
- Not verified: real phones.

#### 2026-11-29: Sounds start on the first tap (no mute/unmute needed)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "why the sound not playing by default? why do i have to first mute and unmute then only sounds start playing?"
- Cause: the audio was unlocked once, on the first `pointerdown`. On phones a touch `pointerdown` is not a gesture the browser accepts for audio (only `touchend`/`click` are; Safari is similar), so the AudioContext was created suspended and never resumed; the mute/unmute button worked because its `click` resumed it.
- Files changed: `src/lib/sound.ts` (unlock on pointerdown, pointerup, touchend, click and keydown; silent 1-sample buffer for iOS; `resume()` each time until the context runs; deferred intro sound plays after that).
- Verified (production build, emulated iPhone 390x844 with touch taps): context running after the first tap; the menu tap then produced sound (peak 0.23) and the palette tap (0.05) without touching mute; lint and build clean. Headless Chromium is laxer than real phones about autoplay, so the original failure could not be reproduced here.
- Not verified: a real iPhone/Android (note: the iPhone silent switch mutes Web Audio).

#### 2026-11-29: Sound set redesigned (soft, tactile, made here)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "https://bencho.dev/sounds get sound effects for everything from here"; after being told downloads need Bencho Pro and the licence could not be read: "rather create all these sound effects yourself".
- Decisions: nothing taken from Bencho (no files, no preview audio); the whole set re-synthesised in that softer UI style instead of 8-bit chiptune, same events as before (names in 9.3.1).
- Files changed: `src/lib/sound.ts` (new voices, room reverb, compressor, shared 2s noise buffer with random offsets; API unchanged so no caller changed).
- Verified (production build, analyser on the output in headless Chromium): every sound tried produced output with no console errors (boot on first click 0.23 peak, hover 0.06, palette open/pick/close 0.06/0.19/0.08, scroll 0.07, team select 0.17); the easter-egg shower peaked 0.65, so its bells were turned down by half; lint and build clean.
- Not verified: listening on real speakers and phones.

#### 2026-11-29: Scroll whoosh, loading and hero sounds
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in woosh woosh sounds on scrolling up and down as well"; then "loading sound, hero page load sound".
- Decisions: whoosh only on fast scrolling (slow reading is silent), one per flick; load sounds are deferred to the first gesture within 6s because browsers block audio before any interaction (details in 9.3.1).
- Files changed: `src/lib/sound.ts` (`swoosh`, `loadTick`, `boot`, `heroIn`, deferred intro sound, autoplay-policy check); `src/components/motion/SoundFx.tsx` (scroll velocity trigger); `src/components/motion/Preloader.tsx` (counter ticks, boot sound at the wipe); `src/components/sections/Hero.tsx` (hero sound on repeat visits).
- Verified (production build, 1440x900, oscillator and noise sources counted): first visit made no sound before a gesture and the deferred boot sound played on the first click; a fast wheel flick down and one up each made exactly one whoosh; slow wheel scrolling made none; a repeat visit made no sound until a click, then the hero sound; lint and build clean.
- Not verified: how it sounds on real speakers; phones (touch scrolling is native, the velocity trigger still fires).

#### 2026-11-29: Sound effects
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in some very cool sound effects on the website too".
- Decisions (agent): synthesised 8-bit sounds (fits the pixel brand, no files to load or license); on by default but silent until the first tap/click/key (browser rules) and with a mute button next to the palette; hover ticks only for a mouse; no ambient music. Details in 9.3.1.
- Files added: `src/lib/sound.ts`, `src/components/motion/SoundFx.tsx`.
- Files changed: `src/components/motion/ThemePicker.tsx` (sound button, palette sounds), `src/app/(site)/layout.tsx` (`SoundFx`), `src/components/sections/Team.tsx` (member switch and easter-egg sounds), `src/components/sections/Heads.tsx` (drag sounds), `src/components/hero/Stickers.tsx` (drag and spin sounds), `src/components/sections/Nav.tsx` (menu sounds), `src/components/game/PacketGame.tsx` (start, coin, fail).
- Verified (production build, oscillator count instrumented): no sound before the first gesture (hover made 0 oscillators); palette open, colour pick, link hovers and a core team member switch each produced sounds; muting stored `sbg-sound=off` and later hovers/clicks made 0; unmuting removed the key; console 0 warnings/errors; axe on the controls 0 violations; 390 screenshot of the two buttons; no horizontal overflow; lint and build clean.
- Not verified: how it sounds on real speakers/phones (levels may need tuning: master gain in `sound.ts`); iOS silent switch mutes Web Audio by design.

#### 2026-11-29: Site colour palette button
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in a colour palette button so that people can change the colour of theme of the website if they want".
- Decisions (agent): a floating button bottom-right (the phone nav has no room left; reachable by thumb); colours limited to the six kit colours already contrast-checked site-wide; remembered per browser in localStorage; home page only (/links, warp, 404 and admin stay mint); the core team section keeps overriding while held.
- Files added: `src/components/motion/ThemePicker.tsx`.
- Files changed: `src/lib/accent.ts` (base accent + override, `PALETTE`, `setBaseAccent`, `subscribeBaseAccent`, `BASE_EVENT`, `accentBootScript`, reads the saved colour on load); `src/app/(site)/layout.tsx` (boot script, `ThemePicker`); `src/components/sections/Team.tsx` (palette pick clears the kept colour; comment).
- Verified (production build): 1440x900 picking Purple set `--mint` and theme-color to #ad5cff, saved it, marked Purple pressed; Escape closed the panel and focused the button; after reload `--mint` was purple before hydration; the core team still switched to magenta/blue/paper per member while held and returned to purple after; 390x844 panel fits above the button with no horizontal overflow (screenshots at both); picking Mint removed the key and the inline property; axe on the picker 0 violations; lint and build clean.
- Not verified: real phones.

#### 2026-11-29: Jiya Rawat's photo
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: Jiya Rawat's photo (960x1280 WhatsApp JPEG).
- Files added: `public/team/jiya-rawat.jpg` (crop 960x720 from y 256, face at about 38% height, metadata stripped, progressive q82, 100 KB).
- Files changed: `src/content/team.ts` (`photo` on Jiya's head entry); `AGENTS.md` rule 4 and section 15 (user: "push automatically on each change, no need to ask me": every completed change is now committed and pushed without asking).
- Verified: crop checked visually; lint and build clean.

#### 2026-11-29: Phone scrolling back to fully native
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "restore scrolling on mobile to complete normal; it's really messed up the experience on mobile with all the glitchiness".
- Decisions: Lenis no longer handles touch at all (`syncTouch` and `touchInertiaExponent` removed), so phones scroll natively with their own momentum, as before 2026-11-26. Kept: the heads pass dwell (0.35 viewport heights before the pan) and the longer per-card scroll on phones; both are plain scroll lengths and work with native scrolling.
- Files changed: `src/components/motion/SmoothScroll.tsx`.
- Verified: lint and build clean. Not verified: real phone.

#### 2026-11-26: A little more touch glide on phones
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add a little bit more" (after the 1.5 glide was pushed).
- Files changed: `src/components/motion/SmoothScroll.tsx` (`touchInertiaExponent` 1.5 to 1.6: about 230px instead of 160 for a 30px/frame flick).
- Verified: lint and build clean. Not verified: feel on a real phone.

#### 2026-11-26: Some touch momentum back on phones
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "now the momentum is too low, it's painful to scroll on mobile ... add it back in but less".
- Files changed: `src/components/motion/SmoothScroll.tsx` (`touchInertiaExponent` 0 to 1.5: a short glide after release, less than Lenis's default 1.7 and much less than native momentum; `syncTouch` stays on; heads dwell unchanged).
- Verified (production build, emulated iPhone 390x844, CDP touch events): swipes glide after release again; headless touch timing makes the release velocity unrealistically low (glide about 40px after a fast 500px swipe at 1.45, 1.6 and 1.7 alike), so the real amount could not be measured; lint and build clean.
- Not verified: feel on a real phone. Tune with the exponent (higher = more glide, 1.7 is the Lenis default).

#### 2026-11-26: No scroll momentum on phones; heads pass pauses on the first card
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "can we disable the scroll inertia? on mobile it keeps scrolling which is not good for our animations"; "the scroll jacking locks in place the heads card section on mobile, it already passed by Vansh's card and it's never displayed".
- Cause (heads): measured on an emulated iPhone, the pan started exactly when the board locked (x 0 at lock), so the likely cause on a real phone is a momentum fling carrying straight into the pass. Fixed by removing momentum and adding a short hold before the pan.
- Files changed: `src/components/motion/SmoothScroll.tsx` (Lenis `syncTouch: true`, `touchInertiaExponent: 0`); `src/components/sections/Heads.tsx` (`dwell` of 0.35 viewport heights before the pan, rail grows by the same amount; `data-lenis-prevent-touch` removed from the track).
- Verified (production build, emulated iPhone 390x844 with real touch events via CDP): a fast 500px swipe scrolled 487px with the finger and only 14px more in the next 1.15s (stops on release); heads board locked at 210px with the track at x 0 for the first 280px after locking, panning from about 300px on; a swipe on the cards scrolled 301px and panned 120px (2.5 ratio), no glide after; lint and build clean.
- Not verified: a real iPhone or Android (Lenis touch handling replaces native scrolling there; check that it feels right and that pull-to-refresh and the address bar behave).

#### 2026-11-26: Site theme follows the core team member; keep-colour easter egg
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "whenever the core team member card changes the whole website colour theme changes to it"; "add a plain square on the card of the core team members, which will be an easter egg such that when you click it, the colour of the core team member card stays constant after you scroll past the core team section".
- Decisions: the theme follows the member only while the section is held; above and below it the site is mint unless a colour was kept (so the hero is mint on first load). The kept colour lasts until reload (not stored). Pressing the square again releases it.
- Files added: `src/lib/accent.ts`.
- Files changed: `src/components/sections/Team.tsx` (`holding` from the rail trigger's `onToggle`, `kept` state, `setAccent` effect, reset on unmount, the square button on the stage); `src/components/hero/PixelRain.tsx`, `src/components/motion/PixelTrail.tsx`, `src/components/about/LifeGrid.tsx`, `src/components/about/LedMatrix.tsx` (mint fills read `getAccent()`); `src/components/three/ChipScene.tsx` (chip, emissive and spark colours re-read when `accentVersion()` changes); `src/components/sections/Join.tsx` (marching border and chip chase use `var(--mint)`); `src/components/sections/Advisor.tsx` (tile highlight outline `var(--mint)`); `src/components/sections/Nav.tsx` (active link colour mixed 28% towards white); `src/components/sections/Footer.tsx` (lockup second line at full strength).
- Verified (production build, 1440x900): `--mint` while stepping through the hold went #00e582, #ad5cff, #ff57e9, #42b4ff, #ff9900, #f2f4f5 (Samyak to Aamir), with the nav progress bar and theme-color meta matching; after the section with nothing kept it returned to mint; pressing the square on Arya (aria-pressed true) kept purple below the section, in Join and back at the hero (screenshots: Join and hero in purple, the 3D chip purple); axe colour contrast on the whole page with each of the six accents: 0 violations (after fixing the nav active link at 3.41 and the footer lockup line at 3.47 in purple); lint and build clean.
- Not verified: phones (same code path), real devices.

#### 2026-11-26: More scrolling per card on phones (core team and heads)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "increase the scrolling effort amount on core and head cards in mobile; should have to scroll more to move to the next card".
- Files changed: `src/components/sections/Team.tsx` (`STEP_VH_MOBILE = 1`: below 1024px each member holds for a full viewport height of scroll instead of 0.6; desktop unchanged); `src/components/sections/Heads.tsx` (`EFFORT = 2.5`: the phone pan takes 2.5px of scroll per px of sideways movement instead of 1; rail and trigger end scaled to match).
- Verified (production build): 390x844 core team step 844px per member (was about 506), all six in order; 1440x900 step still 540px; heads at 390x844: 3103px of scroll for a 1241px pan (was 1241), track moved linearly (-248 per 20%) with the board held at 210px, released at the end; lint and build clean.
- Not verified: feel on a real phone.

#### 2026-11-26: Core team hold keeps the title on screen; plain square marker
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot at about 1905x963): the "P1" tag should be "just a square empty"; "the scroll locks at the wrong place, the core team text goes up and there's a lot of dead space in the bottom of the screen".
- Cause: only the members' panel was sticky (at 96px), so the "Core Team" title and paragraph scrolled away and the panel sat at the top with empty space below it.
- Files changed: `src/components/sections/Team.tsx` (the sticky element now wraps the title, paragraph and members; its `top` is computed on refresh to centre it under the nav, or bottom-align it when it is taller than the screen; title to members gap `mt-8 lg:mt-12`; the P1 tag replaced by a 12px mint square that pops in and blinks); `src/app/globals.css` (comment).
- Verified (production build): stepping through the hold at 1905x963, 1440x900, 1280x720, 390x844 and 360x640 showed all six in order with the title and members held together (title top fixed at 127/114/101 where it fits); the panel's lowest edge stayed on screen for every member (883/900, 843/844, 628/640); screenshots at 1905, 1280 and 390; axe 0 violations on `#team`; lint and build clean.
- Known: on screens shorter than the whole section (1280x720, 360x640) the top of the "Core" title sits under the nav while held, so the members stay fully visible.

#### 2026-11-26: Core team holds until every member has been shown
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "it's possible for a person to scroll past to the heads without seeing everything about the core team ... ALL CORE MEMBERS should be shown before the user can move past this section in any way".
- Decisions: the attract mode (5.5s timer, Pause button, 22-block bar) is gone; scroll now drives the member shown (CSS sticky rail, G21, no ScrollTrigger pin). The panel was compacted so it fits on short screens: one row of photo tiles on phones, smaller rows on desktop, shorter portrait on phones. Clicking or arrowing to a tile scrolls to that member's step. Not prevented: in-page nav links (Partner, Join) and keyboard Tab can still jump past; trapping those would break navigation and accessibility.
- Files changed: `src/components/sections/Team.tsx` (rail + sticky panel, scroll-mapped `active`, progress counter and blocks, compact roster and stage, attract mode and its IntersectionObserver/hover state removed; "/ 06" text from `grey-500` to `grey-300` after axe flagged 2.98:1); `src/lib/scroll.ts` (`scrollTarget(y, instant)`).
- Verified (production build): stepping the scroll through the rail at 1440x900, 1280x720, 390x844 and 360x640 showed Samyak, Arya, Pakhshi, Chetna, Tanisha, Aamir in order with the panel held at 96px (desktop) / 80px (phones) and fully on screen, then released after Aamir; clicking tile 5 scrolled to Tanisha with the panel still held; Home from tile 5 went back to Samyak with focus on tile 1; reduced motion: the same six in order, a click switches instantly; axe 0 violations on `#team` at 1440 and 390 (after the contrast fix); no horizontal overflow; screenshots at 1280 and 390; lint and build clean.
- Not verified: real-phone feel of the hold (the same sticky approach as the heads pass).

#### 2026-11-26: Heads section; core team becomes a character select
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "need a section for heads as well" (Vansh Tyagi "EM + Logistics Head, better title please" with a photo; Bhumika Rawat "CnD Head" with a HEIC photo; placeholder for Gaurangi Chawla, Design Head; her photo followed mid-task), "make it interesting too, with a lot of bling". Mid-task: "replace the heads component for team and team for heads, since Heads are working under Team and the heads component is looking cooler"; then "jiya rawat head of outreach placeholders, SM head to be decided as well".
- Decisions (user, via questions): CnD = Content & Documentation; Vansh's title "Event Operations Head". Agent: other titles follow the same "X Head" pattern ("Outreach Head", "Social Media Head", "Design Head"); the unfilled Social Media Head is a `tbd` card, not a made-up name.
- Files added: `src/components/sections/Heads.tsx` (the former Team board and mobile pan, now for the heads: five spots, board 58rem, role with icon, `?` monogram for `tbd`, no lead badge or links); `public/team/vansh-tyagi.jpg`, `public/team/bhumika-rawat.jpg`, `public/team/gaurangi-chawla.jpg` (cropped 4:3, 960x720, metadata stripped).
- Files changed: `src/components/sections/Team.tsx` (rewritten as the character select described in section 5); `src/content/team.ts` (`Head` type, `heads` array); `src/app/(site)/page.tsx` (Heads after Team); `src/app/globals.css` (`team-blink` keyframes for the P1 tag); `src/lib/seo.ts` (heads in the image list and JSON-LD members, `tbd` excluded); `src/app/llms.txt/route.ts` (Heads and Faculty advisor headings).
- Verified (production build): 1440x900 screenshots of both sections; attract mode moved Samyak to the next member after 5.5s; keyboard End on the first tab selected and focused the last one and stopped attract mode; stage stays in view beside the six-tile roster; heads board cards all inside the 1361x928 board; 390x844 screenshots (3x2 roster, heads pass), heads board held at 210px while the track moved 1:1 then released; reduced motion: no Pause/bar, all tiles, stage and cards at opacity 1, tabs still switch, track scrolls natively; axe 0 violations on `#team` and `#heads`; no duplicate ids; no horizontal overflow at 1440 and 390; `/llms.txt` lists the heads; lint and build clean.
- Not verified: 768px; real phones.
- Follow-ups (user): photo for Jiya; the Social Media Head's name (set `name`, `focus`, drop `tbd` in `team.ts`).

#### 2026-11-24: Advisor title: Dean of Research and Development, BVCOE, New Delhi
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the advisor name and role): "here also add Dean of R&D BVCOE New Delhi", then "full form Research and Development".
- Files changed: `src/content/team.ts` (`Advisor.title` = "Dean of Research and Development, BVCOE, New Delhi"; "R&D" spelled out in the bio and the credential tile); `src/components/sections/Advisor.tsx` (title line above the President line, same style, `mt-2` between them); `src/app/llms.txt/route.ts` (title in the advisor line); `src/lib/seo.ts` (JSON-LD `jobTitle` lists title and role).
- Verified (production build): screenshots at 1440x900 and 390x844 (title wraps to two lines on phones); no horizontal overflow; axe 0 violations on `#advisor`; `/llms.txt` shows the title; no "R&D" left in `src/`; lint and build clean.

#### 2026-11-24: College crest in the lockup
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in the college logo as well just like it's added in the optica website" (optica's nav: club logo, thin divider, Bharati Vidyapeeth crest).
- Files added: `public/brand/mark/bvp.png` (optica's `college-logo.png` 1251x600, trimmed, resized to 375x180, metadata stripped, 56 KB).
- Files changed: `src/components/brand/Lockup.tsx` (divider + crest after the AWS logo via `next/image`; `college`, `collegeClassName` props; crest group `shrink-0`); `src/components/sections/Nav.tsx` (`collegeClassName="max-[359px]:hidden sm:max-lg:hidden"`); `src/app/not-found.tsx`, `src/components/admin/AdminHeader.tsx`, `src/app/admin/login/page.tsx` (`collegeClassName="max-sm:hidden"`). Details in 6.3.
- Verified (production build): nav at 320, 360, 390, 640, 768, 1024, 1440, top of page and with the scrolled logo plate: crest 58x28 on phones and 75x36 from 1024, hidden at 320, 640 and 768, never overlapping the nav bar (smallest gap 27px at 360 plated), no horizontal overflow; /links, warp preview, 404, admin login and footer at 320/390/640 without overflow or squeeze; screenshots at 1440 and 390 (nav) and 1440 (footer on mint); axe on the header 0 violations; lint and build clean.
- Not verified: OG images (unchanged; they carry the AWS logo only).

#### 2026-11-23: Warp countdown counts cleanly 5 4 3 2 1
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the timer on the link countdown page is a little glitchy; it shows digits going forward then suddenly backwards, not smooth 5 4 3 2 1; why is that?"
- Cause: `punch()` in the warp page deliberately flashed two random digits (50ms each) before landing on each real number, as a glitch effect, so a tick from 4 to 3 could show 8 and 1 on the way.
- Files changed: `src/components/warp/WarpRedirect.tsx` (no random digits: the real number is set at once and drops in from above in `steps(4)` with the existing kick; the digit span is `inline-block`).
- Verified (production build, 390x844, temporary link `zz-count` deleted afterwards): recording every text change of the digit from first paint gave exactly 5, 4, 3, 2, 1 at about one-second intervals; lint and build clean.

#### 2026-11-23: Every Join button opens the WhatsApp invite
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "in all the join buttons on the website set it to https://awssbg-bvcoe.vercel.app/whatsapp-invite".
- Files changed: `src/content/site.ts` (`joinUrl` set to that URL; it feeds the hero "Join the group", the Join section's "Join the group" and `/llms.txt`); `src/components/sections/Nav.tsx` (the nav "Join" button now links to `site.joinUrl` in a new tab instead of scrolling to `#join`; it still closes the phone menu).
- Verified (production build): the home page HTML has exactly three links to the invite (nav Join, hero, Join section), all `target="_blank" rel="noreferrer"`; `/llms.txt` lists it; lint and build clean.
- Not verified: that the `whatsapp-invite` short link exists and is on in the production admin (the URL is a short link on this site, so it goes through the warp page).

#### 2026-11-12: /links ribbons no longer cut; less space above them
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot at about 1540px wide): "this ribbon is being cut; also there is too much space above the ribbons".
- Cause: the tapes sat in a 130px strip with `overflow: hidden`; the tilted tapes rise and fall about 3vw at their ends, so the mint tape's raised right end and the purple tape's lower edge were sliced flat. The strip also started after a 24 to 32px margin plus a 24px inner offset.
- Files changed: `src/components/links/LinksPage.tsx` (strip `-mt-4`, height `clamp(140px,11.5vw,185px)`, no overflow clipping, tapes at `top-[max(0.5rem,2vw)]`; content top padding `pt-6 lg:pt-8`).
- Verified (production build): tape boxes against header and title tiles at 1540x900 (tapes 31 to 239, tiles from 261), 1280x800 (35 to 223, tiles 231), 768x1024 (42 to 194, tiles 216) and 390x844 (47 to 179, tiles 216); screenshots at 1540, 1280, 390 show both tapes whole; no horizontal overflow.

#### 2026-11-12: Share cards for every route and every short link
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "i hope you added proper opengraph image generation for each kind of link as well; link all the routes on the website covered; as well as for all the links that i add for redirection".
- Decisions: short-link previews now show our per-link card (title, destination, logo) instead of the destination's own preview (link-preview crawlers get the warp page's metadata instead of a 307); search bots and scripts keep the 307; admin pages keep the site card (private, noindex).
- Files added: `src/app/warp/[slug]/opengraph-image.tsx`, `src/app/warp/[slug]/twitter-image.tsx`, `src/app/og/game/route.tsx`, `src/lib/links/share.ts`.
- Files changed: `src/lib/og.tsx` (optional `icon` tile instead of the chip), `src/lib/links/icon.ts` (`findOgIcon`), `src/lib/links/validate.ts` (`isPreviewBot`, `og` reserved), `src/proxy.ts` (preview crawlers rewritten to the warp page), `src/app/warp/[slug]/page.tsx` (`generateMetadata` per link), `src/app/not-found.tsx` (description, Open Graph and Twitter card for the 404 game).
- Verified (production build, temporary `zz-*` links deleted afterwards): WhatsApp, Discordbot, Twitterbot and LinkedInBot UAs get 200 with `og:image` = `/warp/{slug}/opengraph-image`, title "Workshop sign-up | AWS SBG BVCOE", `og:title`, `og:description`, `og:url` = the short link, `twitter:card summary_large_image` and `twitter:image`; curl and Googlebot get 307; a browser UA still gets the warp page; `?direct` 307; WhatsApp HEAD 200; preview visits recorded as `bot`; cards rendered for a Google Form (purple, Forms logo, "on Google Forms"), a WhatsApp group (3-line title), Builder Center (redundant line dropped), Instagram with no title (`/zz-ig on Instagram`, PNG fallback for its WebP icon), a long title (word-boundary wrap) and an unknown slug ("This link has ended."); `/og/game` and the 404 page's `og:image`; `/links/opengraph-image` 200; lint and build clean.
- Not verified: real WhatsApp/Discord/X/LinkedIn previews (need the deployed domain; WhatsApp caches previews per URL, so re-test with a new link after deploying).

#### 2026-11-12: Hero chip rebuild: full revolution, then reassemble
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the hero chip): "this in the hero section opens and then closes; make the cubes make a full revolve and then rearrange into the logo".
- Files changed: `src/components/three/ChipScene.tsx` (rebuild pulse rewritten as described in section 10: lift onto a ring, full clockwise revolution with a full tumble per cube, clockwise one-by-one landing with overshoot; every 6.5s instead of 5.5s, 2.6s instead of 1.4s; click plays the same; scroll burst unchanged).
- Verified (production build, 1440x900): frames after a click at 0.25, 0.7, 1.15, 1.6, 1.95, 2.25 and 2.7s show lift, tumbling orbit, landing in clockwise order and the finished logo; ring radius reduced after the first pass so no cube leaves the card; the automatic cycle runs the same sequence; lint and build clean.
- Not verified: low-end GPU cost (same 32 instances, no extra draw calls).

#### 2026-11-12: Warp preview in admin; /links page
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add a preview option in admin to see the warp page; also add in a very very very blingy /links page which can be controlled similar to optica website; only functionality to be seen from there, not design; crazy blingy and awesome looking design".
- Decisions: optica's features carried over (title, description, featured pinned to top, show/hide while keeping the short link, admin order, QR of the page with download); optica's icon picker replaced by our automatic destination icons; cards go through `/{slug}?direct` (counted, no countdown); `listed` defaults to off; added Copy link and native Share to the QR card.
- Files added: `db/migrations/002_links_page.sql`, `src/app/links/page.tsx`, `src/app/links/opengraph-image.tsx`, `src/app/links/twitter-image.tsx`, `src/components/links/LinksPage.tsx`.
- Files changed: `src/lib/links/validate.ts` (title, description, listed, featured), `src/lib/links/repo.ts` (columns in create/update, `getLinkBySlug`, `listPageLinksForAdmin`, cached `getPageLinks`, `moveLink`, `LINKS_PAGE_TAG`), `src/app/admin/actions.ts` (`updateTag` on every write, `moveLinkAction`), `src/components/admin/LinkForm.tsx` (card fieldset), `src/app/admin/page.tsx` (On /links order section, badges, Preview button), `src/app/admin/links/[id]/page.tsx` (new fields, Preview warp button), `src/app/warp/[slug]/page.tsx` (`?preview`, admin preview of inactive links), `src/components/warp/WarpRedirect.tsx` (preview mode: Arrived, 0, Replay, copy), `src/app/sitemap.ts` (/links), `src/lib/db.ts` (`cache: "no-store"`, G22).
- Database: migration 002 applied to the Neon database (additive columns; the one existing link is unchanged and unlisted).
- Bug found and fixed during the work: a rebuild served the /links data from the first build because Next's fetch cache had stored Neon's HTTP response (G22); verified fixed by changing the database, rebuilding and seeing the change.
- Verified (production build, real database; temporary `zz-*` links and a temporary local-only admin session (`zz-tester`, allowlisted only on the local server via an env override) were created and deleted afterwards): admin On /links list in page order, moving a link up re-ordered the list and /links at once (updateTag), up disabled at the featured boundary, 7 Preview links; /links at 1440x900 and 390x844 (screenshots: tiles, tapes, featured card, cards with logos, QR pass, socials), cursor tilt/hover state, no horizontal overflow, axe 0 violations (390), tapping a card went `/zz-ig?direct` -> Instagram, reduced motion shows every card at opacity 1, unlisted/disabled links absent; preview of `/warp/zz-wa?preview` as admin stayed on the page after 6.8s with Arrived, 0, Replay and the preview status text, Replay restarted the countdown; lint and build clean.
- Not verified: Share button (only rendered where `navigator.share` exists; headless Chromium has none), Download QR output file, real-device feel.
- Follow-ups (user): in /admin, tick "Show on /links" and add titles for the links that should appear; set `NEXT_PUBLIC_SITE_URL` so the QR points at the real domain.

#### 2026-11-12: Destination logo on the warp page
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in icon/favicon/something such that you can see the logo of thing we are being redirected to; most common links: AWS Builder Center, Google Forms, WhatsApp, Instagram sometimes".
- Decisions: icons are fetched server-side (privacy: no visitor request to Google or the destination) and only for real short links (no open proxy); the Google favicon service alone gave 16 to 32px icons for Builder Center, WhatsApp and Forms, so the page's own declared icons are preferred; Google product pages (a form or doc answers our server with a sign-in/error page showing the generic "G") are pinned to Google's official product artwork (`gstatic.com/images/branding/product/2x/<product>_2020q4_96dp.png`); friendly names for common destinations.
- Files added: `src/lib/links/destination.ts`, `src/lib/links/icon.ts`, `src/app/warp/[slug]/icon/route.ts`.
- Files changed: `src/app/warp/[slug]/page.tsx` (name, icon URL with version); `src/components/warp/WarpRedirect.tsx` (`DestinationIcon` tile with letter fallback in the To row; icon in the closing flash; To label centred).
- Verified (production build, real database, temporary `zz-*` links deleted afterwards): icons served for Builder Center (its SVG), a Google Form (official 192px Forms icon), a WhatsApp group and wa.me (WhatsApp SVG), Instagram (180px), LinkedIn (64px via fallback); example.com has none and shows the "E" tile; unknown slug 404; icon responses carry the sandbox CSP and a 1-day/7-day cache; screenshots of the card for each (390, 360, 1440 wide) and of the flash showing the WhatsApp logo; no page scroll or sideways overflow; axe 0 violations; To label and tile centred (602px both).
- Not verified: a real Google Form URL (only a dummy form ID; the pinned icon makes the result the same); behaviour when a destination is slow (icon fetch times out after 3.5 to 4s per step, the page itself never waits for it).

#### 2026-11-12: Warp page design polish
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "just ensure the design is polished and does not look vibe coded".
- Decisions (agent): the first version had many floating translucent label boxes, a multicolour canvas that broke the brand's one-accent rule, and a stepped outline/fill digit that read as a glitch. Rebuilt around one idea: a single "warp pass" card (Partner-section ticket language) holding route, progress and controls; solid digit with the brand's hard offset shadow; canvas restrained to mint/paper/grey with rare kit-colour sparks and a mint-only tunnel; chromatic split and shake only near the end; removed the "Warp drive engaged" badge and duplicate labels.
- Files changed: `src/components/warp/WarpRedirect.tsx` (HUD rewritten as described in 16.1; canvas palette, density, ring count/width, glow and shake toned down).
- Verified (production build, temporary link `zz-warp`, deleted afterwards): screenshots at 1.2s, 3.6s and 4.7s (1440x900) and on 390x844, 360x640 and 768x1024; no page scroll, no sideways overflow, no overlap between corner brackets and the HUD or the card's shadow, and both buttons a single 48px line at 320x568, 360x640, 375x667, 390x844, 768x1024 and 1440x900; axe 0 violations (390x844).
- Bugs found and fixed during the work: the WARP readout touched the top-right bracket on phones; "Jump now" wrapped to two lines at 360px while held; the helper line left a one-word last line.

#### 2026-11-12: Warp countdown page for short links
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in a very blingy 5 second countdown page before redirection, such that there is a crazy warp animation that keeps going faster and faster and at the end of the warp the link is redirected; also add a manual click this button if not redirected thingy; very funky, not generic; equally good on mobile".
- Decisions: bots and preview crawlers still get the 307 (so shared short links preview the destination); people get a rewrite, not a redirect, so the URL stays the short link; added Hold/Resume (and Escape) so people can check the destination before leaving.
- Files added: `src/app/warp/[slug]/page.tsx`, `src/components/warp/WarpRedirect.tsx` (details in 16.1).
- Files changed: `src/proxy.ts` (rewrite for people, 307 for bots/HEAD/no UA/`?direct`; device class computed once); `src/lib/links/validate.ts` (`warp` reserved).
- Verified (production build, real database, temporary link `zz-warp` to example.com, deleted afterwards): curl and WhatsApp UA get 307 to the target; iPhone UA gets 200 with the page, `private, no-store` and `noindex`; `?direct` gets 307; in Chromium the page redirected 5.2s after navigation start (1440x900); Hold kept the page for 3s, Resume finished the remaining time (1.6s); reduced motion redirected at 5.7s from navigation start; axe 0 violations (390x844, held); no page scroll or sideways overflow at 360x640, 375x667, 390x844, 1280x720, 1440x900; no overlap between corner brackets and HUD; clicks recorded for both paths (mobile, desktop, bot); screenshots at 1.2s, 3.5s and 4.45s (desktop) and on phones.
- Bug found and fixed during the work: on phones the corner brackets covered the chip, the WARP pill and the helper line (smaller brackets, more padding); on 360x640 the page was 45px taller than the screen (digit size capped by height, tighter short-screen spacing).
- Not verified: real-device GPU cost on low-end phones; Safari.

#### 2026-11-12: SEO: robots.txt, sitemap, structured data, manifest, icons, llms.txt
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in robots.txt sitemap generation and everything seo related so i can get this crawled and increase reach as much as possible".
- Files added: `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/manifest.ts`, `src/app/llms.txt/route.ts`, `src/app/apple-icon.png`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, `src/lib/seo.ts` (details in section 13).
- Files changed: `src/app/layout.tsx` (keywords, category, robots/googleBot directives, verification env vars, formatDetection, `lang="en-IN"`); `src/app/(site)/page.tsx` (JSON-LD script); `src/lib/links/validate.ts` (`icons`, `apple-icon`, `llms` reserved).
- Decisions: sitemap lists only `/` (anchors are not URLs; `/press-start` and 404 are noindex; admin is private); JSON-LD states only facts already on the page.
- Verified (production build, local): `/robots.txt`, `/sitemap.xml` (8 images), `/manifest.webmanifest`, icons, `/apple-icon.png`, `/llms.txt` all 200 with correct types; head has manifest, apple-touch-icon, robots, googlebot, keywords, category, canonical, format-detection; JSON-LD parses (Organization, 7 members, logo, 2 sameAs); lint and build clean.
- Not verified: Google Rich Results Test and Search Console (need the live domain).
- Follow-ups (user): set `NEXT_PUBLIC_SITE_URL` to the final domain on Vercel; verify the domain in Google Search Console and Bing Webmaster Tools (set the two verification env vars or use DNS verification) and submit `/sitemap.xml`; link the site from the Instagram and LinkedIn bios.

#### 2026-11-12: Programs stack held with CSS sticky (no jump on phones)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: apply the mobile team fix to the Programs cards too ("fix them too").
- Cause: same as G21: the stacked cards used ScrollTrigger `pin`, which applies a frame late under phone momentum scrolling.
- Files changed: `src/components/sections/Programs.tsx` (pin timelines removed; cards get `motion-safe:sticky motion-safe:top-0`; a zero-height `[data-stack-mark]` before each card (rendered in a `Fragment`) is the trigger for the tilt-in and the scale/shade timelines). Reduced motion: no sticky, no animation, as before.
- Verified (production build, 390x844 emulated phone and 1440x900, scripted scroll positions at each marker and half a screen either side): each card sticks at top 0 until the next covers it; covered cards reach scale 0.92 and shade 0.65 exactly when the next card arrives (same values as the pinned version); the stack leaves together and Team follows directly (Team top equals the last card's bottom); no horizontal overflow; screenshot at 390. On 390x844 the first card is 849px tall, so its last 5px scroll under the next card (same as before).
- Not verified: real-device feel (synthetic touch gestures are unreliable in headless Chromium).

#### 2026-11-12: Mobile team pan: no more bounce or rubber banding
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the scroll jacking in mobile causes weird rubber banding effects of animation and the momentum of scroll as well messes up the animations".
- Cause: (1) the board was held with a ScrollTrigger `pin`; phones run momentum scrolling on the compositor thread, so the JS pin switched to `position: fixed` a frame or more late and the board jumped at the start and end (G21); (2) `scrub: 0.5` made the cards trail the finger and keep sliding after a fling stopped, which read as rubber banding.
- Files changed: `src/components/sections/Team.tsx` (mobile branch: board is CSS sticky inside a new `[data-board-rail]` wrapper sized on `refreshInit`; pan trigger on the rail with `scrub: true`; `ScrollTrigger` imported; `mt-14` moved from the board to the rail). Desktop and reduced-motion paths unchanged (the rail has no styles there).
- Tried and dropped: `ScrollTrigger.normalizeScroll` on touch devices (would hijack all touch scrolling and is not designed to run alongside Lenis).
- Verified (production build, emulated 390x844 touch phone, scripted scroll positions): board top stays at 205px for the whole pass, track `x` equals the scroll offset in the same frame (+150 scroll = -150 x), board releases after -1546px, progress bar fills, no horizontal overflow; screenshot mid-pan; desktop 1440 card positions identical to a fresh load after resizing from mid-pan on mobile; lint and types clean.
- Not verified: real-device feel (headless Chromium's synthetic touch gestures did not scroll the page reliably, even on the previous build, so flings could not be measured). Try it on an iPhone and an Android phone.

#### 2026-11-11: AWS logo on the Open Graph images
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in aws logo in all opengraph images as well".
- Files changed: `src/lib/og.tsx` (`awsLogo()` loads the official SVG, strips the template stylesheet and class, sets the fill to paper and returns a data URI; top row is now logo, divider, kicker). All OG/Twitter images go through `renderOg`, so every route gets it (today `opengraph-image.tsx` and `twitter-image.tsx` at the root, inherited by all pages).
- Bug found and fixed during the work: the first render drew the logo almost invisible because the SVG's `MsftOfcThm_Text1_Fill_v2` class (fill `#151D25`) overrode the `fill` attribute; in the footer position it also sat on the amber block, so it moved to the top row.
- Verified (production build): `/opengraph-image` and `/twitter-image` 200 image/png, 72 KB; render checked visually (logo white, clear of blocks and chip); lint and build clean.

#### 2026-11-11: Tanisha's photo replaced
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "crop and update the picture for tanisha" (new 3024x4032 photo).
- Files changed: `public/team/tanisha-kaur.jpg` (crop 1600x1200 from (558,1431) of the original, face at about 37% height, resized to 960x720, JPEG q82 progressive, no EXIF, 66 KB; same path, so `team.ts` unchanged).
- Verified: crop checked visually; EXIF empty.

#### 2026-11-11: Partner link in the nav, mobile menu, centred barcode
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add partner link in the navbar as well"; mid-task (screenshot): "make it so the bar code is always centered".
- Decisions: the phone bar had no room for a fifth link, so below 768px the section links moved into a full-screen menu (Join stays in the bar).
- Files changed: `src/content/site.ts` (`nav` gains Partner); `src/components/sections/Nav.tsx` (Menu button, full-screen menu overlay, links `hidden md:flex`, Join closes the menu); `src/components/sections/Partner.tsx` (barcode box `w-fit mx-auto max-w-full`: centred, and the scan line no longer runs into empty space past the bars).
- Verified (production build): 390x844 menu opens (`aria-expanded=true`, focus on About), tapping Partner closes it and lands on `#partner`, Escape closes and returns focus to the button; 768x1024 full nav fits (ends 721 of 753), Menu button hidden; 1440x900 Partner link highlighted while in the section; axe 0 violations on `header` and `#site-menu`; barcode centre equals the CTA centre at 1440 (306px) and 390 (188px); scan line stays within the 282px bars.
- Not verified: real touch devices; 640 to 767px visually.

#### 2026-11-11: Sponsorship and collaboration section; club email
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in a sponsorship reachout section cum collaboration section as well". Decisions (user): contact by email link, section after Join; email `awssbg.bvcoe@gmail.com`, also in the footer.
- Files added: `src/components/sections/Partner.tsx`.
- Files changed: `src/content/site.ts` (`contactEmail`, `PartnerWay` type, `partnerWays`); `src/app/(site)/page.tsx` (Partner after Join); `src/components/sections/Footer.tsx` (email pill and "Partner with us" pill).
- Verified (production build): 1440x900 screenshot of the section; mailto `mailto:awssbg.bvcoe@gmail.com?subject=Partnership%20with%20AWS%20Student%20Builder%20Group%2C%20BVCOE`; footer email link present; axe 0 violations on `#partner` and `footer`; 390x844 screenshot, no horizontal overflow.
- Not verified: 768px, reduced-motion visual pass.

#### 2026-11-11: Faculty advisor section given more motion
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in some bling here as well" (the faculty advisor section).
- Files changed: `src/components/sections/Advisor.tsx` (rewritten; details in section 5: corner brackets, credential stickers with float + pointer parallax, ghost chip, scroll drift, name glitch loop, walking tile highlight, hover icon step).
- Bug found and fixed during the work: the name broke mid-word ("Pu / ri") on phones once split into chars; now split into words and chars (G20).
- Verified (production build): 1440x900 screenshot shows stickers, corners, ghost chip and the tile highlight; axe 0 violations on `#advisor`; console clean; 390x844 no horizontal overflow, name lines "Dr. Yugnanda" / "Puri".
- Not verified: 768px, reduced-motion visual pass.

#### 2026-11-11: Faculty advisor portrait made smaller
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the image is too big of the faculty advisor, reduce size both on mobile and on desktop".
- Files changed: `src/components/sections/Advisor.tsx` (portrait wrapper `max-w-[15rem] sm:max-w-[17rem] lg:max-w-[21rem]`, left-aligned with `ml-2`/`lg:ml-4`; grid 4/8 instead of 5/7; image `sizes` updated).
- Verified (production build): photo 332x406 at 1440x900 (was about 560 wide; the name now fits one line) and 230x281 at 390x844 (was about 343 wide); no horizontal overflow; screenshots at both.

#### 2026-11-11: Faculty advisor section
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "there is a faculty advisor section in optica website, dr. puri is the faculty advisor for this club as well, add in everything from there to here following the design guidelines in here, a separate section in/after team for her". Mid-task: "remove founded bvp optica".
- Decisions: content ported from `~/projects/optica-website/src/components/home/FacultyAdvisorSection.tsx` (name, IIC role, credentials, photo) and restyled to this site's system; the Optica bio and the Optica-themed quote were not carried over (bio rewritten from the same facts; no quote invented); "Founded BVP Optica in 2019" and the "since 2019" bio line removed at the user's request. Not added to the nav.
- Files added: `src/components/sections/Advisor.tsx`; `public/team/yugnanda-puri.jpg`.
- Files changed: `src/content/team.ts` (`Advisor` type and `advisor` data); `src/app/(site)/page.tsx` (section after Team).
- Verified (production build): 1440x900 screenshot (portrait, stamp, name, role, bio, three tiles in one row); 390x844 screenshot, no horizontal overflow; axe 0 violations on `#advisor`; no Optica wording in the section (only "Optical Communication" in her Ph.D. title).
- Not verified: 768px, reduced-motion visual pass.

#### 2026-11-11: CLI sticker commands shortened so they never bleed
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of `aws lambda invoke --function-name hello out.json` running past the sticker): "this bleeds as well.. change the string don't make the box bigger".
- Files changed: `src/components/hero/CliTicker.tsx` (`aws lambda invoke --function-name hello out.json` to `aws lambda list-functions`; `aws s3 sync ./site s3://builders-bvcoe` to `aws s3 sync ./site s3://bvcoe`; comment stating the 30-character limit).
- Verified (production build, 1440x900): with each long command set, the cursor ends 260px into the 352px sticker (the old Lambda line reached 398px).

#### 2026-11-11: AWS logo added to the lockup and the phone hero
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in the aws logo as well in the navbar/landing page or hero section or somewhere"; the user also sent a raster of the logo. The vector from the official SBG presentation template was used instead (same mark, crisp at any size).
- Files added: `public/brand/mark/aws.svg`.
- Files changed: `src/components/brand/BrandIcon.tsx` (`aws` name, ratio 300.73/179.82, served from `/brand/mark/`); `src/components/brand/Lockup.tsx` (divider + AWS logo; `aws`, `awsClassName`, `textClassName` props); `src/components/sections/Nav.tsx` (uses `textClassName`/`awsClassName` instead of the old `[&>span:last-child]` selector, which would now have hidden the logo); `src/components/sections/Hero.tsx` (phone-only AWS row above the `h1`, part of `[data-hero-fade]`); `src/components/hero/Stickers.tsx` (bolt mobile position y 22% to 31% so it clears the headline after the row pushed it down).
- Bug found and fixed during the work: with the logo in the phone nav, the nav ran to 415px on a 375px viewport and cut off "Join"; the logo moved to the hero on phones.
- Verified (production build): 390x844 nav ends at 359px, no horizontal overflow, AWS logo visible in the hero, bolt sticker top 254px vs headline bottom 229px; 640px nav fits with full lockup + logo (ends at 593 of 625); 1440x900 screenshot shows the lockup with divider and logo, logo also in the footer; axe 0 violations in header, hero and footer.
- Not verified: 768px visually; the admin/404 lockups (same component, logo shown).

#### 2026-11-11: Gentler smooth scrolling for nav and in-page links
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "add in smooth scrolling after clicking on the navbar buttons, not aggressive scrolling as it does right now".
- Files added: `src/lib/scroll.ts` (`easeInOutCubic`, `durationFor`).
- Files changed: `src/components/motion/SmoothScroll.tsx` (Lenis `anchors: false`; document-level handler for `a[href^="#"]` as described in 9.3); `src/components/sections/Footer.tsx` (back-to-top uses the same easing and duration).
- Verified (production build, 1440x900): clicking Team from the top moved 0 to 7272px along an ease-in-out curve (2px at 90ms, 1190px at 826ms, 6912px at 1844ms) and settled at 2.3s exactly on the section; URL became `#team`; focus moved to `#team`.
- Not verified: touch devices (Lenis does not smooth native touch scrolling, but the programmatic glide applies there too), Safari.

#### 2026-11-11: Tanisha's photo
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: Tanisha's photo (from `~/projects/optica-website/public/team/tanisha.png`, 526x526).
- Files added: `public/team/tanisha-kaur.jpg` (526x394 4:3 crop, face about a third down, metadata stripped, 49 KB; not upscaled).
- Files changed: `src/content/team.ts` (`photo`).
- Verified: crop checked visually; `pnpm build` clean.

#### 2026-11-11: Team photos and card order
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: five team photos (Aamir, Samyak, Arya, Pakhshi, Chetna) and the mobile card order "samyak arya pakhshi chetna tanisha aamir".
- Files added: `public/team/{samyak-jain,arya-bhardwaj,pakhshi-luthra,chetna-negi,aamir-ali-zaidi}.jpg` (89 to 142 KB each; processed as described in section 7 with Pillow in a scratch venv).
- Files changed: `src/content/team.ts` (order; `photo` paths).
- Verified (production build): `/_next/image` serves the photos (200 image/jpeg); 390x844 order Samyak > Arya > Pakhshi > Chetna > Tanisha > Aamir with photos rendered in the pinned pass; 1440x900 board screenshot shows all five photos and the TK monogram, every card inside the board (Aamir 21px from the bottom edge).
- Not verified: photo crops on very narrow phones (they use `object-cover` in the same 4:3 frame, so the framing holds).

#### 2026-11-11: Second commit and push (link shortener, metadata, socials)
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "just push everything to github". The user will set Vercel environment variables themselves (Vercel CLI work was stopped at their request). `.env.local` holds the **production** GitHub OAuth app's keys; local sign-in needs the local app's keys in `.env.development.local`.
- Files changed: `.gitignore` (`.vercel-cli/`, a repo-local Vercel CLI login folder).
- Git: commit on `main` as `awssbg-bvcoe`, no attribution trailers; pushed to `origin`. `.env.local`, `.vercel/` and `.vercel-cli/` are ignored and were not committed.

#### 2026-11-11: Social share metadata, socials and maker credit
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: proper Open Graph for WhatsApp, Twitter/X and Discord; "made with <3 by samyak jain" linking to https://github.com/sammyyakk; Instagram https://www.instagram.com/awssbg.bvp/ and LinkedIn https://www.linkedin.com/company/aws-student-builder-group-bvp/ in the footer. User also confirmed the GitHub OAuth apps and env vars are set (`.env.local` now has GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ADMIN_GITHUB_USERS; values not read).
- Files changed: `src/content/site.ts` (`url` fallback to `VERCEL_PROJECT_PRODUCTION_URL`; `socials` Instagram + LinkedIn; `maker`); `src/app/layout.tsx` (metadata described in section 13; theme-color mint); `src/components/sections/Footer.tsx` (maker credit with `<3` and an sr-only "love").
- Verified (production build, local): head contains og:title/description/url/site_name/locale/type, og:image with type/width/height/alt, twitter:card summary_large_image with title/description/image/alt, canonical, author, theme-color; OG image 200 image/png 69 KB (under WhatsApp's limit); footer links Builder Center, Instagram, LinkedIn, Samyak Jain (GitHub), 404 game; axe 0 violations in the footer; screenshot at 1440.
- Not verified: live previews in WhatsApp/X/Discord (needs the deployed URL; use the platforms' debuggers or paste the link once deployed).

#### 2026-11-11: Link shortener, GitHub-auth admin and Neon database
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: a better version of the optica-website link shortener and redirect system; the user created a Neon database (Singapore) and chose GitHub sign-in and root `/{slug}` links.
- Dependencies added: `@neondatabase/serverless@^1.2.0`, `qrcode@^1.5.4`, `server-only`, dev `@types/qrcode@^1.5.6`. Script added: `db:migrate`.
- Files added: `db/migrations/001_links.sql`, `scripts/migrate.mjs`, `src/proxy.ts`, `src/lib/db.ts`, `src/lib/site-origin.ts`, `src/lib/auth/{constants,session}.ts`, `src/lib/links/{validate,repo}.ts`, `src/app/api/auth/{github,callback,logout}/route.ts`, `src/app/api/admin/qr/[slug]/route.ts`, `src/app/admin/{layout,page,actions}.tsx|ts`, `src/app/admin/login/page.tsx`, `src/app/admin/links/[id]/page.tsx`, `src/components/admin/*`, `src/app/(site)/layout.tsx`, `.env.local` (git-ignored, holds the Neon URLs).
- Files moved/changed: `src/app/page.tsx` to `src/app/(site)/page.tsx`; `src/app/layout.tsx` no longer mounts Preloader/SmoothScroll/PixelTrail (moved to the `(site)` layout so /admin and 404 get a plain shell).
- Database: migration 001 applied to the Neon database (tables links, link_clicks, admin_sessions, schema_migrations).
- Verified (production build, local, real database): temporary link `zz-test` returned 307 to its target (also for `/ZZ-TEST`), recorded `mobile` + `www.instagram.com` for an iPhone UA with an Instagram referrer, `desktop`, and `bot` for WhatsApp; unknown and reserved paths 404; `/admin` without a cookie 307 to login; a forged session cookie streams only a redirect to login (no link data in the HTML); QR route 401 without auth; OAuth start reports `error=config` until the client ID exists; a forged callback reports `error=state`; `/icon.svg` unaffected. The test link was deleted afterwards (its clicks cascaded).
- Not verified: a real GitHub sign-in round trip (needs the OAuth apps), the admin UI in a browser, the deployment on Vercel.
- Security: the Neon password was pasted into the chat; rotating it is listed in section 16.
- Follow-ups: user creates the two GitHub OAuth apps and sets `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ADMIN_GITHUB_USERS` locally and on Vercel; set Vercel Function Region to sin1; then test sign-in and the admin UI.

#### 2026-11-11: First commit and push; no-attribution rule
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: confirm Turbopack is in use (yes: Next 16 uses Turbopack for `next dev` and `next build` by default; build output reads "Next.js 16.4.6 (Turbopack)"); commit and push the code; "no claude coauthor in any of the commits. no coauthor or session link in commit descriptions either forever".
- Files changed: `AGENTS.md` (rule 4 in section 0 and section 15 now forbid attribution trailers and session links; pending-work table updated); `.gitignore` (`.claude/settings.local.json`).
- Git: first commit on `main` as `awssbg-bvcoe <355285939+awssbg-bvcoe@users.noreply.github.com>`, no trailers; pushed to `git@github-club:awssbg-bvcoe/website.git`.
- Follow-ups: user is deploying on Vercel (club account) and creating the Neon database through Vercel Storage; link shortener admin-auth choice still pending.

#### 2026-11-11: Program card labels made bigger and more prominent
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the small "SHIP" label): "make the heading on these cards a little bigger and more prominent".
- Files changed: `src/components/sections/Programs.tsx` (`badge` style per tone; label block rebuilt as described in 9.5).
- Verified (production build, 1440x900): screenshot of the Labs card shows the mint SHIP badge; axe on `#programs` 0 violations.
- Not verified: badge on the other three cards visually (same component, colours per tone).

#### 2026-11-11: Program card title no longer overlaps its panel
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of "Certification" running under the CLF-C02 panel): "fix this overlap as well".
- Cause: the title used `5vw`, so at mid widths "Certification" grew wider than its grid column.
- Files changed: `src/components/sections/Programs.tsx` (text column is a `@container`; title `text-[clamp(2rem,11cqi,5rem)]`).
- Verified (production build): gap between each title's text and its panel is positive for all four cards at 1024x768 (Certification 105px), 1280x800 (150px) and 1440x900; screenshot at 1280.
- Not verified: 1100 to 1200px widths specifically (the container sizing makes them follow the same rule).

#### 2026-11-11: Hero headline drawn above the card
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of "SCALE" cut by the tilted card): "move scale on top of the graphic".
- Files changed: `src/components/sections/Hero.tsx` (`h1` z-index 2 to 5 with `pointer-events-none`, rows `pointer-events-auto`; scroll fade of the headline now ends at opacity 0 instead of 0.15).
- Verified (production build, 1440x900): screenshot shows "SCALE." fully over the card; `elementFromPoint` on the letter/card overlap returns the headline row, and inside the card returns the card (click-to-rebuild still works).
- Not verified: other widths (mobile layout is unaffected: the card is in flow below the headline).

#### 2026-11-11: About title wrap fix and more motion across the rest of the site
- Agent/tool: Claude Code (Claude Opus 5.5), with the design-taste-frontend skill (v2.5)
- Requested by user: screenshot showing "AWS." on its own line after "Students who build on"; "add in more bling to the WHOLE WEBSITE, use /design-taste-frontend and figure everything out".
- Decisions: the skill's own kit, starter page and gate were not adopted. Its house rules conflict with explicit user direction already given (scroll-jacking, sticker tilts, chaotic motion) and with the brand (Purple is a kit colour). Compatible parts were applied: hover micro-animations everywhere, card-level diagram visuals that loop in 2.5 to 4s, one moment per section, equal edges, contrast and tap sizes, full reduced-motion fallbacks.
- Files added: `src/components/programs/ProgramVisual.tsx`.
- Files changed: `src/components/sections/About.tsx` (title lines "Students who" / "build on AWS."); `src/components/sections/Programs.tsx` (two-column cards with visuals, `min-w-0`); `src/components/sections/Nav.tsx` (rewritten: progress bar, section marker, hover underline, chip turn); `src/components/sections/Join.tsx` (rewritten: outline-to-fill title moment, marching border, pixel burst CTA, chip chase, perk hover split from GSAP); `src/components/sections/Footer.tsx` (GSAP marquee with velocity + skew, per-letter hover); `src/components/sections/Team.tsx` (card shadow, `group` + `scan-hover`); `src/app/globals.css` (hover layer classes, `scan-sweep` keyframes).
- Bugs found and fixed during the work: an edit accidentally removed the join card, restored; perk rows frozen 24px left by a CSS transform transition (G19); nav marker wrong after long jumps (G18 plus active-trigger sync); labs card overflowing the screen at 390 because of no-wrap terminal lines.
- Verified (production build): nav marker correct after jumps to join/about/team/programs/top; About title lines confirmed and accessible name "Students who build on AWS."; axe 0 violations at 1440x900 and 390x844 (full-page scroll); console clean; no horizontal overflow at either width; screenshots of a program card, the join section and About at 1440 and the labs card at 390.
- Not verified: 768px and 1024px, reduced-motion visual pass, real-phone performance with the added loops.
- Follow-ups: none required.

#### 2026-11-11: Hero ribbons and bolt sticker no longer overlap the headline
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (two screenshots): move the two ribbons down because they merge with the headline text; the bolt sticker badge also merges with "BUILD".
- Cause: the tapes were absolutely positioned at `top-[44%]` of the hero, so on some viewport sizes they landed on "DEPLOY. SCALE."; the bolt sticker sat at 46%/12%, between the two headline words.
- Files changed: `src/components/sections/Hero.tsx` (tapes wrapper moved into flow after the `h1`; subtext + CTAs moved from absolute bottom-left into flow under the tapes; CLI sticker offset from the subtext width; pin `start` switches to `bottom bottom` when the hero is taller than the viewport; `fill()` measures the card centre at the pin scroll position); `src/components/hero/Tapes.tsx` (rotations -4/+3 to -3/+2, spacing 78 to 66px); `src/components/hero/Stickers.tsx` (bolt desktop position 46%/12% to 50%/3%, above the headline).
- Verified (production build): 1440x900 and 1280x720 bounding boxes show no overlap between headline, tapes and subtext, and the CLI sticker clears the subtext by 40px at both; end-state card covers the viewport at both sizes; subtext and CTAs return to opacity 1 after scrolling back; axe 0 violations and console clean at 1440x900.
- Not verified: very short viewports (under 700px tall), 1024 to 1279px widths visually.
- Follow-ups: none required.

#### 2026-11-11: Hero end state made sharp and busier
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (screenshot of the full-screen chip end state of the hero scroll): "this page looks too plain and too low resolution as well, should look sharp and should have more bling to it as well".
- Cause of blur: the three.js canvas rendered at the card's layout size (about 700px wide) and the card was CSS-scaled about 2.5x (G17).
- Files changed: `src/components/three/ChipScene.tsx` (`syncResolution()` per frame; ripple; ring-ordered packet; 48 rising sparks InstancedMesh with disposal; `PACKET` colour); `src/components/sections/Hero.tsx` (statement rebuilt as tag + two clip-typed lines + mint block behind "building" + text shadow; four corner brackets; end-state timeline segment from 0.58); `src/components/sections/About.tsx` (paragraph scrub start opacity 0.18 to 0.55 after axe flagged 25 dim words mid-scroll).
- Verified (production build, 1440x900, DPR 1): at scroll 1520 the canvas buffer is 1440x1081 for 1470x1102 on screen (was about 700 wide); screenshot shows corners, tag, typed lines, block, white packet, sparks and ripple; axe 0 violations at the end state and at the top; console 0 warnings/errors.
- Not verified: DPR 2 displays (buffer would be up to 2x the screen width, capped), GPU cost on low-end laptops, 768px, reduced motion.
- Follow-ups: none required.

#### 2026-11-11: Mobile team section scroll-jacking
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user (with a 390px screenshot of the team section): "in this section on mobile add in scroll jacking such that all team is displayed first and then the user is able to scroll past this".
- Files changed: `src/components/sections/Team.tsx` (new mobile matchMedia branch: pinned board, horizontal pan, per-card swing via `containerAnimation`, progress bar element; `data-track` on the `ul`; section horizontal padding moved to the heading and paragraph; board negative margins removed; desktop branch clears leftover track styles); `src/lib/gsap.ts` (`ScrollTrigger.config({ ignoreMobileResize: true })`).
- Bugs found and fixed during the work: board pinned 32px narrower than the screen because of its negative margins (G15); after resizing a mid-pan mobile view to desktop, a leftover `translate(0,0)` on the track collapsed all desktop cards to one row (G16).
- Verified (production build, 390x844): board stays pinned (top 200px) while the track moves 0 > -815 > -1593px showing Samyak/Arya, then Tanisha/Chetna, then Aamir; after the end the board scrolls away normally; board 375px wide (full width); no horizontal overflow; axe 0 violations. 1440x900 fresh load: six cards at their spots. Resize 390 (mid-pan) > 1440: six cards at their correct spots.
- Not verified: real touch-device feel (iOS Safari address bar, momentum), 768px, reduced-motion fallback in the browser.
- Follow-ups: try it on a real phone.

#### 2026-11-11: About section given hero-level motion; hero scroll-back bug fixed
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the screen just after hero is too plain too, gotta add some bling to it as well". Mid-task the user also reported: the ribbons and the command-line sticker disappear on first scroll and do not come back when scrolling to the top.
- Files added: `src/components/about/LifeGrid.tsx`, `src/components/about/LedMatrix.tsx`, `src/components/about/DeployBar.tsx` (see 4 and 9.5).
- Files changed: `src/components/sections/About.tsx` (rewritten, details in 9.5; paragraph text colour now `paper` so the scrubbed word highlight reads); `src/components/sections/Hero.tsx` (pinned timeline converted to `fromTo` + `immediateRender: false` for rows, headline opacity, subtext, tapes, CLI, stickers, card and statement; cause recorded as G13).
- Bugs found and fixed during the work: "AWS." rendered twice when it lived inside the SplitText element while being scrambled (G14), moved outside the split; heading accessible name read "build onAWS.", added a space node.
- Verified (production build): hero opacities before / mid-scroll / after returning to top = 1 / 0 / 1 for tapes, CLI, subtext; stickers back at 1. axe 0 violations at 1440x900 (full page) and 390x844 (About in view); console 0 warnings/errors; no horizontal overflow at either width. Screenshots checked at both widths.
- Not verified: reduced-motion visual pass; 768px; real-phone performance with the extra canvases (LifeGrid, LedMatrix) on top of the hero ones.
- Follow-ups: none required.

#### 2026-11-11: Silence extension-caused hydration warning on body
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: pasted a dev-overlay hydration mismatch error; the diff showed `className="vsc-initialized"` on `<body>` only on the client.
- Cause: the Video Speed Controller browser extension adds that class to `<body>` before React hydrates. Not an app bug.
- Files changed: `src/app/layout.tsx`: `<body suppressHydrationWarning>` with a comment. This only suppresses attribute mismatches on `<body>` itself, not on its children.
- Verified: `pnpm build` clean.
- Follow-ups: if a hydration warning ever points below `<body>`, it is a real bug; do not widen the suppression.

#### 2026-11-11: AGENTS.md and CLAUDE.md created
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: a very complex, detailed AGENTS.md, with CLAUDE.md pointing to it, and a rule that every change is logged here in detail so no session has different or incomplete context.
- Decisions: AGENTS.md is the single source of truth; CLAUDE.md only imports it (`@AGENTS.md`) and restates the logging rule. The `nextjs-agent-rules` block written by `next dev` is kept verbatim at the top so `next dev` does not re-add it.
- Files added: `CLAUDE.md`.
- Files changed: `AGENTS.md` (full rewrite below the Next.js block: rules, overview, stack, commands, repo map, sections, brand, content facts, CSS, motion, three.js, a11y, verification, SEO/OG, env, git identity, pending work, changelog).
- Verified: file contents reviewed; no code changed.
- Follow-ups: keep this file current in every session.

#### 2026-11-11: Hero rebuilt as a chaotic, layered scene
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: "the hero section is very bland. it should be very very very animated and chaotic and should have a lot happening".
- Files added: `src/components/hero/PixelRain.tsx`, `src/components/hero/Tapes.tsx`, `src/components/hero/Stickers.tsx`, `src/components/hero/CliTicker.tsx` (details in 9.4).
- Files changed: `src/components/sections/Hero.tsx` (rewritten: layer stack, random-order char intro, glitch loop, row-hover scramble, cursor-dodging letters, magnetic CTAs, extended pinned timeline to `+=170%` with row split, tape drop, CLI exit, sticker scatter); `src/components/three/ChipScene.tsx` (`SceneProgress.kick`, automatic rebuild pulse every 5.5s, random cube pops, click kick, pulse adds z-rotation).
- Bugs found and fixed during the work: `quickTo(el, "rotate")` produced hundreds of console warnings, switched to `"rotation"` (G8); sticker scroll scatter and mouse parallax fought over `x/y`, scatter moved to `xPercent/yPercent`; idle float, drag and parallax split into three nested layers; tapes overlapped so the mint tape was hidden, spacing raised to 78px and container moved to `top-[44%]`, `h-32`; on mobile the bolt sticker covered "BUILD" and the trophy covered the intro text, stickers got separate `mobile` coordinates.
- Verified (production build): 1440x900 axe 0 violations, console 0 warnings/errors, frame time p50 and p95 about 7 ms in headless Chromium; 390x844 no horizontal overflow and text unobstructed after the sticker fix.
- Not verified: axe at 390 after this change, reduced-motion visual pass, real-phone performance, 768px.

#### 2026-11-11: Initial site build, audit fixes and OG image
- Agent/tool: Claude Code (Claude Opus 5.5)
- Requested by user: Next.js + React (latest) site with three.js and GSAP, general design and feel of 1minus1.com with the club's own touches, strictly using the supplied brand assets, a team showcase, a 404 game, and OG images per route. Also asked to replicate and improve the link shortener from `~/projects/optica-website` (not started, see 16).
- Decisions (user): team titles from the appointment letters; photos to be supplied by the user later (monogram fallback meanwhile); join and contact CTAs are external links (no backend); scope "core feel + 404 game".
- Decisions (agent): dark-only theme and radius 0 to match the kit; Ember Mono for display, Ember Display Medium for body; brand icons only, via CSS masks; Lenis + GSAP + raw three.js; 1minus1 used as a motion and layout reference only.
- Scaffold: `create-next-app@latest` (Next 16.4.6, TS, Tailwind v4, ESLint, App Router, `src/`, pnpm). Removed `favicon.ico` and default `public/*.svg`. `.gitignore` gained `.playwright-mcp/`.
- Dependencies added: `gsap@^3.15.1`, `@gsap/react@^2.1.2`, `lenis@^1.3.27`, `three@^0.187.0`, dev `@types/three@^0.187.0`.
- Assets added: subset woff2 fonts in `src/app/fonts/`, subset TTFs in `src/assets/og/`, 11 white icons in `public/brand/icons/` (trophy replaced with the correct shape from `Trophy_Mint.svg`), program icon `public/brand/mark/chip.svg`, favicon `src/app/icon.svg`.
- Files added: everything listed in section 4 except the hero/ folder (added in the next entry) and CLAUDE.md.
- Bugs found and fixed: outline row invisible (`color: transparent` broke `currentColor` stroke, G2); sideways scroll from pin spacers sized to `innerWidth` (G5); unlayered custom CSS overriding Tailwind `hidden` (G6); Programs card fading made it see-through (shade overlay instead); nav logo plate lost at page end with `toggleClass` + `end: "max"` (switched to `onUpdate` with `scroll() > 120`); footer chip invisible mint-on-mint (`iconClassName`); hero headline clipped at 390px (display clamp lowered); `THREE.Clock` deprecation; SplitText `aria-label` on spans, purple card contrast at 80% opacity, nav and 404 logo label mismatches, team scroller not focusable, `/press-start` prefetch 404 noise (`prefetch={false}`).
- Code review findings fixed: game keyboard handling stealing Enter/Space and arrows from links, d-pad not keyboard operable, game focus, live region, full-board crash, background-tab catch-up; trail canvas now only rendered for fine pointers; preloader `alive` guard, idempotent finish, cleanup + 5s fallback, `inert` page during intro; About SplitText `autoSplit`; WebGL try/catch, InstancedMesh dispose, `forceContextLoss`. Deliberately not changed: keyboard repositioning of team cards (decorative) and the hero statement under reduced motion (decorative, `aria-hidden`).
- Verified (production build): axe 0 violations at 1440 and 390 on `/`, 0 console messages; LCP 97 ms and CLS 0.00 (localhost, unthrottled); OG image renders 200 `image/png`.
- Config/infra (same day, before the build): `git init -b main`; club SSH key and `github-club` alias; repo-local `core.sshCommand`, `user.name`, `user.email`; remote `origin` added and reachable (empty repo). See section 15.
- Not verified / known issues: 768px; reduced-motion visual pass; nothing committed or pushed.

---

## 18. Gotchas index

| ID | Gotcha | Where it bit |
|---|---|---|
| G1 | Kit "Regular" Ember Display file is actually Bold | Fonts |
| G2 | `color: transparent` + `-webkit-text-stroke: currentColor` draws nothing | Hero outline row |
| G3 | Kit icon files are mislabelled; `Trophy_White` is a wrench | Icons |
| G4 | "Alternate (Without AWS)" brandmark folder holds a personal photo | Brandmarks |
| G5 | Pinned sections use `innerWidth` incl. scrollbar, causing sideways scroll | Hero, Programs |
| G6 | Unlayered custom CSS beats Tailwind v4 utilities | `.brand-icon` vs `hidden` |
| G7 | Turbopack dev server served stale CSS after some edits | Use prod build to verify |
| G8 | `gsap.quickTo` needs `rotation`, not `rotate` | Hero letters |
| G9 | `pkill -f` with a pattern in its own command line kills the calling shell | Stopping servers |
| G10 | SplitText `aria` default adds `aria-label` to the split element | Hero rows |
| G11 | Satori (OG) cannot read woff2 and needs `display: flex` on parents | OG images |
| G12 | `toggleClass` with `end: "max"` drops the class at the very bottom | Nav plate |
| G13 | A scrubbed timeline created while an intro holds elements hidden records "hidden" as its start (and reversing past a later-starting tween restores the pre-tween hidden value even with `fromTo`); animate wrappers the intro never touches, or use `fromTo` + `immediateRender: false` | Hero tapes/CLI vanished after scrolling back (2026-11-11); the takeover hid the second headline line, body and buttons after scrolling back (2026-12-07) |
| G15 | A pinned element with negative margins loses them inside the pin spacer and pins narrower than the screen | Team board on mobile |
| G16 | A leftover inline `transform` on a parent (even `translate(0,0)`) becomes the containing block for absolutely positioned children | Team cards collapsed after resizing mobile to desktop |
| G17 | A WebGL canvas inside a CSS-scaled element renders at layout size and looks blurry when scaled up | Hero end state |
| G18 | ScrollTriggers created before later pinned sections are measured without their pin spacers; use `refreshPriority: -1` for triggers that depend on later pins | Nav section marker |
| G19 | A CSS `transition` on `transform` (e.g. Tailwind `transition-transform`) on an element GSAP is tweening can freeze the tween's end state | Join perk rows stuck at x -24px |
| G20 | SplitText `type: "chars"` alone lets a line wrap between any two letters ("Pu / ri"); use `"words,chars"` when the text can wrap | Advisor name on phones |
| G21 | A ScrollTrigger `pin` jumps on phones because momentum scrolling runs on the compositor thread and the JS pin applies a frame late; hold elements with CSS `position: sticky` in a tall rail instead | Mobile team pan, Programs stack |
| G22 | Neon's HTTP driver queries over `fetch`, and Next's fetch cache stored that response inside a `"use cache"` function and reused it across builds (a rebuild served data from the first build); the Neon client is created with `fetchOptions: { cache: "no-store" }` and caching is done only with `"use cache"` + tags | /links page |
| G14 | SplitText (`autoSplit`) re-splitting an element whose nested child is being scrambled duplicated the child's text ("AWS.AWS.") | About title |
