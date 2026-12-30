# Interactive Laptop Tutorial

<a href="https://deepwiki.com/angelospk/interactive_laptop_turtorial"><img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki"></a>

Svelte 5 educational platform teaching older adults everyday computer and smartphone skills across Windows 11, macOS, Android, and iPhone.

Live Greek static site: [laptop.haroldpoi.dev](https://laptop.haroldpoi.dev/)

## What it includes

- **Four interactive OS simulators** (`docs/SIMULATORS.md`): Windows 11 desktop (Start, taskbar, Quick Settings, windows, browser, Word/Excel drills), macOS (menu bar, Dock, Finder, Spotlight, traffic-light window controls vs. Cmd+Q), Android (plus Samsung One UI / Xiaomi skins), and iPhone (home screen, Control Center, Dynamic Island, Phone, Messages/Viber, Settings, Camera QR, App/Play Store).
- **Guided tours and adaptive learning**: Interactive `guide` lessons with spotlight highlights, optional voice narration (`docs/guides/audio-workflow.md`), and "I know this" skip-ahead. Adaptive skill levels, helper insights (`/synergos`), stateless progress share/challenge links, and a sandbox playground.
- **Scam & phishing drills**: 28 realistic Greek scenarios across email, SMS, Viber, and phone calls (`scam-spotter`) with per-signal explanations.
- **Built for 65+ accessibility** (`docs/PEDAGOGY_65_PLUS.md`): Minimum 44x44px visible targets, no countdown timers or forced fullscreen, one-tap 25% global text zoom, platform-aware keyboard shortcuts (`Ctrl` vs. `Cmd`), gentle "Stuck?" prompts, and offline caching via service worker.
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

```bash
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
