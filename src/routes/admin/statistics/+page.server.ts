import type { PageServerLoad } from './$types';
import { db, users, userProgress, lessons } from '$lib/db/client';
import { eq, sql } from 'drizzle-orm';
import { requireAdminPage } from '$lib/server/guards';

export const load: PageServerLoad = async ({ locals }) => {
	// Check admin authentication
	requireAdminPage(locals);

	// Run independent aggregate queries in parallel; derive totalLessons from
	// lessonStats instead of fetching every lesson row and its full config JSON.
	const [totalUsersResult, completedLessonsResult, moduleStats, lessonStats, userEngagementStats] =
		await Promise.all([
			db.select({ value: sql<number>`COUNT(*)` }).from(users),
			db
				.select({ value: sql<number>`COUNT(*)` })
				.from(userProgress)
				.where(eq(userProgress.completed, true)),
			db
				.select({
					moduleId: lessons.moduleId,
					totalLessons: sql<number>`COUNT(DISTINCT ${lessons.id})`,
					completedCount: sql<number>`SUM(CASE WHEN ${userProgress.completed} = 1 THEN 1 ELSE 0 END)`
				})
				.from(lessons)
				.leftJoin(userProgress, eq(lessons.id, userProgress.lessonId))
				.groupBy(lessons.moduleId)
				.orderBy(lessons.moduleId),
			db
				.select({
					lessonId: lessons.id,
					moduleId: lessons.moduleId,
					titleKey: lessons.titleKey,
					orderIndex: lessons.orderIndex,
					enabled: lessons.enabled,
					totalCompletions: sql<number>`COUNT(CASE WHEN ${userProgress.completed} = 1 THEN 1 END)`,
					totalAttempts: sql<number>`SUM(COALESCE(${userProgress.attempts}, 0))`,
					avgScore: sql<number>`AVG(CASE WHEN ${userProgress.score} IS NOT NULL THEN ${userProgress.score} ELSE NULL END)`
				})
				.from(lessons)
				.leftJoin(userProgress, eq(lessons.id, userProgress.lessonId))
				.groupBy(
					lessons.id,
					lessons.moduleId,
					lessons.titleKey,
					lessons.orderIndex,
					lessons.enabled
				)
				.orderBy(lessons.moduleId, lessons.orderIndex),
			db
				.select({
					userId: userProgress.userId,
					username: users.username,
					displayName: users.displayName,
					completedLessons: sql<number>`COUNT(CASE WHEN ${userProgress.completed} = 1 THEN 1 END)`,
					totalAttempts: sql<number>`SUM(${userProgress.attempts})`,
					avgScore: sql<number>`AVG(${userProgress.score})`
				})
				.from(userProgress)
				.innerJoin(users, eq(userProgress.userId, users.id))
				.groupBy(userProgress.userId, users.username, users.displayName)
				.orderBy(sql`COUNT(CASE WHEN ${userProgress.completed} = 1 THEN 1 END) DESC`)
		]);

	const totalUsers = totalUsersResult[0]?.value || 0;
	const totalLessons = lessonStats.length;
	const totalCompletedLessons = completedLessonsResult[0]?.value || 0;

	// Calculate overall completion percentage
	const overallCompletionRate =
		totalUsers > 0 && totalLessons > 0
			? ((totalCompletedLessons / (totalUsers * totalLessons)) * 100).toFixed(1)
			: '0.0';

	return {
		totalUsers,
		totalLessons,
		totalCompletedLessons,
		overallCompletionRate,
		moduleStats,
		lessonStats,
		userEngagementStats
	};
};
