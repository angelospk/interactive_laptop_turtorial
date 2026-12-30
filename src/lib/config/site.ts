/**
 * Central site branding and metadata.
 *
 * Edit name, tagline, repository or donation link here only; every page and
 * the footer read from these constants. The owner is still deciding on the
 * final name/domain, so keep this file as the single place to change it.
 */
export const SITE_NAME = 'Μάθε Τεχνολογία';
export const SITE_TAGLINE =
	'Δωρεάν διαδραστικά μαθήματα υπολογιστή, κινητού και ασφάλειας στο διαδίκτυο';
export const SITE_REPO_URL = 'https://github.com/angelospk/interactive_laptop_turtorial';
export const SITE_DONATE_URL = 'https://revolut.me/angelokyn';
export const SITE_PAYPAL_URL = 'https://paypal.me/AngelosPapamichail';
export const SITE_START_YEAR = 2025;

/**
 * Copyright years shown in the footer: the start year alone until it passes,
 * then a span up to the current year (e.g. «2025–2026»). It updates itself
 * without anyone having to remember to change it.
 */
export function getCopyrightYears(now = new Date()): string {
	const year = now.getFullYear();
	return year <= SITE_START_YEAR ? String(SITE_START_YEAR) : `${SITE_START_YEAR}–${year}`;
}
