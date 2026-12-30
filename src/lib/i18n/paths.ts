import { resolve as resolvePath } from '$app/paths';
import { getLocale, type Locale } from '$lib/paraglide/runtime';
import { localePrefix } from './localePath';

const resolveIn = (locale: Locale, id: string, params?: Record<string, string>): string =>
	(resolvePath as (id: string, params?: Record<string, string>) => string)(
		localePrefix(locale) + id,
		params
	);

/**
 * `resolve` from `$app/paths` that stays in the visitor's edition: on an
 * English page `/library` becomes `/en/library`. Use this for every app link
 * (ESLint rejects the unlocalized one).
 */
export const resolve = ((id: string, params?: Record<string, string>) =>
	resolveIn(getLocale(), id, params)) as typeof resolvePath;

/**
 * Link to the same page (`page` from `$app/state`) in the given edition. Load it
 * with `data-sveltekit-reload`: the locale belongs to the document, so
 * `<html lang>` and every message change together.
 */
export function editionHref(
	page: { route: { id: string | null }; params: Record<string, string | undefined> },
	locale: Locale
): string {
	const params = Object.fromEntries(
		Object.entries(page.params).map(([name, value]) => [name, encodeURIComponent(value ?? '')])
	);
	return resolveIn(locale, page.route.id ?? '/', params);
}
