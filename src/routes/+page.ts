import type { PageLoad } from './$types';
import { listEnabledLessonMeta, listEnabledModules } from '$lib/content/catalog';

export const load: PageLoad = async () => {
	// Catalogue comes from the versioned seeds (client-safe, no DB round-trip).
	const [allModules, allLessons] = await Promise.all([
		Promise.resolve(listEnabledModules()),
		Promise.resolve(listEnabledLessonMeta())
	]);

	const moduleCounts: Record<string, number> = {};
	const moduleLessonIds: Record<string, string[]> = {};

	for (const lesson of allLessons) {
		if (!moduleCounts[lesson.moduleId]) {
			moduleCounts[lesson.moduleId] = 0;
			moduleLessonIds[lesson.moduleId] = [];
		}
		moduleCounts[lesson.moduleId]++;
		moduleLessonIds[lesson.moduleId].push(lesson.id);
	}

	return {
		modules: allModules,
		moduleCounts,
		moduleLessonIds,
		// The home page turns this into the "welcome back" card. Sent whole
		// rather than resolved here, because the progress it is matched against
		// is loaded by the layout, one level up.
		lessons: allLessons
	};
};
