import type { PageLoad } from './$types';
import { listEnabledLessonMeta, listEnabledModules } from '$lib/content/catalog';
import { getLocale } from '$lib/paraglide/runtime';

// The English home is `/en/`, a folder with its own index.html.
export const trailingSlash = 'always';

export const load: PageLoad = async () => {
	// Catalogue comes from the versioned seeds (client-safe, no DB round-trip).
	const [allModules, allLessons] = await Promise.all([
		Promise.resolve(listEnabledModules(getLocale())),
		Promise.resolve(listEnabledLessonMeta(getLocale()))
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
