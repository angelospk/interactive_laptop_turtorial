import type { PageServerLoad } from './$types';
import {
	getNextModuleId,
	listEnabledLessonSummariesForModule,
	listEnabledModules
} from '$lib/server/lessonQueries';

export const load: PageServerLoad = async ({ params }) => {
	const moduleId = params.id;

	// Run both queries in parallel and skip the large unused `config` JSON blob.
	// Parent layout data (user, progress) is merged automatically by SvelteKit.
	const [moduleLessons, allModules] = await Promise.all([
		listEnabledLessonSummariesForModule(moduleId),
		listEnabledModules()
	]);

	const sortedModuleIds = allModules.map((m) => m.id);
	const currentIndex = sortedModuleIds.indexOf(moduleId);
	const nextModuleId = getNextModuleId(allModules, moduleId);

	const currentModule = allModules[currentIndex];

	return {
		moduleLessons,
		moduleTitleKey: currentModule?.titleKey ?? null,
		moduleDescriptionKey: currentModule?.descriptionKey ?? null,
		nextModuleId,
		isLastModule: currentIndex === sortedModuleIds.length - 1
	};
};
