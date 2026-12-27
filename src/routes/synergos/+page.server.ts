import type { PageServerLoad } from './$types';
import {
	groupLessonMeta,
	listEnabledLessonMeta,
	listEnabledModules
} from '$lib/server/lessonQueries';

/**
 * «Ο συνεργάτης μου» — read-only helper view (issue B6).
 *
 * Loads the same module/lesson shape as the home page; the learner's user +
 * progress arrive from the root +layout.server.ts (normal login session — the
 * helper looks WITH the senior). This load never writes anything.
 */
export const load: PageServerLoad = async () => {
	// Ordered lesson metadata per module: enough to compute completion (via
	// getModuleCompletion on the client) and to name/link the next unfinished
	// lesson («Τι να εξασκήσετε μαζί»). Run both queries in parallel.
	const [allModules, allLessons] = await Promise.all([
		listEnabledModules(),
		listEnabledLessonMeta()
	]);
	const { moduleLessonIds, moduleLessonMeta } = groupLessonMeta(allLessons);

	return {
		modules: allModules,
		moduleLessonIds,
		moduleLessonMeta
	};
};
