# Static site (GitHub Pages) and the server app

The learning app has **one repo and two builds**:

| Build       | Command                | Host                                                               | What is inside                                                      |
| ----------- | ---------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Server app  | `bun run build`        | Vercel (default) / Cloudflare preview                              | Login, admin, Turso progress API, all pages                         |
| Static site | `bun run build:static` | GitHub Pages at **https://laptop.haroldpoi.dev/** (`static-site/`) | Every content page prerendered; local-first progress in the browser |

## Static build

`bun run build:static` sets `BUILD_TARGET=static`:

- SvelteKit uses `@sveltejs/adapter-static` and writes the site to `static-site/` (gitignored).
- Lesson/quiz/challenge/simulator data comes from the versioned seeds in
  `src/lib/db/seeds/` through `src/lib/content/catalog.ts`; theory markdown comes
  from `content/md/**` copied with `static/content`. No database is needed.
- Every module, lesson and theory page is prerendered (`src/routes/+layout.ts`
  plus `entries()` in the dynamic route loads).
- Progress and the preferred device live in `localStorage` (see
  `src/lib/localProgress.svelte.ts`), so a learner starts without login and the
  site works offline (service worker).
- Server-only routes (`/api/**`, `/admin/**`) are not part of the static build.
- `BASE_PATH` defaults to `''` because the site is served from its custom domain
  (`laptop.haroldpoi.dev`). Set `BASE_PATH=/interactive_laptop_turtorial` to
  build for the GitHub Pages project URL instead.
- `PUBLIC_API_BASE_URL` (compile-time, optional) points auth/progress calls to an
  external API origin. Empty = same-origin server build or local-only static build.
- **Greek-only by default:** the static build skips English prerender entries,
  removes `static-site/en/`, `static-site/kapi/en/` and
  `static-site/content/en/` after Vite finishes, and omits English lesson
  overlays from the client bundle. `bun run check:greek-static` verifies this
  before deploy. Set `EN_EDITION=1` to build the archived English edition.

## Content IDs and history

`content/stable-ids.lock.json` freezes the 20 module IDs, 258 lesson IDs and 91
theory section IDs. `bun run test:static-ids` fails if an ID is removed, renamed
or added without updating the lock file. Never delete a lesson row from the
production DB (`user_progress.lesson_id` is `ON DELETE CASCADE`): retire content
by setting `enabled: false` in the seed and keep the ID.

Production Turso backup and the DB-vs-seeds comparison (2026-12-30) live outside
the repo at `/home/harold/backups/interactive-laptop-tutorial-2026-12-30/`.

## GitHub Pages workflow

`.github/workflows/github-pages.yml` installs dependencies, runs the ID freeze
test, builds the static site and publishes `static-site/` to GitHub Pages on
every push to `main`. The repo variable `BASE_PATH` can override the base path
(default empty). `static/CNAME` contains `laptop.haroldpoi.dev`; Cloudflare DNS
has a DNS-only CNAME record `laptop → angelospk.github.io` in the
`haroldpoi.dev` zone.

## Static site scope

- The static site is the production site. Existing users/history are not
  relevant (the app was experimental), so progress lives only in `localStorage`;
  sign-in/cloud sync is not part of the static build. The server build keeps
  its existing API/admin routes for compatibility.
- Greek is the active language. English is frozen in place behind the
  `EN_EDITION=1` build flag — see `docs/decisions/greek-first.md` (which
  supersedes `docs/decisions/bilingual-content.md`).

## Greek-first edition (default)

- **Only Greek ships:** `static-site/` has no `en/`, `kapi/en/` or
  `content/en/`, no links to them, and no English lesson overlay chunk
  (`redFlags[1]` marker). The language toggle renders nothing.
- **Offline fallback:** the service worker precaches only `/offline`; English
  offline fallback is skipped while the flag is off.
- **KAPI offline decks:** only the Greek `static/kapi/` decks are shipped and
  they no longer link to `static/kapi/en/` (the English decks remain archived in
  the repo).
- **Frozen English sources:** `content/en/**`,
  `src/lib/content/lessons/en/*.json`, `messages/en.json`,
  `static/kapi/en/` and existing `localize(el, en)` calls are kept unchanged.
  New Greek copy can call `localize('...')` with the English argument omitted.
- **New Greek content:** only `messages/el.json` and Greek seeds/markdown are
  required; English parity tests are skipped unless `EN_EDITION=1`.
- **Verification before deploy:** `bun run check`, `bun run test:static-ids`,
  `bun run test:unit -- --run`, `bun run lint`, `bun run build:static` and
  `bun run check:greek-static`. `bun run test:english` is the manual English
  check (unit tests with `EN_EDITION=1`, `e2e/english.test.ts`, the English
  static build and `bun run check:static-locales`).

## Re-enabling the English edition

`EN_EDITION=1 bun run build:static` prerenders `/en/**`, keeps `kapi/en` and
`content/en`, shows the language toggle and precaches `/en/offline`. The
English edition was archived with `git tag en-edition-2026-12-30`.

## English edition (archived, `EN_EDITION=1`)

- **Greek root / English `/en/...`**: every content page has a prerendered twin
  (91 theory sections, 20 modules, 256 lessons, plus `/en/`, `/en/library`,
  `/en/apates`, `/en/synergos`, `/en/login` and `/en/offline`).
- **Translation sources:** `content/en/md/**` + `content/en/titles/*.json`
  (theory), `src/lib/content/lessons/en/<lessonId>.json` (172 lesson config
  overlays; the other 84 lessons have no Greek in their config),
  `messages/{el,en}.json` (UI catalog) and inline `localize(el, en)` calls for
  simulator/app copy. Greek source files stay unchanged.
- **Offline fallbacks:** with the flag on, the service worker precaches
  `/offline` and `/en/offline` and picks the edition matching the navigation URL.
- **KAPI offline decks:** `static/kapi/en/index.html` and
  `static/kapi/index.html` are both available again (the Greek links to English
  stay removed; navigate via `/kapi/en/` while the flag is on).
- **Verification before deploy:** `bun run check`, `bun run test:static-ids`,
  `bun run test:unit -- --run`, `bun run lint`, `bun run build:static` and
  `bun run test:english` (checks `<html lang>`, language switch links, English
  theory/lesson copy and that untranslated notices are absent or shown
  correctly).
