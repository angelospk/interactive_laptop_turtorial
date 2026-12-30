import { describe, expect, it } from 'vitest';
import { applyOverlay, hasGreek, parsePath, valueAt } from './lessonOverlay';

const config = {
	instructions: 'Οδηγίες',
	count: 5,
	apps: [{ label: 'Τηλέφωνο' }],
	cards: [{ redFlags: ['α'] }, { redFlags: ['β', 'γ'] }]
};

describe('lesson overlays', () => {
	it('parses nested keys and array indices', () => {
		expect(parsePath('instructions')).toEqual(['instructions']);
		expect(parsePath('cards[1].redFlags[0]')).toEqual(['cards', 1, 'redFlags', 0]);
		expect(parsePath('grid[2][10].a')).toEqual(['grid', 2, 10, 'a']);
	});

	it('replaces only the listed strings and leaves the original alone', () => {
		const before = structuredClone(config);
		const english = applyOverlay(config, { 'apps[0].label': 'Phone', 'cards[1].redFlags[0]': 'b' });
		expect(english).toEqual({
			...config,
			apps: [{ label: 'Phone' }],
			cards: [{ redFlags: ['α'] }, { redFlags: ['b', 'γ'] }]
		});
		expect(config).toEqual(before);
	});

	it('skips paths that do not lead to a string', () => {
		const overlay = {
			'apps[9].label': 'x',
			'nope.deep': 'x',
			count: 'x',
			cards: 'x',
			'__proto__.polluted': 'x',
			'instructions.length': 'x'
		};
		expect(applyOverlay(config, overlay)).toEqual(config);
		expect(valueAt(config, 'apps[9].label')).toBeUndefined();
	});

	it('finds Greek at any depth', () => {
		expect(hasGreek(config)).toBe(true);
		expect(hasGreek({ a: ['quiz_https_question', 3] })).toBe(false);
		expect(hasGreek(null)).toBe(false);
		expect(hasGreek(undefined)).toBe(false);
	});
});
