import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';

const current = vi.hoisted(() => ({ locale: 'el', page: { route: { id: '/' }, params: {} } }));
vi.mock('$app/state', () => ({
	// A stable page object with live getters: the component imports `page` once,
	// while each test assigns a different route/params before rendering.
	page: {
		get route() {
			return current.page.route;
		},
		get params() {
			return current.page.params;
		}
	}
}));
vi.mock('$lib/paraglide/runtime', () => ({ getLocale: () => current.locale }));

import LanguageToggle from './LanguageToggle.svelte';

function links(locale: 'el' | 'en', id: string, params: Record<string, string>) {
	Object.assign(current, { locale, page: { route: { id }, params } });
	const screen = render(LanguageToggle);
	return {
		greek: screen.getByRole('link', { name: 'Ελληνικά' }),
		english: screen.getByRole('link', { name: 'English' })
	};
}

describe.runIf(IS_ENGLISH_EDITION)('LanguageToggle', () => {
	it('names both languages, marks the current one and links to the same page', async () => {
		const { greek, english } = links('el', '/library/[course]/[sub]', {
			course: 'esm001',
			sub: 'esm001-c1-s1'
		});
		await expect.element(greek).toHaveAttribute('aria-current', 'true');
		await expect.element(english).not.toHaveAttribute('aria-current');
		await expect.element(english).toHaveAttribute('href', '/en/library/esm001/esm001-c1-s1');
	});

	it('leads from an English page back to its Greek one, with a full load', async () => {
		const { greek, english } = links('en', '/modules/[id]', { id: 'module1' });
		await expect.element(english).toHaveAttribute('aria-current', 'true');
		await expect.element(greek).toHaveAttribute('href', '/modules/module1');
		// The locale belongs to the document: a client-side visit would mix languages.
		await expect.element(greek).toHaveAttribute('data-sveltekit-reload');
	});
});

describe.runIf(!IS_ENGLISH_EDITION)('LanguageToggle (Greek-first)', () => {
	it('renders no language links while the English edition is off', () => {
		Object.assign(current, { locale: 'el', page: { route: { id: '/' }, params: {} } });
		const screen = render(LanguageToggle);
		expect(screen.container.querySelector('a')).toBeNull();
	});
});
