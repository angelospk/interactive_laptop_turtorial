# Interactive Laptop Tutorial

<a href="https://deepwiki.com/angelospk/interactive_laptop_turtorial"><img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki"></a>

Svelte 5 educational platform teaching older adults everyday computer and smartphone skills across Windows 11, macOS, Android, and iPhone.

Live Greek static site: [laptop.haroldpoi.dev](https://laptop.haroldpoi.dev/)

## What it includes

- **Practice that fits the device.** A phone opens with tapping and scrolling, Viber, text size, email and suspicious messages. A computer-only lesson shows a short ungraded example and a public number to enter in the computer's lesson search. The number never transfers private progress. A narrow computer window keeps mouse and keyboard practice.
- **Four interactive OS simulators.** Windows 11, macOS, Android and iPhone have working menus, settings, apps and feedback. SMS, Viber, email, payments, calls and government services use local examples. The assistant exercises model ChatGPT, Gemini, Google Assistant and Siri without calling an AI service or requesting microphone access. See [simulators](docs/SIMULATORS.md).
- **Guidance and local progress.** Twenty guides include 177 steps. Short instructions and visual hints work without recordings. Learners can request or dismiss help and return to unfinished practice. See [the recording guide](docs/guides/RECORDING_GUIDE.md), [learner support](docs/audits/learner-support-research-2027-01-01.md) and the helper view at `/synergos`.
- **Everyday safety.** Check senders, addresses, attachments, payment recipients and suspicious requests, including an apparently familiar voice. The recovery page at `/apates` explains what to do next.
- **Designed for older learners.** Larger type, visible focus, touch alternatives, optional repetition and Ctrl/Cmd guidance follow [the pedagogical guide](docs/PEDAGOGY_65_PLUS.md). Automated checks do not replace testing with learners.
- **Greek-first static build with archived English edition**: The default static build (`bun run build:static`) ships Greek pages only and stores progress in `localStorage` with no login required. The full English edition stays in the repo behind `EN_EDITION=1` (see `docs/decisions/greek-first.md` and `docs/STATIC_DEPLOYMENT.md`).
- **Build-time lesson contracts**: Config parsers and `contracts.test.ts` validate all seeded lessons and theme renderers at build time.
- **Admin panel & auth**: Username login with HMAC-signed session cookies (`SESSION_SECRET` required in production), rate-limited `/admin/login`, and per-user progress tracking when running in server mode.

For detailed curriculum, simulator, and feature notes, see `docs/FEATURES.md`, `docs/CURRICULUM_PLAN.md`, and `docs/ROADMAP.md`.

## Quick Start

```bash
bun install
bun run db:init      # generate schema and create local.db
bun run dev          # http://localhost:5173
```

Log in locally with any username (e.g. `user01`), or visit `http://localhost:5173/admin/login` (default password `admin123`, configurable in `.env`). After 5 failed attempts in 15 minutes from one IP, admin login returns `429`; create the tracking table with `bun run scripts/create-admin-login-attempts.ts`.

### Database scripts

```bash
bun run db:generate  # Generate migration files
bun run db:push      # Push schema to database
bun run db:studio    # Open Drizzle Studio
bun run db:init      # Full initialization (generate + push)
bun run db:setup:local  # Push + seed local SQLite
```

> **Provisioning uses `db:push`, not migrations.** The schema is applied by diffing `src/lib/db/schema.ts` with `drizzle-kit push` (see `scripts/init-db.sh`). Treat `schema.ts` + `db:push` as the source of truth and run `db:push` against both local and Turso databases when changing columns.

### Tests & Checks

After installing dependencies, run `bunx playwright install chromium` once. The full suite checks that Chromium starts before building the app. In a clean checkout, run `bun run db:setup:local` for the account-based tests. Keep test accounts in local SQLite.

```bash
bun run test:browser # Check Chromium without running the suite
bun run check        # Paraglide compile + svelte-check
bun run lint         # Prettier + ESLint
bun run test:unit    # Vitest unit & contract tests
bun run test:e2e     # Playwright end-to-end tests
bun run test         # Full suite
bun run build:static # Greek-first static build
```

Enable local pre-push checks once per clone with `git config core.hooksPath .githooks`. For adding i18n keys, see [docs/i18n-guide.md](docs/i18n-guide.md). For preview deploys and human QA steps, see [docs/TRYING_CHANGES.md](docs/TRYING_CHANGES.md).

## Deployment

- **Static (GitHub Pages)**: `bun run build:static` prerenders all Greek pages with offline service worker support. See [docs/STATIC_DEPLOYMENT.md](docs/STATIC_DEPLOYMENT.md).
- **Server (Vercel + Turso)**: Create a Turso DB (`turso db create laptop-tutorial`), set `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET`, and `NODE_ENV=production` in Vercel, run `bun run db:push`, and deploy with `vercel --prod`.

## Offline KAPI Slides

Standalone offline presentations for teaching in Greek senior centers (ΚΑΠΗ) that run directly over `file://`:

- `static/kapi/index.html` - launcher
- `static/kapi/mathima-1..6.html` - 6 lesson decks (1-4 computer, 5-6 smartphone)
- `static/kapi/start-minipc.bat` / `static/kapi/start-minipc.sh` - fullscreen kiosk launchers
- `static/slides-kapi.html` - 4-in-1 summary deck

Rebuild after editing `scripts/build-kapi-slides.mjs`:

```bash
node scripts/build-kapi-slides.mjs
```

## Tech Stack

- **Framework**: SvelteKit + Svelte 5 (runes)
- **Database**: SQLite (`better-sqlite3`) locally, Turso in production, Drizzle ORM
- **UI**: shadcn-svelte + Tailwind CSS v4
- **i18n**: `@inlang/paraglide-js`
- **Runtime / Testing**: Bun, Vitest, Playwright

## License

MIT
