# tasteskill / design-taste-frontend (third-party skill)

- Author: Leonxlnx
- Source: https://github.com/Leonxlnx/taste-skill (folder `skills/taste-skill`)
- Commit copied: 952435f63acece7d2fcb4b4d3c1786c1c43603e0 (2026-11-27), version 2.5.1
- Licence: MIT, see [LICENSE](LICENSE). Bundled photographs and icons keep the
  credits listed in their own `credits.json` / `photos.json` files.

## Changes from upstream (SKILL.md only)

1. Removed the `hooks: Stop:` block that ran `scripts/gate.mjs` every time Claude
   finished a turn.
2. Added `disable-model-invocation: true`, so Claude never loads it on its own.
   It runs only when someone calls it by name (`/design-taste-frontend`).
3. Added a local note: the approved VBamboo design wins over the skill's house rules.

All other files are unchanged. Scripts in `scripts/` and `assets/` run only when
called by hand with `node`; some fetch photos, icons or fonts from the web when run.
