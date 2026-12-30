# Static site (GitHub Pages) and the server app

The learning app has **one repo and two builds**:

| Build | Command | Host | What is inside |
|---|---|---|---|
| Server app | `bun run build` | Vercel (default) / Cloudflare preview | Login, admin, Turso progress API, all pages |
| Static site | `bun run build:static` | GitHub Pages (`static-site/`) | Every content page prerendered; local-first progress in the browser |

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
- `BASE_PATH` defaults to `/interactive_laptop_turtorial` (GitHub Pages project
  URL). Set `BASE_PATH=''` for a custom domain or another subpath.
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
(e.g. empty for a custom domain).

## Known limits of this first static phase

- English content is not translated yet: UI strings exist in `messages/en.json`,
  but theory/lesson bodies are Greek. The `/en` URL layout, translation checks
  and per-language catalogue arrive with the English phase.
- Sign-in + cloud sync are not wired into the static build yet; the existing
  server API (`/api/auth/*`, `/api/lessons/*`, `/api/user/device`) stays intact.
