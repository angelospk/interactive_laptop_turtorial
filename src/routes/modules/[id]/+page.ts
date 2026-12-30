import type { PageLoad } from './$types';
import {
	enabledModuleEntries,
	getNextModuleId,
	listEnabledLessonSummariesForModule,
	listEnabledModules
} from '$lib/content/catalog';

export const entries = () => enabledModuleEntries();

export const load: PageLoad = async ({ params, parent }) => {
	const moduleId = params.id;

	const [layoutData, moduleLessons, allModules] = await Promise.all([
		parent(),
		Promise.resolve(listEnabledLessonSummariesForModule(moduleId)),
		Promise.resolve(listEnabledModules())
	]);

	const sortedModuleIds = allModules.map((m) => m.id);
	const currentIndex = sortedModuleIds.indexOf(moduleId);
	const preferredDevice =
		(layoutData as { user?: { preferredDevice?: 'windows' | 'mac' | 'android' | 'iphone' | null } })
			.user?.preferredDevice ?? null;
	const nextModuleId = getNextModuleId(allModules, moduleId, preferredDevice);

	const currentModule = allModules[currentIndex];

	return {
		moduleLessons,
		moduleTitleKey: currentModule?.titleKey ?? null,
		moduleDescriptionKey: currentModule?.descriptionKey ?? null,
		nextModuleId,
		isLastModule: currentIndex === sortedModuleIds.length - 1
	};
};
