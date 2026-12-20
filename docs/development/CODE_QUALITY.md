# Code quality standards

Applies to Frontend-Base and UI Kit (keep both repositories aligned).

## Tools

- **TypeScript** strict via `@vue/tsconfig`; `vue-tsc` for `.vue` files. `paths` maps `@/*` → `src/*`
  (no `baseUrl`; TypeScript 6 deprecates it).
- **ESLint 9 flat config** (`eslint.config.js`): `@eslint/js` recommended, `typescript-eslint`
  recommended, `eslint-plugin-vue` `flat/essential`.
- **Prettier** (`.prettierrc`, identical in both repos): `printWidth 140`, single quotes, no trailing
  commas, 2 spaces.
- **Bun** with a committed `bun.lock`; CI installs with `--frozen-lockfile`.

## Rules of thumb

- Fix warnings in source; do not weaken the lint configuration (a local policy hook blocks edits to
  `eslint.config.js`). Inline `eslint-disable-next-line` only with a one-line reason
  (e.g. intentional `console.warn`/`console.error` diagnostics).
- No `console.log` in committed code. Production builds also drop console calls.
- Keep formatting-only changes in their own commit.
- User-facing text is Persian and comes from `src/messages.ts` (guarded by `src/quality/persianOnly.spec.ts`).

## Current state (2026-12-21)

- Lint: 0 errors. 29 warnings: 25 `@typescript-eslint/no-explicit-any` (replace with real types when
  the code is touched), 4 `vue/multi-word-component-names` (route views `Dashboard`, `settings`, global
  `apexchart`; renaming touches routes).
- Prettier drift: run `bun run format:check`. A formatting-only commit brings `src/` to zero drift;
  add `format:check` to CI after that commit.

## Pending decision

`no-console` severity depends on `NODE_ENV` (non-reproducible between local and CI), and UI Kit lacks the
override that turns off core `no-unused-vars` for TS/Vue (≈200 duplicate/false-positive warnings there).
The proposed shared rule block is recorded in the remediation queue; applying it requires approval
because configuration edits are blocked by policy.
