import { describe, expect, it } from 'vitest';
import { adviceFor } from './helperAdvice';
import { LOW_SCORE, computeHelperInsights, type InsightLesson } from './helperInsights';
import type { LocalProgressEntry } from './localProgress.svelte';

function lesson(id: string, lessonType = 'click', moduleId = 'module1'): InsightLesson {
	return { id, moduleId, lessonKey: id, titleKey: `${id}_title`, lessonType };
}

function row(partial: Partial<LocalProgressEntry> = {}): LocalProgressEntry {
	return { completed: false, ...partial };
}

function stuckFor(entry: LocalProgressEntry, skipId: string | null = null) {
	const lessons = [lesson('module1-lesson1')];
	const result = computeHelperInsights(lessons, { 'module1-lesson1': entry }, skipId);
	return result.stuck;
}

describe('computeHelperInsights summary', () => {
	it('does not infer difficulty from a pause, only an explicit request for help', () => {
		expect(stuckFor(row({ inProgress: true }))).toEqual([]);
		expect(stuckFor(row({ inProgress: true, requestedHelp: true }))[0].reason).toBe(
			'requested-help'
		);
		expect(stuckFor(row({ completed: true, score: 100, requestedHelp: true }))).toEqual([]);
	});
	it('returns the empty summary when there is no progress at all', () => {
		const result = computeHelperInsights([lesson('a'), lesson('b')], {});
		expect(result).toEqual({
			completed: 0,
			total: 2,
			averageScore: null,
			practiceMs: null,
			lastActiveAt: null,
			stuck: []
		});
		expect(computeHelperInsights([], {}).total).toBe(0);
	});

	it('counts completed lessons out of the enabled lesson list', () => {
		const lessons = [lesson('a'), lesson('b'), lesson('c')];
		const result = computeHelperInsights(lessons, {
			a: row({ completed: true, score: 100 }),
			b: row({ completed: true, score: 100 }),
			gone: row({ completed: true, score: 100 })
		});
		expect(result.completed).toBe(2);
		expect(result.total).toBe(3);
	});

	it('does not crash or produce NaN for old rows missing durationMs, attempts or score', () => {
		const lessons = [lesson('a'), lesson('b'), lesson('c'), lesson('d')];
		const result = computeHelperInsights(lessons, {
			a: { completed: true },
			b: { completed: false },
			c: { completed: true, source: 'guide' },
			d: { completed: true, score: null }
		});
		expect(result.completed).toBe(3);
		expect(result.averageScore).toBeNull();
		expect(result.practiceMs).toBeNull();
		expect(result.lastActiveAt).toBeNull();
		expect(result.stuck).toEqual([]);
		expect([result.averageScore, result.practiceMs]).not.toContain(NaN);
	});

	it('averages solved practice lessons and excludes guide-marked, guide and reading rows', () => {
		const lessons = [
			lesson('module1-lesson1'),
			lesson('module1-lesson2'),
			lesson('module1-lesson3'),
			lesson('module1-guide'),
			lesson('read-esm001-c1-s1')
		];
		const result = computeHelperInsights(lessons, {
			'module1-lesson1': row({ completed: true, score: 80, attempts: 1 }),
			'module1-lesson2': row({ completed: true, score: 91, attempts: 1 }),
			'module1-lesson3': row({ completed: true, score: 100, source: 'guide' }),
			'module1-guide': row({ completed: true, score: 100 }),
			'read-esm001-c1-s1': row({ completed: true, score: 100 })
		});
		// (80 + 91) / 2 = 85.5, rounded to 86: guide-marked and non-practice rows do not count.
		expect(result.averageScore).toBe(86);
		expect(result.completed).toBe(5);
	});

	it('sums durationMs over every row and returns null until some time exists', () => {
		const lessons = [lesson('a'), lesson('b'), lesson('c')];
		expect(
			computeHelperInsights(lessons, {
				a: row({ durationMs: 0 }),
				b: row({ completed: true })
			}).practiceMs
		).toBeNull();

		const result = computeHelperInsights(lessons, {
			a: row({ completed: true, durationMs: 30_000 }),
			b: row({ completed: false, attempts: 1, durationMs: 45_000 }),
			c: row({ durationMs: 15_000 })
		});
		expect(result.practiceMs).toBe(90_000);
	});

	it('takes the latest valid completedAt or lastAttemptAt across rows', () => {
		const later = '2026-01-03T10:00:00.000Z';
		const result = computeHelperInsights([lesson('a'), lesson('b')], {
			a: row({
				completed: true,
				completedAt: '2026-01-01T10:00:00.000Z',
				lastAttemptAt: Date.parse('2026-01-02T10:00:00.000Z')
			}),
			b: row({
				completed: false,
				completedAt: 'not a date',
				lastAttemptAt: later
			})
		});
		expect(result.lastActiveAt).toEqual(new Date(later));

		expect(
			computeHelperInsights([lesson('a')], {
				a: row({ completedAt: 'nope', lastAttemptAt: null })
			}).lastActiveAt
		).toBeNull();
	});
});

