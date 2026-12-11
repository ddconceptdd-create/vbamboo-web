# Phase 3: home page revisions (after DD's review of phase 2)

Project: Next.js 16 App Router, React 19, TypeScript, plain CSS (no Tailwind). Same repository as phase 2.
Change only the files listed. Return each file **in full**, in a separate code block, with its path as the heading.

## Current code (written in phase 2)

- `src/components/home/HomeCollections.tsx`: full-screen collection slider (`.hc`). It has state `{ index, changed }`, Link slides with next/image fill (quality 90), a caption bottom-left (`.hc__caption`, rise animation `hc-rise`) and arrows bottom-right (`.hc__controls`).
- `src/app/[locale]/page.tsx`:
  - Contains `.home-snap` with 4 screens: hero video, `<HomeCollections>`, `.hcat` (product-group tiles) and `.hbrand` (green brand block).
  - Builds `slides` with `image: c.opening ?? c.heroImage` and `focus: c.opening ? c.openingFocus : '50% 50%'`.
  - Builds `categories` by taking, per category, the first architectural gallery image, falling back to the first product's heroImage.
- `src/styles/home.css`: styles for `.hc`, `.hcat`, `.hcat__tile` (with a `::after` veil), `.hcat__name` and `.hbrand`.
- `src/components/Header.tsx`: client component. It renders `<header className="site-header" data-scrolled data-over data-menu>`. The site-wide `.site-footer` also has class `woven`.

Product type (from `@/lib/content`), relevant fields:
```ts
heroImage: string | null;
galleryCard: { image: string | null; cutout: boolean; focus: string };
gallery: { image: string | null; kind: 'architectural' | 'studio' | 'detail'; alt: Bi }[];
```
`studio` images are product photos on a plain backdrop, 1600×2000 (4:5), showing the whole product.

## Required changes

### 1. Collections screen: truly full-screen, Karimoku pace

1. The ivory header bar must not cover the collection photo, and neither may its menu text.
   - While `.hc` fills the viewport (IntersectionObserver, threshold ≥ 0.6), set `document.documentElement.dataset.hcActive = ''`. Remove it when `.hc` leaves the viewport and on unmount.
   - In `home.css`:
     ```css
     html[data-hc-active] .site-header:not([data-menu]) {
       transform: translateY(-100%);
       opacity: 0;
       pointer-events: none;
       transition: transform .6s ease, opacity .6s ease;
     }
     ```
     Also give `.site-header` the same transition, so the bar slides back in smoothly.
   - Do not change `Header.tsx`.
2. The photo covers the whole viewport: `100vw × 100svh`, no gap and no border on any side.
3. Pace, copied from karimoku-case.com:
   - Autoplay every **5000 ms**.
   - Crossfade **1800 ms** `ease`. Change `.hc__slide` transition to `opacity 1800ms ease`.
   - Caption: opacity 1 s, delay 0.2 s; translateY 1 s, delay 0.6 s. Replace the `hc-rise` animation timing to match: the eyebrow starts at 0.2 s and the name at 0.6 s, duration 1 s, `ease`.
   - Pause autoplay:
     - while the pointer is over `.hc`;
     - while focus is inside `.hc`;
     - while the document is hidden (`visibilitychange`);
     - while `.hc` is not on screen (use the same observer);
     - always when `prefers-reduced-motion: reduce` (no autoplay at all).
   - Clicking an arrow or swiping restarts the 5 s timer.
   - Autoplay must also mark `changed: true`, so the caption animates.
4. Slide image: use the **landscape** photo first: `image: c.heroImage ?? c.opening` and `focus: '50% 50%'`.
   - Keep `sizes="100vw"` and `quality={90}`.
   - The first slide loads eagerly (`loading="eager"`); the others stay lazy.
   - Remove `priority={false}`.

### 2. Product-group tiles: show the whole product, never cropped

Keep the layout of 3 tiles per row, edge to edge with no gap, and the label. Change the image choice and the framing:

- **Image choice** per category, over all products in that category in order:
  1. the first `gallery` item with `kind === 'studio'` and an image;
  2. otherwise the first product's `galleryCard.image`;
  3. otherwise the first product's `heroImage`.
- **Tile framing:**
  - `aspect-ratio: 4 / 5`; no fixed height.
  - Background `#e9e2d6` (warm sand, close to the studio backdrops).
  - The image uses `object-fit: contain` and `object-position: 50% 50%`, with `padding: 6%` on the image box. Put the padding on an inner wrapper `<span className="hcat__media">` with `position:absolute; inset:6%`, and put `<Image fill>` inside it.
- **Label:** moved to the bottom of the tile, centred, 28px from the bottom edge. Colour `#2a2a26`, 13px, uppercase, letter-spacing 0.16em. Remove the dark `::after` veil and the text-shadow.
- Mobile (< 700px): 2 tiles per row, still 4:5.
- **Scroll snap:** each row snaps to start. Set `scroll-snap-align: start` on `:nth-child(3n+1)` at ≥ 700px and on `:nth-child(2n+1)` below 700px. Do not snap the tiles in between.
- `sizes="(min-width: 700px) 34vw, 50vw"`, `quality={85}`.
- Keep the slow hover zoom, but at most `scale(1.02)`.

### 3. Brand block and footer must not share the same background

- `.hbrand` keeps the green texture: `#242b20 url('/brand/green-ground.webp') center / cover no-repeat`. The file has been replaced with a sharper 2560 px version.
- The site footer (`.site-footer.woven`, every page) gets a **plain, deeper** green with no texture: `background: #171b15; background-image: none;`, plus a hairline top border `1px solid rgb(249 202 127 / 0.18)`.
  - Put this rule at the end of `src/styles/calm.css` as section **G**. It must win over section C (`.woven`); use `.site-footer.woven`.

## Constraints

- No new dependencies. Do not touch the hero video section.
- TypeScript must pass `tsc --noEmit`. Keep `'use client'` only in HomeCollections.
- Respect `prefers-reduced-motion`.
- Files to return:
  - `src/components/home/HomeCollections.tsx`
  - `src/app/[locale]/page.tsx`
  - `src/styles/home.css`
  - the new section G for `src/styles/calm.css` (only the appended block)
