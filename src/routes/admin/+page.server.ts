import type { PageServerLoad } from './$types';
import { db, lessons } from '$lib/db/client';
import { asc } from 'drizzle-orm';
import { requireAdminPage } from '$lib/server/guards';

export const load: PageServerLoad = async ({ locals }) => {
	// Check admin authentication
	requireAdminPage(locals);

	// Fetch only the columns rendered on the admin dashboard (skip large `config` JSON).
	const allLessons = await db
		.select({
			id: lessons.id,
			moduleId: lessons.moduleId,
			orderIndex: lessons.orderIndex,
			titleKey: lessons.titleKey,
			lessonType: lessons.lessonType,
			enabled: lessons.enabled
		})
		.from(lessons)
		.orderBy(asc(lessons.moduleId), asc(lessons.orderIndex));

	// Group lessons by module
	const lessonsByModule = allLessons.reduce(
		(acc, lesson) => {
			if (!acc[lesson.moduleId]) {
				acc[lesson.moduleId] = [];
			}
			acc[lesson.moduleId].push(lesson);
			return acc;
		},
		{} as Record<string, typeof allLessons>
	);

	return {
		lessonsByModule,
		totalLessons: allLessons.length,
		enabledCount: allLessons.filter((l) => l.enabled).length
	};
};