describe('computeHelperInsights stuck detector', () => {
	it('flags a restarted lesson as unfinished once it has been attempted', () => {
		expect(stuckFor(row({ completed: false, attempts: 1 }))).toMatchObject([
			{ reason: 'unfinished', attempts: 1 }
		]);
		expect(stuckFor(row({ completed: false, attempts: 4 }))).toMatchObject([
			{ reason: 'unfinished', attempts: 4 }
		]);
		expect(stuckFor(row({ completed: false, attempts: 0 }))).toEqual([]);
		expect(stuckFor(row({ completed: false }))).toEqual([]);
	});

	it('flags low scores: under 50 on one attempt, or under 70 on two or more', () => {
		expect(stuckFor(row({ completed: true, score: 49, attempts: 1 }))).toMatchObject([
			{ reason: 'low-score', attempts: 1 }
		]);
		expect(stuckFor(row({ completed: true, score: 50, attempts: 1 }))).toEqual([]);
		expect(stuckFor(row({ completed: true, score: 60, attempts: 1 }))).toEqual([]);
		expect(stuckFor(row({ completed: true, score: 69, attempts: 2 }))).toMatchObject([
			{ reason: 'low-score', attempts: 2 }
		]);
		expect(stuckFor(row({ completed: true, score: 70, attempts: 2 }))).toEqual([]);
		expect(stuckFor(row({ completed: true, score: 50, attempts: 2 }))).toMatchObject([
			{ reason: 'low-score', attempts: 2 }
		]);
		expect(stuckFor(row({ completed: true, score: 100, attempts: 5 }))).toEqual([]);
		// An old row with no attempts still flags a score under 50, without NaN.
		const legacy = stuckFor(row({ completed: true, score: 40 }));
		expect(legacy).toMatchObject([{ reason: 'low-score', attempts: 0 }]);
	});

	it('ignores guide-marked rows when looking for low scores', () => {
		const entries: LocalProgressEntry[] = [
			row({ completed: true, score: 10, attempts: 5, source: 'guide' }),
			row({ completed: true, score: 60, attempts: 3, source: 'guide' })
		];
		for (const entry of entries) expect(stuckFor(entry)).toEqual([]);
	});

	it('flags a guide-unknown answer, unless real struggle applies first', () => {
		expect(stuckFor(row({ completed: false, guideUnknown: true }))).toMatchObject([
			{ reason: 'guide-unknown', attempts: 0 }
		]);
		expect(stuckFor(row({ completed: false, attempts: 1, guideUnknown: true }))).toMatchObject([
			{ reason: 'unfinished', attempts: 1 }
		]);
		expect(stuckFor(row({ completed: false, guideUnknown: undefined }))).toEqual([]);
		expect(
			stuckFor(row({ completed: true, score: 90, guideUnknown: true, source: undefined }))
		).toEqual([]);
	});

	it('orders real struggle before guide unknowns, then by attempts, keeping curriculum order', () => {
		const lessons = [
			lesson('guide-first'),
			lesson('low-1'),
			lesson('unfinished-1'),
			lesson('guide-second'),
			lesson('unfinished-2'),
			lesson('low-2')
		];
		const result = computeHelperInsights(lessons, {
			'guide-first': row({ completed: false, guideUnknown: true }),
			'low-1': row({ completed: true, score: 60, attempts: 3 }),
			'unfinished-1': row({ completed: false, attempts: 1 }),
			'guide-second': row({ completed: false, guideUnknown: true }),
			'unfinished-2': row({ completed: false, attempts: 2 }),
			'low-2': row({ completed: true, score: 60, attempts: 3 })
		});
		expect(result.stuck.map((s) => s.lesson.id)).toEqual(['unfinished-2', 'unfinished-1', 'low-1']);
		expect(result.stuck.every((s) => s.reason !== 'guide-unknown')).toBe(true);
	});

	it('limits the list to at most three lessons', () => {
		const lessons = ['a', 'b', 'c', 'd', 'e'].map((id) => lesson(id));
		const progress = Object.fromEntries(
			lessons.map((l) => [l.id, row({ completed: false, attempts: 1 })])
		);
		const result = computeHelperInsights(lessons, progress);
		expect(result.stuck).toHaveLength(3);
		expect(result.stuck.map((s) => s.lesson.id)).toEqual(['a', 'b', 'c']);
	});

	it('skips the hero lesson in stuck only, leaving the summary intact', () => {
		const lessons = [lesson('hero-lesson'), lesson('other')];
		const progress = {
			'hero-lesson': row({ completed: true, score: 60, attempts: 2, durationMs: 50_000 }),
			other: row({ completed: true, score: 90, attempts: 1 })
		};
		const withSkip = computeHelperInsights(lessons, progress, 'hero-lesson');
		expect(withSkip.stuck).toEqual([]);
		expect(withSkip.completed).toBe(2);
		expect(withSkip.averageScore).toBe(75);
		expect(withSkip.practiceMs).toBe(50_000);

		const withoutSkip = computeHelperInsights(lessons, progress);
		expect(withoutSkip.stuck.map((s) => s.lesson.id)).toEqual(['hero-lesson']);
	});
});

