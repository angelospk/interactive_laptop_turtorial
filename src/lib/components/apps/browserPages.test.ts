import { describe, expect, it } from 'vitest';
import { BROWSER_PAGES, browserPageById } from './browserPages';

describe('shared browser page catalog', () => {
	it('contains stable pages for both device simulations', () => {
		expect(BROWSER_PAGES.map((page) => page.id)).toEqual([
			'home',
			'news',
			'weather',
			'gov',
			'bank',
			'warning'
		]);
	});

	it('keeps the warning page visibly insecure', () => {
		expect(browserPageById('warning')).toMatchObject({
			secure: false,
			url: 'http://win-prize.example.com'
		});
	});

	it('uses the same page identity for a mobile browser URL', async () => {
		const { classifyBrowserUrl } = await import('./browserNavigation');
		expect(classifyBrowserUrl('https://bank.example.gr')).toMatchObject({
			type: 'banking',
			title: 'e-Banking',
			isSecure: true
		});
	});
});
