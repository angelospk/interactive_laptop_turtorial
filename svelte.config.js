import adapter from '@sveltejs/adapter-vercel';
import cloudflareAdapter from '@sveltejs/adapter-cloudflare';
import staticAdapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const isCloudflarePreview = process.env.CLOUDFLARE_PAGES === 'true';
// `bun run build:static` produces the GitHub Pages site in ./static-site.
// Every app page is prerendered; server-only routes (API, admin) are excluded
// with adapter-static's `strict: false` and stay available in the Vercel build.
const isStatic = process.env.BUILD_TARGET === 'static';
// Greek-first: English stays frozen in the repo but is not routed or shipped
// by default. Set EN_EDITION=1 to build the English static edition again.
const englishEdition = process.env.EN_EDITION === '1';
// The site is served from its custom domain (laptop.haroldpoi.dev), so the
// base path is empty by default. Set BASE_PATH=/interactive_laptop_turtorial
// to build a GitHub Pages project-site URL instead.
const base = isStatic ? (process.env.BASE_PATH ?? '') : '';

// The English twin of every page, only while the English edition is enabled.
// `*` covers only the Greek URLs.
const englishEntries =
	isStatic && englishEdition
		? await runnerImport('./src/lib/content/catalog.ts', {
				define: {
					__STATIC_SITE__: JSON.stringify(isStatic),
					__EN_EDITION__: JSON.stringify(englishEdition),
					__API_BASE__: JSON.stringify(process.env.PUBLIC_API_BASE_URL ?? '')
				},
				resolve: { alias: { $lib: fileURLToPath(new URL('./src/lib', import.meta.url)) } }
			}).then(({ module }) => module.englishEntries())
		: [];
const englishAsset = /^(?:en|kapi\/en|content\/en)\//;

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: isStatic
			? staticAdapter({
					pages: 'static-site',
					assets: 'static-site',
					fallback: undefined,
					precompress: false,
					strict: false
				})
			: isCloudflarePreview
				? cloudflareAdapter({ config: 'wrangler.toml' })
				: adapter(),
		paths: { base },
		// In the server build a public page can link to a learner's private home.
		// Resolve those links at request time, when the session is available.
		prerender: { entries: ['*', ...englishEntries], crawl: isStatic },
		serviceWorker: {
			// `$service-worker`'s files list is generated from the static folder
			// before the post-build prune, so hide English files here too.
			files: (file) => !/\.DS_Store/.test(file) && (englishEdition || !englishAsset.test(file))
		},
		alias: {
			'@/*': './src/*',
			'@lib/*': './src/lib/*',
			'@components/*': './src/components/*',
			'@routes/*': './src/routes/*',
			'@stores/*': './src/stores/*',
			'@types/*': './src/types/*',
			'@utils/*': './src/utils/*',
			'@assets/*': './src/assets/*'
		}
	}
};

export default config;
