import { getLocale } from '$lib/paraglide/runtime';

/**
 * Inline two-language string for hardcoded UI copy (simulators, fake apps).
 *
 * The Greek edition renders `el`; the English edition renders `en`. Kept
 * deliberately tiny so component-local demo data stays next to the markup.
 * Full page navigations switch locale, so `getLocale()` is read at render time.
 */
export function localize(el: string, en: string): string {
	return getLocale() === 'en' ? en : el;
}
