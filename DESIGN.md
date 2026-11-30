---
version: alpha
name: VBamboo
description: Catalogue site for VBamboo, Vietnamese handmade bamboo furniture, for architects and interior designers in Vietnam and abroad.
colors:
  primary: "#2D3826"
  primary-deep: "#222B1D"
  primary-soft: "#3A4731"
  secondary: "#F9CA7F"
  secondary-soft: "#FBDCAB"
  neutral: "#F6F1E7"
  neutral-2: "#EFE8DA"
  neutral-3: "#E6DCC8"
  paper: "#FBF8F2"
  ink: "#23231F"
  ink-muted: "#5B5A53"
  bronze: "#7A5C2C"
  on-primary: "#F6F1E7"
  on-primary-muted: "#B9C0AE"
  on-secondary: "#222B1D"
  focus: "#B07D2B"
  danger: "#9B2C1F"
  success: "#3F6B3A"
typography:
  display:
    fontFamily: Be Vietnam Pro
    fontSize: 6.5rem
    fontWeight: 300
    lineHeight: 1.12
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 4.25rem
    fontWeight: 300
    lineHeight: 1.12
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Be Vietnam Pro
    fontSize: 2.75rem
    fontWeight: 300
    lineHeight: 1.12
  title:
    fontFamily: Be Vietnam Pro
    fontSize: 1.5rem
    fontWeight: 300
    lineHeight: 1.3
  body-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 1.125rem
    fontWeight: 300
    lineHeight: 1.6
  body-md:
    fontFamily: Be Vietnam Pro
    fontSize: 1rem
    fontWeight: 300
    lineHeight: 1.6
  label-caps:
    fontFamily: Be Vietnam Pro
    fontSize: 0.75rem
    fontWeight: 500
    letterSpacing: 0.22em
  button:
    fontFamily: Be Vietnam Pro
    fontSize: 0.875rem
    fontWeight: 500
    letterSpacing: 0.16em
rounded:
  sm: 2px
spacing:
  gutter-min: 16px
  gutter-max: 56px
  section-min: 72px
  section-max: 160px
  content-max: 1440px
  header: 72px
  header-desktop: 88px
motion:
  reveal:
    duration: 900ms
    timingFunction: cubic-bezier(0.22, 0.61, 0.21, 1)
  enter:
    duration: 900ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  hover:
    duration: 300ms
    timingFunction: cubic-bezier(0.22, 0.61, 0.21, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 0 28px
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
  button-ghost:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
  button-ghost-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  button-gold:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.sm}"
  button-gold-hover:
    backgroundColor: "{colors.secondary-soft}"
  site-header:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  brand-panel:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  brand-panel-raised:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.on-primary}"
  brand-panel-caption:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary-muted}"
  text-secondary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink-muted}"
  text-accent:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.bronze}"
  surface-raised:
    backgroundColor: "{colors.neutral-2}"
    textColor: "{colors.ink}"
  surface-strong:
    backgroundColor: "{colors.neutral-3}"
    textColor: "{colors.ink}"
  form-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 48px
  focus-ring:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.focus}"
  message-error:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.danger}"
  message-success:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.success}"
---

## Overview

VBamboo makes handmade bamboo furniture in Vietnam. The site is a catalogue
for architects and interior designers, in Vietnamese first and English
second. It should feel calm, crafted and architectural, like a printed
catalogue: generous ivory space, large photographs of the real pieces, light
type, and moss green with bamboo gold for brand moments. References are Norm
Architects (layout and story), Tribù (product information) and Karimoku Case.

This file records the design DD approved (built in PR #4, branch
`claude/project-thread-9hx03r`). The CSS tokens live in
`src/styles/globals.css` and the site rules in `src/styles/site.css`. If this
file and the CSS disagree, the CSS that DD approved wins, and this file
should be updated.

## Colors

