import { env } from '$env/dynamic/public';
import { base } from '$app/paths';

/** Pure join: base + relPath, normalizing slashes. */
export function joinContentUrl(base: string, relPath: string): string {
	return `${base.replace(/\/+$/, '')}/${relPath.replace(/^\/+/, '')}`;
}

/**
 * Resolve a content-relative path to a full URL.
 *
 * PUBLIC_CONTENT_BASE_URL wins (e.g. the jsDelivr URL in production); otherwise
 * content is served from the app's own `/content` folder, prefixed with the
 * SvelteKit base path so GitHub Pages project sites work.
 */
export function resolveContentUrl(relPath: string): string {
	const configured = env.PUBLIC_CONTENT_BASE_URL;
	const contentBase = configured || joinContentUrl(base || '', 'content');
	return joinContentUrl(contentBase, relPath);
}
