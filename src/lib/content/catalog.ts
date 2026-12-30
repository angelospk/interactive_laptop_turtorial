/**
 * Client-safe course catalogue built from the repo seeds.
 *
 * The lessons/quizzes/challenges/simulators are versioned in
 * `src/lib/db/seeds/*` and the theory in `content/md/**`. The static build (and
 * the universal page loads) read them straight from the bundle — no database
 * round-trip, so content ships in the same commit as the site. The server
 * `lessonQueries.ts` remains the DB-backed variant for the Vercel app.
 */
import { allLessons, allModules } from '$lib/db/seeds';
import type { Lesson, Module } from '$lib/db/schema';
import { nextModuleIdForDevice, type ModuleDevice } from '$lib/config/moduleOrganization';

const SEED_EPOCH = new Date(0);

type SeedLesson = (typeof allLessons)[number];
type SeedModule = (typeof allModules)[number];

function toLesson(lesson: SeedLesson): Lesson {
	return {
		...lesson,
		descriptionKey: lesson.descriptionKey ?? null,
		config: lesson.config ?? null,
		enabled: lesson.enabled ?? true,
		requiredLessonId: lesson.requiredLessonId ?? null,
		createdAt: SEED_EPOCH
	} as unknown as Lesson;
}

function toModule(mod: SeedModule): Module {
	return {
		...mod,
		descriptionKey: mod.descriptionKey ?? null,
		iconName: mod.iconName ?? null,
		enabled: mod.enabled ?? true,
		createdAt: SEED_EPOCH
	} as Module;
}

export function listEnabledModules(): Module[] {
	return allModules
		.filter((mod) => mod.enabled !== false)
		.map(toModule)
		.sort((a, b) => a.orderIndex - b.orderIndex);
}

export interface LessonMeta {
	id: string;
	moduleId: string;
	lessonKey: string;
	titleKey: string;
	orderIndex: number;
}

/** Enabled lessons inside enabled modules, ordered by module then lesson. */
export function listEnabledLessonMeta(): LessonMeta[] {
	const moduleOrder = new Map(listEnabledModules().map((mod, index) => [mod.id, index]));
	return allLessons
		.filter((lesson) => lesson.enabled !== false && moduleOrder.has(lesson.moduleId))
		.map((lesson) => ({
			id: lesson.id,
			moduleId: lesson.moduleId,
			lessonKey: lesson.lessonKey,
			titleKey: lesson.titleKey,
			orderIndex: lesson.orderIndex
		}))
		.sort((a, b) => {
			const byModule = moduleOrder.get(a.moduleId)! - moduleOrder.get(b.moduleId)!;
			return byModule || a.orderIndex - b.orderIndex;
		});
}

export function listEnabledLessonsForModule(moduleId: string): Lesson[] {
	return allLessons
		.filter((lesson) => lesson.moduleId === moduleId && lesson.enabled !== false)
		.map(toLesson)
		.sort((a, b) => a.orderIndex - b.orderIndex);
}

export function listEnabledLessonSummariesForModule(moduleId: string): Omit<Lesson, 'config'>[] {
	return listEnabledLessonsForModule(moduleId).map(({ config: _config, ...summary }) => summary);
}

export function getNextModuleId(
	enabledModules: Pick<Module, 'id'>[],
	moduleId: string,
	device: ModuleDevice | null = null
): string | null {
	return nextModuleIdForDevice(enabledModules, moduleId, device);
}

export function groupLessonMeta<T extends { moduleId: string; id: string; lessonKey: string; titleKey: string }>(
	rows: T[]
) {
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

/** Prerender entries for `/modules/[id]`. */
export function enabledModuleEntries(): { id: string }[] {
	return listEnabledModules().map((mod) => ({ id: mod.id }));
}

/** Prerender entries for `/modules/[id]/[lesson]` (one URL per module lessonKey). */
export function enabledLessonEntries(): { id: string; lesson: string }[] {
	const entries: { id: string; lesson: string }[] = [];
	for (const mod of listEnabledModules()) {
		const seen = new Set<string>();
		for (const lesson of listEnabledLessonsForModule(mod.id)) {
			if (seen.has(lesson.lessonKey)) continue;
			seen.add(lesson.lessonKey);
			entries.push({ id: mod.id, lesson: lesson.lessonKey });
		}
	}
	return entries;
}
