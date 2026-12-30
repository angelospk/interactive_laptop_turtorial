import { describe, expect, it } from 'vitest';
import { extractLocaleFromUrl, getLocale, strategy } from '$lib/paraglide/runtime';
import { reroute } from '../../hooks';

describe('locale from the URL', () => {
	it('is decided by the URL alone, with Greek as the default', () => {
		expect(strategy).toEqual(['url', 'baseLocale']);
		expect(getLocale()).toBe('el');
		expect(extractLocaleFromUrl('https://x.test/library')).toBe('el');
		expect(extractLocaleFromUrl('https://x.test/en/library')).toBe('en');
		// Only a whole `en` segment is a locale.
		expect(extractLocaleFromUrl('https://x.test/energy')).toBe('el');
	});

	it.each([
		['/en/', '/'],
		['/en/modules/module1/hover-balloons', '/modules/module1/hover-balloons'],
		['/library', '/library']
	])('serves %s from the route of %s', (path, route) => {
		expect(reroute({ url: new URL(path, 'https://x.test'), fetch })).toBe(route);
	});
});
