import { describe, expect, it } from 'vitest';
import type { GroupedModules } from './config/moduleOrganization';
import { pickStarterLesson, splitGroupsForLevel } from './homeLevel';
import type { ResumeLesson } from './resume';

function lesson(moduleId: string, id: string, orderIndex = 0): ResumeLesson {
	return { id, moduleId, lessonKey: id, titleKey: id, orderIndex };
}

const lessons: ResumeLesson[] = [
	lesson('module1', 'module1-guide'),
	lesson('module1', 'module1-lesson1', 1),
	lesson('module1', 'read-esm001-c1-s3-module1', 2),
	lesson('module2', 'module2-guide'),
	lesson('module2', 'module2-lesson1', 1),
	lesson('module3', 'module3-guide'),
	lesson('module3', 'module3-lesson1', 1),
	lesson('mac', 'mac-guide'),
	lesson('mac', 'mac-intro', 1),
	lesson('android', 'android-guide'),
	lesson('android', 'android-open-viber', 1),
	lesson('iphone', 'iphone-guide'),
	lesson('iphone', 'iphone-open-facetime', 1)
];

describe('pickStarterLesson', () => {
	it('starts each device with its own module guide', () => {
		expect(pickStarterLesson(lessons, {}, 'windows')?.id).toBe('module1-guide');
		expect(pickStarterLesson(lessons, {}, 'mac')?.id).toBe('module1-guide');
		expect(pickStarterLesson(lessons, {}, 'android')?.id).toBe('android-guide');
		expect(pickStarterLesson(lessons, {}, 'iphone')?.id).toBe('iphone-guide');
		expect(pickStarterLesson(lessons, {}, null)?.id).toBe('module1-guide');
	});

	it('moves past a completed guide to the next practice lesson, skipping readings', () => {
		expect(
			pickStarterLesson(lessons, { 'module1-guide': { completed: true } }, 'windows')?.id
		).toBe('module1-lesson1');
		expect(
			pickStarterLesson(
				lessons,
				{ 'module1-guide': { completed: true }, 'module1-lesson1': { completed: true } },
				'windows'
			)?.id
		).toBe('module2-guide');
	});

	it('returns null when there is no lesson left to start', () => {
		expect(pickStarterLesson([], {}, 'windows')).toBeNull();
	});
});

const categoryIds = [
	'basics',
	'windows',
	'mobile',
	'mac',
	'internet',
	'apps',
	'security',
	'digital-life',
	'other'
];

const groups: GroupedModules<{ id: string }>[] = [
	...categoryIds.map((id) => ({
		category: { id, title: id, moduleIds: [] },
		modules: [{ id: `${id}-module` }]
	})),
	{ category: null, modules: [{ id: 'uncategorized-module' }] }
];

describe('splitGroupsForLevel', () => {
	it('never loses or duplicates a group at any level', () => {
		for (const level of ['new', 'beginner', 'familiar'] as const) {
			const { open, folded } = splitGroupsForLevel(groups, level);
			const combined = [...open, ...folded];
			expect(combined).toHaveLength(groups.length);
			expect(new Set(combined.map((g) => g.category?.id ?? null))).toEqual(
				new Set(groups.map((g) => g.category?.id ?? null))
			);
		}
	});

	it('folds everything for new and keeps everything open for familiar', () => {
		expect(splitGroupsForLevel(groups, 'new')).toEqual({ open: [], folded: groups });
		expect(splitGroupsForLevel(groups, 'familiar')).toEqual({ open: groups, folded: [] });
	});

	it('opens basics, device and security groups for beginner and folds the rest', () => {
		const { open, folded } = splitGroupsForLevel(groups, 'beginner');
		expect(open.map((g) => g.category?.id)).toEqual([
			'basics',
			'windows',
			'mobile',
			'mac',
			'security'
		]);
		expect(folded.map((g) => g.category?.id ?? null)).toEqual([
			'internet',
			'apps',
			'digital-life',
			'other',
			null
		]);
	});
});
