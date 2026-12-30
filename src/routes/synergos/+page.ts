import type { PageLoad } from './$types';
import { groupLessonMeta, listEnabledLessonMeta, listEnabledModules } from '$lib/content/catalog';
import { getLocale } from '$lib/paraglide/runtime';

/** «Ο συνεργάτης μου» — read-only helper view (issue B6). */
export const load: PageLoad = async () => {
	const allModules = listEnabledModules(getLocale());
	const allLessons = listEnabledLessonMeta(getLocale());
	const { moduleLessonIds, moduleLessonMeta } = groupLessonMeta(allLessons);

	return {
		modules: allModules,
		moduleLessonIds,
		moduleLessonMeta
	};
};
