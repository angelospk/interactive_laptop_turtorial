declare const __STATIC_SITE__: boolean;
declare const __API_BASE__: string;

/** True only in the GitHub Pages static build (`bun run build:static`). */
export const IS_STATIC_SITE: boolean =
	typeof __STATIC_SITE__ === 'boolean' ? __STATIC_SITE__ : false;

/**
 * Optional origin of the separate auth/progress/admin API for the static build.
 * Empty means same-origin (the Vercel app) or, for the static build, local-only.
 */
export const API_BASE_URL: string = typeof __API_BASE__ === 'string' ? __API_BASE__ : '';

export function apiUrl(path: string): string {
	return API_BASE_URL ? `${API_BASE_URL.replace(/\/+$/, '')}${path}` : path;
}
