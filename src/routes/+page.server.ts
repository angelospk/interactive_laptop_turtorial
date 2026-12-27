import type { PageServerLoad } from './$types';
import { listEnabledLessonMeta, listEnabledModules } from '$lib/server/lessonQueries';

export const load: PageServerLoad = async () => {
	// Fetch enabled modules and lessons in parallel to avoid sequential DB RTTs.
	// Enabled lessons only, and with enough of each row to work out where
	// somebody left off. A lesson switched off since their last visit is not
	// somewhere to send them back to.
	const [allModules, allLessons] = await Promise.all([
		listEnabledModules(),
		listEnabledLessonMeta()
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
