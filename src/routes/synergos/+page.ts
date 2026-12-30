import type { PageLoad } from './$types';
import {
	groupLessonMeta,
	listEnabledLessonMeta,
	listEnabledLessonSummariesForModule,
	listEnabledModules
} from '$lib/content/catalog';
import type { InsightLesson } from '$lib/helperInsights';
import { getLocale } from '$lib/paraglide/runtime';

/** «Ο συνεργάτης μου» — read-only helper view (issue B6). */
export const load: PageLoad = async () => {
	const locale = getLocale();
	const allModules = listEnabledModules(locale);
	const allLessons = listEnabledLessonMeta(locale);
	const { moduleLessonIds, moduleLessonMeta } = groupLessonMeta(allLessons);
	const insightLessons: InsightLesson[] = allModules.flatMap((mod) =>
		listEnabledLessonSummariesForModule(mod.id, locale).map((lesson) => ({
			id: lesson.id,
			moduleId: lesson.moduleId,
			lessonKey: lesson.lessonKey,
			titleKey: lesson.titleKey,
			lessonType: lesson.lessonType
		}))
	);

	return {
		modules: allModules,
		moduleLessonIds,
		moduleLessonMeta,
		insightLessons
	};
};
