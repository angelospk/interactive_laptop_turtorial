import adapter from '@sveltejs/adapter-vercel';
import cloudflareAdapter from '@sveltejs/adapter-cloudflare';
import staticAdapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const isCloudflarePreview = process.env.CLOUDFLARE_PAGES === 'true';
// `bun run build:static` produces the GitHub Pages site in ./static-site.
// Every app page is prerendered; server-only routes (API, admin) are excluded
// with adapter-static's `strict: false` and stay available in the Vercel build.
const isStatic = process.env.BUILD_TARGET === 'static';
// The site is served from its custom domain (laptop.haroldpoi.dev), so the
// base path is empty by default. Set BASE_PATH=/interactive_laptop_turtorial
// to build a GitHub Pages project-site URL instead.
const base = isStatic
	? (process.env.BASE_PATH ?? '')
	: '';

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
