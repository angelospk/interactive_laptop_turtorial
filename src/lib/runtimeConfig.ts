declare const __STATIC_SITE__: boolean;
declare const __EN_EDITION__: boolean;
declare const __API_BASE__: string;

/** True only in the GitHub Pages static build (`bun run build:static`). */
export const IS_STATIC_SITE: boolean =
	typeof __STATIC_SITE__ === 'boolean' ? __STATIC_SITE__ : false;

/**
 * True only when the English edition is explicitly enabled (`EN_EDITION=1`).
 * Greek-first is the default everywhere: the language toggle is hidden and
 * the static build ships no English pages or translation assets.
 */
export const IS_ENGLISH_EDITION: boolean =
	typeof __EN_EDITION__ === 'boolean' ? __EN_EDITION__ : false;

/**
 * English lessons/theory are bundled only when the English edition is enabled,
 * or in a non-static build where `/en/` is still served dynamically.
 */
export const HAS_ENGLISH_CONTENT: boolean = IS_ENGLISH_EDITION || !IS_STATIC_SITE;

/**
 * Optional origin of the separate auth/progress/admin API for the static build.
 * Empty means same-origin (the Vercel app) or, for the static build, local-only.
 */
export const API_BASE_URL: string = typeof __API_BASE__ === 'string' ? __API_BASE__ : '';

export function apiUrl(path: string): string {
	return API_BASE_URL ? `${API_BASE_URL.replace(/\/+$/, '')}${path}` : path;
}
