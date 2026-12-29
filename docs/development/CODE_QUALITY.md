# Code quality standards

Applies to Frontend-Base and UI Kit (keep both repositories aligned). Toolchain decision, measurements
and the blocked ESLint change: UI Kit `docs/decisions/0002-lint-format-toolchain.md`.

## Tools

- **TypeScript** strict via `@vue/tsconfig`; `vue-tsc` for `.vue` files. `paths` maps `@/*` → `src/*`
  (no `baseUrl`; TypeScript 6 deprecates it).
- **ESLint 10 flat config** (`eslint.config.js`): `@eslint/js` recommended, `typescript-eslint`
  recommended (not type-aware), `eslint-plugin-vue` `flat/essential`. `globals` is a declared dev
  dependency (it was missing from `bun.lock`, which crashed lint on clean CI installs).
- **Prettier** (`.prettierrc`, identical in both repos): `printWidth 140`, single quotes, no trailing
  commas, 2 spaces. ESLint's presets contain no formatting rules, so no `eslint-config-prettier` is needed.
- **Bun** with a committed `bun.lock`; CI installs with `--frozen-lockfile`.
- Evaluated and not adopted (2026-12-21): Oxlint, Biome (no Vue template coverage / would replace Prettier
  output), type-aware typescript-eslint rules (2–6× slower, no defect found). See the ADR.

## Rules of thumb

- Fix warnings in source; do not weaken the lint configuration (the ECC `config-protection` hook blocks
  edits to existing lint/format configs). Inline `eslint-disable-next-line` only with a one-line reason,
  placed directly above the statement (wrap single-line `if` bodies in a block so Prettier keeps it attached).
- No `console.log` in committed code. Production builds also drop console calls.
- Formatting-only changes go in their own commit and into `.git-blame-ignore-revs`.
- User-facing text is Persian and comes from `src/messages.ts` (guarded by `src/quality/persianOnly.spec.ts`).

## Gates

`bun run validate` = lint → `format:check` → typecheck → coverage → prelive build → release check. CI runs the
same gates (`.gitlab-ci.yml`; the `lint` job also runs `format:check`).

## Current state (2026-12-28)

- ESLint reports zero errors and zero warnings. TypeScript handles unused names in TypeScript and Vue.
- DashboardPage, SettingsPage and SettingsSection declare names without changing routes or filenames.
- Dashboard charts use BaseApexChart. The previous apexchart tag remains a compatibility alias with a single documented naming exception. Both names reference the same async component.
- Keep the registered alias test in src/app/plugins.spec.ts and run the local UI Kit typecheck as well as the production build.

## Pending decision

Shared ESLint rule block: `no-console` becomes `'error'` in every environment (today it depends on
`NODE_ENV`; stricter, never weaker). The protection hook stays enabled and has no approval path, so a
human applies the verified patch: `git apply docs/decisions/patches/eslint-shared-rules.patch`, then
`bun run lint:check` (expected: 0 errors / 0 warnings). Rationale and measurements: UI Kit
ADR 0002 (`docs/decisions/0002-lint-format-toolchain.md`).
