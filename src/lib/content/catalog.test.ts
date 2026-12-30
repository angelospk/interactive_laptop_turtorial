import { describe, expect, it } from 'vitest';
import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';
import {
	enabledLessonEntries,
	enabledModuleEntries,
	englishEntries,
	listEnabledLessonMeta,
	listEnabledLessonSummariesForModule,
	listEnabledLessonsForModule,
	listEnabledModules,
	toEnglishLesson
} from './catalog';

describe('static catalog from seeds', () => {
	it('lists 20 enabled modules and 256 enabled lessons in module order', () => {
		const modules = listEnabledModules();
		expect(modules).toHaveLength(20);
		const lessons = listEnabledLessonMeta();
		expect(lessons).toHaveLength(256);
		const moduleOrder = new Map(modules.map((m, i) => [m.id, i]));
		for (let i = 1; i < lessons.length; i++) {
			const a = lessons[i - 1];
			const b = lessons[i];
			const orderA = moduleOrder.get(a.moduleId)!;
			const orderB = moduleOrder.get(b.moduleId)!;
			expect(orderA < orderB || (orderA === orderB && a.orderIndex <= b.orderIndex)).toBe(true);
		}
	});

	it('returns full lessons for a lesson page and summaries without config for module grids', () => {
		const full = listEnabledLessonsForModule('module1');
		expect(full.length).toBeGreaterThan(0);
		expect(full[0]).toHaveProperty('config');
		const summaries = listEnabledLessonSummariesForModule('module1');
		expect(summaries.length).toBe(full.length);
		expect('config' in summaries[0]).toBe(false);
	});

	it('builds unique prerender entries for every enabled module and lesson URL', () => {
		const moduleEntries = enabledModuleEntries();
		expect(moduleEntries).toHaveLength(20);
		const lessonEntries = enabledLessonEntries();
		expect(lessonEntries.length).toBeGreaterThan(200);
		const urls = lessonEntries.map((e) => `${e.id}/${e.lesson}`);
		expect(new Set(urls).size).toBe(urls.length);
		// Disabled lessons are never prerendered as pages.
		expect(lessonEntries.some((e) => e.lesson.startsWith('read'))).toBe(true);
	});
});

describe.runIf(IS_ENGLISH_EDITION)('English catalogue', () => {
	const lesson = (lessonType: string, config: unknown) => ({
		id: 'x',
		lessonType,
		titleKey: 'x_title',
		config
	});

	it('translates a lesson with an overlay and needs none when nothing is Greek', () => {
		const greek = lesson('click', { instructions: 'Πατήστε', rounds: 3 });
		expect(toEnglishLesson(greek, undefined)).toBeNull();
		expect(toEnglishLesson(greek, { instructions: 'Press' })?.config).toEqual({
			instructions: 'Press',
			rounds: 3
		});
		const quiz = lesson('quiz', { question: 'quiz_https_question' });
		expect(toEnglishLesson(quiz, undefined)).toBe(quiz);
	});

	it('gives a reading its English text and title, or hides it', () => {
		const reading = lesson('reading', { mdPath: 'md/esm001/c1/s1.md' });
		expect(toEnglishLesson(reading, undefined)).toMatchObject({
			titleKey: 'Overview',
			config: { mdPath: 'en/md/esm001/c1/s1.md' }
		});
		expect(toEnglishLesson(lesson('reading', { mdPath: 'md/nope.md' }), undefined)).toBeNull();
	});

	it('lists a subset of the Greek lessons, with the same IDs and no empty module', () => {
		const greek = new Set(listEnabledLessonMeta().map((l) => l.id));
		const english = listEnabledLessonMeta('en');
		expect(english.length).toBeGreaterThan(0);
		expect(english.every((l) => greek.has(l.id))).toBe(true);
		for (const mod of listEnabledModules('en'))
			expect(listEnabledLessonsForModule(mod.id, 'en').length).toBeGreaterThan(0);
	});

	it('serves the pilot lesson in English without touching the Greek one', () => {
		const instructions = (locale: 'el' | 'en') =>
			(
				listEnabledLessonsForModule('module1', locale).find((l) => l.id === 'module1-lesson1')
					?.config as { instructions: string }
			).instructions;
		expect(instructions('en')).toBe('Move the mouse over the balloons to pop them!');
		expect(instructions('el')).toMatch(/μπαλόνια/);
	});

	it('prerenders an English twin for every Greek page', () => {
		// 10 fixed pages + 91 sections + 20 modules + the lessons.
		const entries = englishEntries();
		expect(entries).toHaveLength(10 + 91 + 20 + enabledLessonEntries().length);
		expect(new Set(entries).size).toBe(entries.length);
	});
});
