import { describe, expect, it } from 'vitest';
import {
	enabledLessonEntries,
	enabledModuleEntries,
	listEnabledLessonMeta,
	listEnabledLessonSummariesForModule,
	listEnabledLessonsForModule,
	listEnabledModules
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
