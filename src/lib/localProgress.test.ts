import { describe, expect, it } from 'vitest';
import {
	applyCompletion,
	applyPracticeStart,
	applyGuideAnswerMap,
	applyRestart,
	countCleanLessons,
	effectiveSkillLevel,
	levelUpOffer,
	parseStoredDevice,
	parseStoredProgress,
	parseStoredSkill
} from './localProgress.svelte';

const now = '2026-12-30T10:00:00.000Z';

describe('local-first progress', () => {
	it('remembers an interrupted exercise without logging inputs or counting attempts', () => {
		const started = applyPracticeStart({}, 'email', now);
		expect(started.email).toEqual({ completed: false, lastAttemptAt: now, inProgress: true });
		const guided = applyPracticeStart(started, 'email', now, true);
		expect(guided.email.requestedHelp).toBe(true);
		const solved = applyCompletion(guided, 'email', 100, now);
		expect(solved.email.attempts).toBe(1);
		expect(solved.email.inProgress).toBeUndefined();
		expect(solved.email.requestedHelp).toBeUndefined();
		expect(applyPracticeStart(solved, 'email', now, true)).toBe(solved);
		expect(applyPracticeStart(solved, 'a-guide', now)).toBe(solved);
		expect(applyPracticeStart(solved, 'read-a', now)).toBe(solved);
		expect(
			applyGuideAnswerMap(guided, { email: 'known' }, now).email.requestedHelp
		).toBeUndefined();
	});

	it('computes stars, accumulates durationMs, and increments attempts on completion', () => {
		let map = applyCompletion({}, 'lesson-a', 40, now, 12000);
		expect(map['lesson-a']).toMatchObject({
			completed: true,
			score: 40,
			stars: 2,
			attempts: 1,
			durationMs: 12000
		});
		map = applyCompletion(map, 'lesson-a', 90, now, 8000);
		expect(map['lesson-a']).toMatchObject({
			completed: true,
			score: 90,
			stars: 3,
			attempts: 2,
			durationMs: 20000
		});
	});

	it('restart reopens a lesson while preserving attempts and durationMs', () => {
		const done = applyCompletion({}, 'lesson-a', 60, now, 15000);
		const reopened = applyRestart(done, 'lesson-a');
		expect(reopened['lesson-a']).toMatchObject({
			completed: false,
			score: null,
			stars: null,
			attempts: 1,
			durationMs: 15000
		});
	});

	it('guide answers: known marks incomplete as guide, real solutions are kept', () => {
		const base = applyCompletion({}, 'solved', 100, now);
		const next = applyGuideAnswerMap(base, { solved: 'known', fresh: 'known' }, now);
		expect(next['solved']).toMatchObject({ completed: true, score: 100, source: null });
		expect(next['fresh']).toMatchObject({ completed: true, source: 'guide' });
	});

	it('guide answers: unknown marks guide rows as guideUnknown while keeping real solutions', () => {
		const base = applyGuideAnswerMap({}, { guided: 'known', solved: 'known' }, now);
		const withReal = applyCompletion(base, 'solved', 80, now);
		const next = applyGuideAnswerMap(withReal, { guided: 'unknown', solved: 'unknown' }, now);
		expect(next['guided']).toEqual({ completed: false, guideUnknown: true });
		expect(next['solved']).toMatchObject({ completed: true, score: 80 });
	});

	it('counts clean practice lessons and computes skill level & level-up offers', () => {
		let map = applyCompletion({}, 'module1-lesson1', 90, now);
		map = applyCompletion(map, 'module1-guide', 100, now); // guide excluded
		map = applyCompletion(map, 'read-esm001-c1-s1', 100, now); // reading excluded
		map = applyCompletion(map, 'module1-lesson2', 60, now); // below CLEAN_SCORE
		expect(countCleanLessons(map)).toBe(1);

		expect(effectiveSkillLevel(null, {})).toBe('beginner');
		expect(effectiveSkillLevel(null, map)).toBe('familiar');
		expect(effectiveSkillLevel({ level: 'new', cleanAtSet: 0, snoozedAtClean: null }, map)).toBe(
			'new'
		);

		expect(levelUpOffer({ level: 'new', cleanAtSet: 0, snoozedAtClean: null }, 4)).toBeNull();
		expect(levelUpOffer({ level: 'new', cleanAtSet: 0, snoozedAtClean: null }, 5)).toBe('beginner');
		expect(levelUpOffer({ level: 'new', cleanAtSet: 0, snoozedAtClean: 5 }, 9)).toBeNull();
		expect(levelUpOffer({ level: 'new', cleanAtSet: 0, snoozedAtClean: 5 }, 10)).toBe('beginner');
		expect(levelUpOffer({ level: 'beginner', cleanAtSet: 2, snoozedAtClean: null }, 14)).toBe(
			'familiar'
		);
		expect(levelUpOffer({ level: 'familiar', cleanAtSet: 0, snoozedAtClean: null }, 50)).toBeNull();
	});

	it('parses corrupt or legacy storage safely', () => {
		expect(parseStoredProgress('not json')).toEqual({});
		expect(parseStoredProgress('[1,2]')).toEqual({});
		expect(parseStoredProgress('{"a":{"completed":true}}')).toEqual({ a: { completed: true } });
		expect(parseStoredDevice('windows')).toBe('windows');
		expect(parseStoredDevice('linux')).toBeNull();
		expect(parseStoredSkill('not json')).toBeNull();
		expect(parseStoredSkill('{"level":"wizard"}')).toBeNull();
		expect(parseStoredSkill('{"level":"new","cleanAtSet":2,"snoozedAtClean":null}')).toEqual({
			level: 'new',
			cleanAtSet: 2,
			snoozedAtClean: null
		});
	});
});
