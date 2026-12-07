# DESIGN.md format (third-party)

- Source: https://github.com/google-labs-code/design.md (commit
  db977b3c1d1f309269f43d5d17ae828d54bd6ae3, 2026-11-17)
- Licence: Apache 2.0, see [LICENSE](LICENSE).
- `spec.md` is upstream `docs/spec.md`, unchanged.
- `SKILL.md` is written for this repo. Upstream ships a format and a CLI
  (`@google/design.md` on npm), not a Claude skill. The skill is manual-only
  (`disable-model-invocation: true`), has no hooks, and has no scripts of
  its own.
