import type { Locale } from '$lib/paraglide/runtime';

/** URL prefix of an edition: Greek lives at the root, English under `/en`. */
export function localePrefix(locale: Locale): '' | '/en' {
	return locale === 'en' ? '/en' : '';
}
