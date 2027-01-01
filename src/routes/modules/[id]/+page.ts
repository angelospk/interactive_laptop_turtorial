import { IS_STATIC_SITE } from '$lib/runtimeConfig';
import type { PageLoad } from './$types';
import {
	enabledModuleEntries,
	getNextModuleId,
	listEnabledLessonSummariesForModule,
	listEnabledModules
} from '$lib/content/catalog';
import { getLocale } from '$lib/paraglide/runtime';

export const entries = () => (IS_STATIC_SITE ? enabledModuleEntries() : []);

export const load: PageLoad = async ({ params, parent }) => {
	const moduleId = params.id;
	const locale = getLocale();

	const [layoutData, moduleLessons, allModules] = await Promise.all([
		parent(),
		Promise.resolve(listEnabledLessonSummariesForModule(moduleId, locale)),
		Promise.resolve(listEnabledModules(locale))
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
		isLastModule: currentIndex === sortedModuleIds.length - 1,
		untranslated:
			locale === 'en' &&
			moduleLessons.length === 0 &&
			listEnabledLessonSummariesForModule(moduleId).length > 0
	};
};
