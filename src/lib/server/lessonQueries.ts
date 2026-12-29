import { and, asc, eq } from 'drizzle-orm';
import { db, lessons, modules } from '$lib/db/client';
import type { Module } from '$lib/db/schema';
import { nextModuleIdForDevice, type ModuleDevice } from '$lib/config/moduleOrganization';

export type LessonQueryDatabase = typeof db;

export function listEnabledModules(database: LessonQueryDatabase = db) {
	return database
		.select()
		.from(modules)
		.where(eq(modules.enabled, true))
		.orderBy(asc(modules.orderIndex));
}

export function listEnabledLessonMeta(database: LessonQueryDatabase = db) {
	return database
		.select({
			id: lessons.id,
			moduleId: lessons.moduleId,
			lessonKey: lessons.lessonKey,
			titleKey: lessons.titleKey,
			orderIndex: lessons.orderIndex
		})
		.from(lessons)
		.innerJoin(modules, eq(lessons.moduleId, modules.id))
		.where(and(eq(lessons.enabled, true), eq(modules.enabled, true)))
		.orderBy(asc(modules.orderIndex), asc(lessons.orderIndex));
}

export function listEnabledLessonsForModule(moduleId: string, database: LessonQueryDatabase = db) {
	return database
		.select()
		.from(lessons)
		.where(and(eq(lessons.moduleId, moduleId), eq(lessons.enabled, true)))
		.orderBy(asc(lessons.orderIndex));
}

export function listEnabledLessonSummariesForModule(
	moduleId: string,
	database: LessonQueryDatabase = db
) {
	return database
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
		.orderBy(asc(lessons.orderIndex));
}

export function listEnabledModuleIds(database: LessonQueryDatabase = db) {
	return database
		.select({ id: modules.id })
		.from(modules)
		.where(eq(modules.enabled, true))
		.orderBy(asc(modules.orderIndex));
}

export function getNextModuleId(
	enabledModules: Pick<Module, 'id'>[],
	moduleId: string,
	device: ModuleDevice | null = null
): string | null {
	return nextModuleIdForDevice(enabledModules, moduleId, device);
}

export function groupLessonMeta<
	T extends { moduleId: string; id: string; lessonKey: string; titleKey: string }
>(rows: T[]) {
	const moduleLessonIds: Record<string, string[]> = {};
	const moduleLessonMeta: Record<string, Pick<T, 'id' | 'lessonKey' | 'titleKey'>[]> = {};
	for (const lesson of rows) {
		(moduleLessonIds[lesson.moduleId] ??= []).push(lesson.id);
		(moduleLessonMeta[lesson.moduleId] ??= []).push({
			id: lesson.id,
			lessonKey: lesson.lessonKey,
			titleKey: lesson.titleKey
		});
	}
	return { moduleLessonIds, moduleLessonMeta };
}
