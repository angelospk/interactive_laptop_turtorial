import type { PageLoad } from './$types';
import { getLocale } from '$lib/paraglide/runtime';
import { listEnabledLessonSummariesForModule, listEnabledModules } from '$lib/content/catalog';

export const prerender = true;

export interface ChallengeLesson {
	id: string;
	moduleId: string;
	lessonKey: string;
	titleKey: string;
	lessonType: string;
}

export const load: PageLoad = async () => {
	const locale = getLocale();
	const lessons: ChallengeLesson[] = listEnabledModules(locale).flatMap((mod) =>
		listEnabledLessonSummariesForModule(mod.id, locale).map((lesson) => ({
			id: lesson.id,
			moduleId: lesson.moduleId,
			lessonKey: lesson.lessonKey,
			titleKey: lesson.titleKey,
			lessonType: lesson.lessonType
		}))
	);

	return { lessons };
};
