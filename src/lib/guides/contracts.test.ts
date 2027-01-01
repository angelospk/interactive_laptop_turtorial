import { describe, it, expect } from 'vitest';
import { guides, clipIdsFor, taskMatches } from './index';
import { recordingBatches, playedIds, coachClips, idleIds } from './recordingPlan';
import { parseScript } from './script';
import { allClips } from './scripts';
import { allLessons } from '$lib/db/seeds';

// Every `data-guide` the simulations render: literal values, values picked in an
// expression, and the prefix of templated ones (`taskbar-${app.id}` → «taskbar-»).
const sources = import.meta.glob('/src/lib/components/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;
const literal = new Set<string>();
const prefixes: string[] = [];
for (const code of Object.values(sources)) {
	for (const [, value] of code.matchAll(/data-guide="([^"{]+)"/g)) literal.add(value);
	for (const [, prefix] of code.matchAll(/data-guide=\{`([^`$]*)\$\{/g)) prefixes.push(prefix);
	// Toolbar snippets pass their target as a literal argument to data-guide={guide}.
	if (code.includes('data-guide={guide}')) {
		for (const [, args] of code.matchAll(/\{@render (?:command|tool|toggle)\(([\s\S]*?)\)\}/g)) {
			for (const [, value] of args.matchAll(/'(explorer-[\w-]+|word-[\w-]+|excel-[\w-]+)'/g))
				literal.add(value);
		}
	}
	// A value picked in an expression: data-guide={active ? 'close-tab' : undefined}
	for (const [, expr] of code.matchAll(/data-guide=\{([^}`]+)\}/g)) {
		for (const [, value] of expr.matchAll(/'([^']+)'/g)) literal.add(value);
	}
}
const rendered = (target: string) =>
	literal.has(target) || prefixes.some((p) => p && target.startsWith(p));

// A guide is spread over three places (definition, script, seeds); these keep
// them from drifting apart.
describe('guide contracts', () => {
	const clips = allClips();
	const lessonById = new Map(allLessons.map((l) => [l.id, l]));

	for (const guide of Object.values(guides)) {
		it(`${guide.id}: every clip it can play is in a script`, () => {
			const missing = clipIdsFor(guide).filter((id) => !clips.has(id));
			expect(missing).toEqual([]);
		});

		it(`${guide.id}: every step's exercises exist in the guide's module`, () => {
			for (const step of guide.steps) {
				if (step.discussionOnly) expect(step.lessonIds).toEqual([]);
				for (const id of [...step.lessonIds, ...(step.discussionOnly ?? [])]) {
					expect(lessonById.get(id)?.moduleId, `${guide.id}/${step.id} → ${id}`).toBe(
						guide.moduleId
					);
				}
			}
		});

		it(`${guide.id}: every step points at a data-guide some simulation renders`, () => {
			const missing = guide.steps.map((s) => s.target).filter((t) => !rendered(t));
			expect(missing).toEqual([]);
		});

		it(`${guide.id}: step ids are unique`, () => {
			const ids = guide.steps.map((s) => s.id);
			expect(new Set(ids).size).toBe(ids.length);
		});
	}

	for (const moduleId of [
		'module3',
		'module5',
		'module10',
		'module13',
		'gov',
		'bank',
		'iphone',
		'android'
	]) {
		it(`${moduleId}: covers each enabled exercise once, including discussion without credit`, () => {
			const expected = allLessons
				.filter(
					(l) =>
						l.moduleId === moduleId && l.enabled && !['reading', 'guide'].includes(l.lessonType)
				)
				.map((l) => l.id);
			const ids = guides[moduleId].steps.flatMap((step) => [
				...step.lessonIds,
				...(step.discussionOnly ?? [])
			]);
			expect(ids.sort()).toEqual(expected.sort());
		});
	}

	it('only reporting the simulated bank scam can award the bank exercise', () => {
		const credited = guides.module10.steps.filter((step) => step.lessonIds.length);
		expect(credited).toHaveLength(1);
		expect(credited[0].lessonIds).toEqual(['module10-lesson5']);
		const task = credited[0].task!;
		expect(taskMatches(task, { type: 'report-phishing', id: '1', correct: true })).toBe(true);
		expect(taskMatches(task, { type: 'report-phishing', id: '4', correct: true })).toBe(false);
		expect(taskMatches(task, { type: 'report-phishing', id: '1', correct: false })).toBe(false);
	});

	it('requires the requested app, site and direction, and separates search from choosing keywords', () => {
		const stepFor = (moduleId: string, id: string) =>
			guides[moduleId].steps.find((step) => step.id === id)!;
		expect(
			taskMatches(stepFor('module3', 'open-explorer').task!, { type: 'open-app', appId: 'word' })
		).toBe(false);
		expect(stepFor('module5', 'search').lessonIds).toEqual(['module5-lesson3']);
		expect(
			taskMatches(stepFor('module5', 'bookmark').task!, { type: 'bookmark', url: 'news.gr' })
		).toBe(false);
		expect(
			taskMatches(stepFor('module5', 'zoom').task!, { type: 'zoom-page', direction: 'out' })
		).toBe(false);
		expect(guides.module5.steps.filter((step) => step.task)).toHaveLength(10);
	});

	it('every seeded guide lesson points at a defined guide of its own module', () => {
		const guideLessons = allLessons.filter((l) => l.lessonType === 'guide');
		expect(guideLessons.length).toBeGreaterThan(0);
		for (const l of guideLessons) {
			const guideId = (l.config as { guideId?: string } | null)?.guideId ?? '';
			expect(guides[guideId]?.moduleId, l.id).toBe(l.moduleId);
		}
	});
});

it('every offered voice prompt is in exactly one recording batch and its caption survives splitting', () => {
	const clips = allClips();
	const controls = new Set(
		Object.values(sources).flatMap((code) =>
			[...code.matchAll(/common\.coach\.[a-z-]+/g)].map((m) => m[0])
		)
	);
	expect(controls).toEqual(new Set(coachClips));
	expect([...clips.keys()].filter((id) => !playedIds.has(id))).toEqual([...idleIds]);
	const batches = recordingBatches(clips);
	const ids = batches.flatMap((b) => b.lines.map((line) => line.id));
	expect(ids).toHaveLength(playedIds.size);
	expect(new Set(ids)).toEqual(playedIds);
	expect(batches[0].name).toContain('wizard');
	for (const batch of batches) {
		expect(batch.lines.length).toBeLessThanOrEqual(10);
		const markdown = batch.lines.map((line) => '## ' + line.id + '\n' + line.text).join('\n\n');
		expect(markdown).not.toContain('[');
		const split = parseScript(markdown, batch.name);
		for (const [id, { caption }] of split) expect(caption).toBe(clips.get(id)?.caption);
	}
});

it('matches only actions on the invitation, never a draft or an unrelated forward', () => {
	for (const [id, type, to] of [
		['read', 'read-email', undefined],
		['reply', 'reply-email', 'eleni@example.gr'],
		['forward', 'forward-email', 'giannis@example.gr'],
		['delete', 'delete-email', undefined]
	] as const) {
		const task = guides.module6.steps.find((step) => step.id === id)!.task!;
		expect(taskMatches(task, { type, id: 'd1', to }), id).toBe(false);
		expect(taskMatches(task, { type, id: 'outing', to }), id).toBe(true);
	}
});

it('accepts a pasted address or bookmark on the requested secure host only', () => {
	for (const [id, type, site] of [
		['address-bar', 'navigate', 'news.gr'],
		['bookmark', 'bookmark', 'gov.gr']
	]) {
		const task = guides.module5.steps.find((step) => step.id === id)!.task!;
		for (const url of [site, 'https://' + site + '/', 'https://www.' + site + '/']) {
			expect(taskMatches(task, { type, url }), url).toBe(true);
		}
		for (const url of [
			'http://' + site,
			'https://' + site + '.example',
			'https://example.org/' + site,
			undefined
		]) {
			expect(taskMatches(task, { type, url })).toBe(false);
		}
	}
});

it('requires a video call to the intended contact', () => {
	const task = guides.module11.steps.find((step) => step.id === 'call')!.task!;
	expect(taskMatches(task, { type: 'start-videocall', contact: 'Γιώργος', intended: false })).toBe(
		false
	);
	expect(taskMatches(task, { type: 'start-videocall', contact: 'Ελένη', intended: true })).toBe(
		true
	);
});
