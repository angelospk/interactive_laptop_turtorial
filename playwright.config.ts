// The app reads its configuration from .env; without this the admin test runs
// against a password the server does not have.
import 'dotenv/config';
import { defineConfig } from '@playwright/test';

// When E2E_BASE_URL is set, run against an already-running server (e.g. `bun run dev`)
// instead of building+previewing. Useful where the prod build can't run locally.
const externalBase = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 4173);
const staticSite = process.env.E2E_STATIC === '1';

export default defineConfig({
	testDir: 'e2e',
	use: { baseURL: externalBase ?? `http://localhost:${port}` },
	webServer: externalBase
		? undefined
		: {
				command: staticSite
					? 'node scripts/serve-static.mjs'
					: `bun run build && bun run preview --port ${port} --strictPort`,
				// This timeout includes the full server build before the preview can start.
				timeout: 180_000,
				port,
				// The preview is a production build, which refuses to sign sessions
				// without a secret. A throwaway one lets e2e run on any machine.
				env: {
					SESSION_SECRET: process.env.SESSION_SECRET ?? 'e2e-only-session-secret-not-for-prod',
					TURSO_DATABASE_URL: '',
					TURSO_AUTH_TOKEN: '',
					EN_EDITION: process.env.EN_EDITION ?? '',
					PORT: String(port),
					BASE_PATH: process.env.BASE_PATH ?? ''
				}
			}
});
