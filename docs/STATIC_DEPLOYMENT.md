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
- The bilingual (Greek root, English `/en/...`) edition, translation overlays
  and untranslated-content fallback are described in
  `docs/decisions/bilingual-content.md`.

## Bilingual static edition

- **Greek root / English `/en/...`**: every content page has a prerendered twin
  (91 theory sections, 20 modules, 256 lessons, plus `/en/`, `/en/library`,
  `/en/apates`, `/en/synergos`, `/en/login` and `/en/offline`).
- **Translation sources:** `content/en/md/**` + `content/en/titles/*.json`
  (theory), `src/lib/content/lessons/en/<lessonId>.json` (172 lesson config
  overlays; the other 84 lessons have no Greek in their config),
  `messages/{el,en}.json` (UI catalog) and inline `localize(el, en)` calls for
  simulator/app copy. Greek source files stay unchanged.
- **Offline fallbacks:** the service worker precaches `/offline` and
  `/en/offline` and picks the edition matching the navigation URL.
- **KAPI offline decks:** `static/kapi/index.html` and
  `static/kapi/en/index.html` (summary: `static/kapi/en/slides.html`) both work
  from `file://`; the Greek decks link to their English counterparts.
- **Verification before deploy:** `bun run check`, `bun run test:static-ids`,
  `bun run test:unit -- --run`, `bun run lint`, `bun run build:static` and
  `bun run check:static-locales` (checks `<html lang>`, language switch links,
  English theory/lesson copy and that untranslated notices are absent or shown
  correctly). The current static build produces 758 HTML pages (385 Greek /
  373 English).
