---
name: design-md
description: Read, check or update the VBamboo DESIGN.md (Google's DESIGN.md format) before any design or UI work on this site. Call it by name with /design-md.
disable-model-invocation: true
---

# DESIGN.md for VBamboo

`DESIGN.md` at the repo root describes the approved VBamboo design in
Google's DESIGN.md format: YAML tokens (colors, typography, rounded, spacing,
motion, components) plus prose on why. The format spec is in
[spec.md](spec.md).

## When called

1. **Read `DESIGN.md` first** and follow it for any UI change. It records the
   design DD approved. Where another design skill (unslop,
   design-taste-frontend) disagrees, DESIGN.md wins.
2. **Check it** after editing it:
   `npx -y @google/design.md@0.4.0 lint DESIGN.md`
   It reports broken token references, WCAG contrast and structure as JSON.
   Fix errors. Two warnings are expected: `motion` (not yet known to the
   0.4.0 release) and the focus-ring contrast (an outline, so the
   3:1 non-text rule applies, not 4.5:1).
3. **Compare versions** before a design change is merged:
   `npx -y @google/design.md@0.4.0 diff DESIGN.md DESIGN-new.md`
4. **Keep it in step with the code.** Tokens come from
   `src/styles/globals.css`, layout rules from `src/styles/site.css`. If a
   change DD approves alters a colour, font, size or component, update
   DESIGN.md in the same pull request. Never change the site's design just to
   match this file; ask DD.

## Do not

- Do not restyle the site from this skill on your own. It documents and
  checks; DD decides changes.
- Do not change the logo files, brand colours or the approved sections
  (ivory header, 2026 COLLECTION hero, collections expanding cards, green
  splash, Gentleman 3D) without DD's explicit ask.
