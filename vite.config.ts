import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import type { Plugin } from 'vite';

// The URL alone decides the language: Greek at the root, English under /en. The
// default URL patterns know nothing of a deployment base path, so spell it out.
// Keep the strategy in step with the `check` script in package.json.
const base = process.env.BUILD_TARGET === 'static' ? (process.env.BASE_PATH ?? '') : '';
// Greek-first: the English edition is frozen and off in static builds unless
// explicitly enabled with EN_EDITION=1.
const englishEdition = process.env.EN_EDITION === '1';
const urlPatterns = [
	{
		pattern: `${base}/:path(.*)?`,
		localized: [
			['en', `${base}/en/:path(.*)?`],
			['el', `${base}/:path(.*)?`]
		] as [string, string][]
	}
];

/**
 * `static/content` links to `content/`, so the dev server would answer
 * `import '…/content/manifest.json'` with the plain file instead of a module.
 */
const contentImports: Plugin = {
	name: 'content-imports',
	configureServer({ config, middlewares }) {
		middlewares.use((req, _res, next) => {
			if (/^\/content\/.*[?&]import\b/.test(req.url ?? ''))
				req.url = `/@fs${config.root}${req.url}`;
			next();
		});
	}
};

// Browser tests still watch the Vite config during startup. Use polling in
// one-shot runs to avoid exhausting shared Linux inotify instances.
const runOnce =
	process.platform === 'linux' &&
	process.env.VITEST &&
	process.argv.some((arg) => arg === 'run' || arg === '--run');

export default defineConfig({
	...(runOnce ? { server: { watch: { usePolling: true } } } : {}),
	// These builds have different compile-time flags and may share node_modules.
	...(process.env.VITEST && englishEdition ? { cacheDir: 'node_modules/.vite/english' } : {}),
	define: {
		// `bun run build:static` sets BUILD_TARGET=static; Vercel/Cloudflare builds stay dynamic.
		__STATIC_SITE__: JSON.stringify(process.env.BUILD_TARGET === 'static'),
		// English static routes/assets are only included when EN_EDITION=1.
		__EN_EDITION__: JSON.stringify(englishEdition),
		// Optional external API origin for the static build (auth/progress sync, phase 2).
		__API_BASE__: JSON.stringify(process.env.PUBLIC_API_BASE_URL ?? '')
	},
	plugins: [
		contentImports,
		tailwindcss(),
		sveltekit(),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['url', 'baseLocale'],
			...(base && { urlPatterns })
		})
	],
	ssr: {
		noExternal: ['svelte-sonner']
	},
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					// One test file at a time in the shared browser: running many
					// files concurrently exhausted the headless browser here and
					// closed its connection mid-run.
					fileParallelism: false,
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
