import type { PageServerLoad } from './$types';
import { db, lessons, modules } from '$lib/db/client';
import { eq, and, asc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ params }) => {
	const moduleId = params.id;

	// Run both queries in parallel and skip the large unused `config` JSON blob.
	// Parent layout data (user, progress) is merged automatically by SvelteKit.
	const [moduleLessons, allModules] = await Promise.all([
		db
			.select({
				id: lessons.id,
				moduleId: lessons.moduleId,
				lessonKey: lessons.lessonKey,
				titleKey: lessons.titleKey,
				descriptionKey: lessons.descriptionKey,
				difficulty: lessons.difficulty,
				orderIndex: lessons.orderIndex,
				lessonType: lessons.lessonType,
				enabled: lessons.enabled,
				requiredLessonId: lessons.requiredLessonId,
				createdAt: lessons.createdAt
			})
			.from(lessons)
			.where(and(eq(lessons.moduleId, moduleId), eq(lessons.enabled, true)))
			.orderBy(asc(lessons.orderIndex)),
		db
			.select({
				id: modules.id,
				titleKey: modules.titleKey,
				descriptionKey: modules.descriptionKey
			})
			.from(modules)
			.where(eq(modules.enabled, true))
			.orderBy(asc(modules.orderIndex))
	]);

	const sortedModuleIds = allModules.map((m) => m.id);
	const currentIndex = sortedModuleIds.indexOf(moduleId);
	const nextModuleId =
		currentIndex !== -1 && currentIndex < sortedModuleIds.length - 1
			? sortedModuleIds[currentIndex + 1]
			: null;

	const currentModule = allModules[currentIndex];

	return {
		moduleLessons,
		moduleTitleKey: currentModule?.titleKey ?? null,
		moduleDescriptionKey: currentModule?.descriptionKey ?? null,
		nextModuleId,
		isLastModule: currentIndex === sortedModuleIds.length - 1
	};
};
