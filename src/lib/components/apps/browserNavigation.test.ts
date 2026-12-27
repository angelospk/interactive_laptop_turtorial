import { describe, expect, it } from 'vitest';
import { classifyBrowserUrl, isAiSite } from './browserNavigation';

describe('browser navigation classification', () => {
	it('keeps AI sites separate from search pages', () => {
		expect(isAiSite('gemini.google.com')).toBe(true);
		expect(classifyBrowserUrl('gemini.google.com')).toMatchObject({
			type: 'ai',
			title: 'AI Assistant'
		});
	});

	it('marks unsafe simulated URLs as insecure', () => {
		expect(classifyBrowserUrl('win-prize.game')).toMatchObject({
			type: 'search',
			isSecure: false
		});
	});
});
