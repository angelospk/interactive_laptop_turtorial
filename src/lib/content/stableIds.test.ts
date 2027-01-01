import { describe, expect, it } from 'vitest';
import { allLessons, allModules } from '$lib/db/seeds';
import manifestJson from '../../../content/manifest.json';
import lock from '../../../content/stable-ids.lock.json';
import type { Manifest } from '$lib/content/manifest';

/**
 * Freezes the public content identity: module, lesson and theory-section IDs.
 *
 * `user_progress.lesson_id` has ON DELETE CASCADE and saved progress belongs to
 * these exact IDs. A lesson may only be retired by toggling `enabled: false`
 * (and keeping its ID here), never by deleting or reusing an ID. Adding new
 * content requires adding its IDs to content/stable-ids.lock.json in the same
 * commit — an intentional, reviewable change.
 */
describe('stable content IDs', () => {
	const manifest = manifestJson as Manifest;
	const sectionIds = manifest.courses
		.flatMap((course) => course.chapters.flatMap((chapter) => chapter.subsections))
		.map((sub) => sub.id);

	it('keeps every seeded module ID', () => {
		const current = allModules.map((module) => module.id).sort();
		expect(current).toEqual(lock.modules);
		expect(new Set(current).size).toBe(current.length);
	});

	it('keeps every seeded lesson ID (268 at freeze time)', () => {
		const current = allLessons.map((lesson) => lesson.id).sort();
		expect(lock.lessons).toHaveLength(268);
		expect(current).toEqual(lock.lessons);
		expect(new Set(current).size).toBe(current.length);
	});

	it('keeps every theory section ID (91 at freeze time)', () => {
		expect(lock.sections).toHaveLength(91);
		expect([...sectionIds].sort()).toEqual(lock.sections);
		expect(new Set(sectionIds).size).toBe(sectionIds.length);
	});

	it('has no progress-relevant lesson outside the lock file', () => {
		const lockedLessons = new Set(lock.lessons);
		const unlocked = allLessons.filter((lesson) => !lockedLessons.has(lesson.id));
		expect(unlocked).toEqual([]);
	});
});
