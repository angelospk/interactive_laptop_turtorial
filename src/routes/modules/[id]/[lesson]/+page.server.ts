import type { PageServerLoad } from './$types';
import {
	getNextModuleId,
	listEnabledLessonsForModule,
	listEnabledModules
} from '$lib/server/lessonQueries';
import { redirect } from '@sveltejs/kit';
import { isLessonLocked } from '$lib/utils/progress';

const MOBILE_HELP_LESSON_KEYS = new Set([
	'read-esm006-c1-s2',
	'read-esm006-c1-s3',
	'read-esm006-c1-s4',
	'read-esm006-c1-s5',
	'read-esm006-c1-s6',
	'read-esm006-c1-s7'
]);

export const load: PageServerLoad = async ({ parent, params }) => {
	const moduleId = params.id;
	// SvelteKit already percent-decodes route params, so use it directly (decoding
	// again would be a double-decode bug). Unknown keys fall through to the grid below.
	const lessonKey = params.lesson;

	// These readings keep their immutable lesson IDs, so existing progress remains
	// valid. Redirect old module9 URLs after their move to the shared mobile track.
	if (moduleId === 'module9' && MOBILE_HELP_LESSON_KEYS.has(lessonKey)) {
		throw redirect(308, `/modules/mobile-help/${lessonKey}`);
	}

	// Fetch layout data and both DB queries in parallel (1 RTT instead of 3).
	const [layoutData, moduleLessons, allModules] = await Promise.all([
		parent(),
		listEnabledLessonsForModule(moduleId),
		listEnabledModules()
	]);

	const startIndex = moduleLessons.findIndex((l) => l.lessonKey === lessonKey);

	// Unknown lesson inside a (possibly valid) module: send the user back to the grid
	// with a gentle notice instead of a hard 404 / silent failure.
	if (startIndex === -1) {
		throw redirect(303, `/modules/${moduleId}?notice=missing`);
	}

	// Locked-lesson guard (today `isLessonLocked` always returns false, so this is a
	// no-op; kept so re-enabling locking later "just works" for deep links too).
	const progress = (layoutData as { progress?: Record<string, unknown> }).progress ?? {};
	if (isLessonLocked(startIndex, moduleLessons[startIndex], moduleLessons, progress)) {
		throw redirect(303, `/modules/${moduleId}?notice=locked`);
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
		isLastModule: currentIndex === sortedModuleIds.length - 1
	};
};