- **Moss green (#2D3826):** the brand colour. Used for buttons, green panels,
  the splash and footer. Deep (#222B1D) is for hover, soft (#3A4731) for
  raised parts of a green panel.
- **Bamboo gold (#F9CA7F):** sampled from the supplied logo file. Used for
  the logo on green, accents on green panels and the gold button. Never for
  text on ivory, since its contrast there is too low.
- **Ivory (#F6F1E7):** the page and header background. Ivory 2 and 3 are
  quiet surface steps, and paper (#FBF8F2) is for forms and spec tables.
- **Charcoal ink (#23231F):** body text on ivory (14:1). Muted ink
  (#5B5A53, 6.2:1) is for secondary text. Bronze (#7A5C2C, 5.5:1) is the
  accent for text on ivory.
- **On moss:** ivory text, and #B9C0AE (6.6:1) for muted text on green.
- Hairlines are charcoal at 14% (strong: 30%), or gold at 26% on green.

## Typography

One family: Be Vietnam Pro, which covers Vietnamese diacritics. Headings and
body text are Light (300). Hierarchy comes from size, not weight. Buttons
and small labels are Medium (500), uppercase with wide tracking (0.16em to
0.22em), the way the printed catalogue sets them. Large sizes are fluid
(`clamp()` in the CSS). The sizes in the tokens are their upper ends.

## Layout

- Content is capped at 1440px. Side gutters run from 16px on phones to 56px
  on desktop, and section padding from 72px to 160px.
- The header is a solid ivory bar on every page, with the logo on the left,
  the sections, then search and language. It is transparent only over
  full-bleed imagery marked `data-header-over` (the product opening), and
  fills in with ivory on the first scroll.
- Home: green splash with the gold logo once per visit, then the
  "2026 COLLECTION" hero film, then the collections section of expanding
  cards (CollectionShowcase).
- Product pages open with a 100svh full-bleed photo and a centred title
  (collection / product / designer). Specs, swatches and technical drawings
  sit on plain backgrounds and do not animate.

## Elevation & Depth

Flat. Depth comes from photographs, surface steps between ivory tones, and
hairlines, not from shadows. Woven texture is used on some green panels.

## Shapes

Corners are almost square (2px) on buttons, chips, inputs and images, like
cut timber and printed pages. Nothing is a pill.

## Motion & Micro-interaction

Moderate and slow: reveals and entrances at about 900ms on soft ease-out
curves, hovers at 300ms on colour only. The hero photo settles in slowly.
Every animation has a `prefers-reduced-motion` fallback. The splash shows
once per visit. Product 3D (for example the Gentleman chair) uses
model-viewer with a poster image.

## Voice & Content Strategy

Plain, quiet and factual, in Vietnamese and English. Name the collection,
the piece, the material and the maker. No hype and no exclamation marks.
Pricing is "Enquire to purchase" for now. Only publish prices and
dimensions DD has supplied or approved.

## Components

- **Buttons:** `button-primary` (moss), `button-ghost` (outlined moss) and
  `button-gold` (gold on green panels). All are 48px tall, uppercase, with
  2px corners. → `@src/styles/globals.css`
- **Header, splash, hero, collections showcase, product hero, 3D viewer:**
  → `@src/components/Header.tsx`, `@src/components/Splash.tsx`,
  `@src/components/CollectionShowcase.tsx`, `@src/components/ProductHero.tsx`,
  `@src/components/ModelViewer.tsx`

## Do's and Don'ts

- Do use the supplied logo files unchanged (gold on green, grey on ivory).
- Do keep ivory with charcoal text for reading, and green with gold for
  brand moments.
- Do show real VBamboo photographs and drawings. No stock photos or
  AI-generated product images.
- Don't add gradients, glows, coloured shadows, emoji, or rounded pill
  buttons.
- Don't use bamboo gold as text on ivory.
- Don't animate spec tables, swatches or drawings.
- Don't let a design skill (unslop, taste-skill) override this file. The
  uppercase tracked labels and the 2px corners are deliberate brand choices
  here, not "AI slop".