describe('adviceFor', () => {
	it('keeps the low-score threshold at 70', () => {
		expect(LOW_SCORE).toBe(70);
	});

	const groups: [string[], string][] = [
		[
			['click', 'hover', 'double-click', 'right-click', 'drag', 'scroll'],
			'Αφήστε το χέρι να ξεκουραστεί στο τραπέζι. Πρώτα αργά, μετά πιο γρήγορα.'
		],
		[
			['typing', 'keyboard-action'],
			'Πείτε το πλήκτρο με το όνομά του και αφήστε χρόνο να το βρει.'
		],
		[
			['desktop-simulation', 'browser', 'mac-simulation', 'file-explorer', 'window-management'],
			'Ρωτήστε «τι βλέπεις στην οθόνη;» πριν πείτε πού να πατήσει.'
		],
		[
			['mobile-sim', 'mobile-tap'],
			'Το κινητό το κρατάει όποιος μαθαίνει. Εσείς βοηθάτε μόνο με λόγια.'
		],
		[
			['gov-simulation', 'health-simulation'],
			'Θυμίστε ότι είναι άσκηση: κανένα στοιχείο δεν στέλνεται πουθενά.'
		],
		[['quiz', 'scam-spotter'], 'Διαβάστε το μαζί δυνατά και ρωτήστε «τι σου φαίνεται περίεργο;».'],
		[
			['guide', 'reading', 'unknown-type', ''],
			'Κάντε το μαζί μία φορά και μετά αφήστε να το ξανακάνει χωρίς βοήθεια.'
		]
	];

	it.each(groups)('selects the coaching line for %j', (types, expected) => {
		for (const type of types) expect(adviceFor(type)).toBe(expected);
	});
});
