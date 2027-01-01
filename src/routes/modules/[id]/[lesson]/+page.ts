import { IS_STATIC_SITE } from '$lib/runtimeConfig';
import type { PageLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { base } from '$app/paths';
import {
	enabledLessonEntries,
	getNextModuleId,
	listEnabledLessonsForModule,
	listEnabledModules
} from '$lib/content/catalog';
import { localePrefix } from '$lib/i18n/localePath';
import { getLocale } from '$lib/paraglide/runtime';
import { isLessonLocked } from '$lib/utils/progress';

export const entries = () => (IS_STATIC_SITE ? enabledLessonEntries() : []);

export const load: PageLoad = async ({ parent, params }) => {
	const moduleId = params.id;
	const locale = getLocale();
	// SvelteKit already percent-decodes route params, so use it directly.
	const lessonKey = params.lesson;

	const [layoutData, moduleLessons, allModules] = await Promise.all([
		parent(),
		Promise.resolve(listEnabledLessonsForModule(moduleId, locale)),
		Promise.resolve(listEnabledModules(locale))
	]);

	const startIndex = moduleLessons.findIndex((l) => l.lessonKey === lessonKey);

	// Known in Greek only: the layout shows the "not translated" notice instead.
	const untranslated =
		locale === 'en' &&
		startIndex === -1 &&
		listEnabledLessonsForModule(moduleId).some((l) => l.lessonKey === lessonKey);
	if (untranslated) {
		return {
			moduleId,
			moduleLessons: [],
			startIndex: 0,
			nextModuleId: null,
			isLastModule: false,
			untranslated
		};
	}

	if (startIndex === -1) {
		throw redirect(303, `${base}${localePrefix(locale)}/modules/${moduleId}?notice=missing`);
	}

	const progress = (layoutData as { progress?: Record<string, unknown> }).progress ?? {};
	if (isLessonLocked(startIndex, moduleLessons[startIndex], moduleLessons, progress)) {
		throw redirect(303, `${base}${localePrefix(locale)}/modules/${moduleId}?notice=locked`);
	}

	const sortedModuleIds = allModules.map((m) => m.id);
	const currentIndex = sortedModuleIds.indexOf(moduleId);
	const preferredDevice =
		(layoutData as { user?: { preferredDevice?: 'windows' | 'mac' | 'android' | 'iphone' | null } })
			.user?.preferredDevice ?? null;
	const nextModuleId = getNextModuleId(allModules, moduleId, preferredDevice);

	return {
		moduleId,
		moduleLessons,
		startIndex,
		nextModuleId,
		isLastModule: currentIndex === sortedModuleIds.length - 1,
		untranslated
	};
};
