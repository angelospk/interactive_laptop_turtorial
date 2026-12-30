import { describe, expect, it } from 'vitest';
import {
	applyCompletion,
	applyGuideAnswerMap,
	parseStoredProgress,
	parseStoredDevice
} from './localProgress.svelte';

const now = '2026-12-30T10:00:00.000Z';

describe('local-first progress', () => {
	it('computes stars and increments attempts on completion', () => {
		let map = applyCompletion({}, 'lesson-a', 40, now);
		expect(map['lesson-a']).toMatchObject({ completed: true, score: 40, stars: 2, attempts: 1 });
		map = applyCompletion(map, 'lesson-a', 90, now);
		expect(map['lesson-a']).toMatchObject({ completed: true, score: 90, stars: 3, attempts: 2 });
	});

	it('guide answers: known marks incomplete as guide, real solutions are kept', () => {
		const base = applyCompletion({}, 'solved', 100, now);
		const next = applyGuideAnswerMap(
			base,
			{ solved: 'known', fresh: 'known' },
			now
		);
		expect(next['solved']).toMatchObject({ completed: true, score: 100, source: null });
		expect(next['fresh']).toMatchObject({ completed: true, source: 'guide' });
	});

	it('guide answers: unknown only removes guide-marked rows', () => {
		const base = applyGuideAnswerMap({}, { guided: 'known', solved: 'known' }, now);
		const withReal = applyCompletion(base, 'solved', 80, now);
		const next = applyGuideAnswerMap(
			withReal,
			{ guided: 'unknown', solved: 'unknown' },
			now
		);
		expect(next['guided']).toBeUndefined();
		expect(next['solved']).toMatchObject({ completed: true, score: 80 });
	});

	it('parses corrupt or legacy storage safely', () => {
		expect(parseStoredProgress('not json')).toEqual({});
		expect(parseStoredProgress('[1,2]')).toEqual({});
		expect(parseStoredProgress('{"a":{"completed":true}}')).toEqual({ a: { completed: true } });
		expect(parseStoredDevice('windows')).toBe('windows');
		expect(parseStoredDevice('linux')).toBeNull();
	});
});
