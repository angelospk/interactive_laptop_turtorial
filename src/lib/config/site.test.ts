import { describe, expect, test } from 'vitest';
import {
	SITE_DONATE_URL,
	SITE_NAME,
	SITE_PAYPAL_URL,
	SITE_REPO_URL,
	SITE_START_YEAR,
	SITE_TAGLINE,
	getCopyrightYears
} from './site';

describe('site config', () => {
	test('uses 2025 as the start year', () => {
		expect(SITE_START_YEAR).toBe(2025);
	});

	test('getCopyrightYears returns only the start year for 2025 and earlier', () => {
		expect(getCopyrightYears(new Date(2025, 0, 1))).toBe('2025');
		expect(getCopyrightYears(new Date(2024, 11, 31))).toBe('2025');
	});

	test('getCopyrightYears spans from the start year to the current year', () => {
		expect(getCopyrightYears(new Date(2026, 0, 1))).toBe('2025–2026');
		expect(getCopyrightYears(new Date(2028, 11, 31))).toBe('2025–2028');
	});

	test('exposes the site identity and links', () => {
		expect(SITE_NAME).toBe('Μάθε Τεχνολογία');
		expect(SITE_TAGLINE).toBe(
			'Δωρεάν διαδραστικά μαθήματα υπολογιστή, κινητού και ασφάλειας στο διαδίκτυο'
		);
		expect(SITE_REPO_URL).toBe('https://github.com/angelospk/interactive_laptop_turtorial');
		expect(SITE_DONATE_URL).toBe('https://revolut.me/angelokyn');
		expect(SITE_PAYPAL_URL).toBe('https://paypal.me/AngelosPapamichail');
	});
});
