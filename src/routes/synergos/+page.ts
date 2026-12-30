import type { PageLoad } from './$types';
import {
	groupLessonMeta,
	listEnabledLessonMeta,
	listEnabledModules
} from '$lib/content/catalog';

/** «Ο συνεργάτης μου» — read-only helper view (issue B6). */
export const load: PageLoad = async () => {
	const allModules = listEnabledModules();
	const allLessons = listEnabledLessonMeta();
	const { moduleLessonIds, moduleLessonMeta } = groupLessonMeta(allLessons);

	return {
		modules: allModules,
		moduleLessonIds,
		moduleLessonMeta
	};
};
