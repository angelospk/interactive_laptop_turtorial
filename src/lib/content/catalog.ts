/**
 * Client-safe course catalogue built from the repo seeds.
 *
 * The lessons/quizzes/challenges/simulators are versioned in
 * `src/lib/db/seeds/*` and the theory in `content/md/**`. The static build (and
 * the universal page loads) read them straight from the bundle — no database
 * round-trip, so content ships in the same commit as the site. The server
 * `lessonQueries.ts` remains the DB-backed variant for the Vercel app.
 *
 * Every list takes the edition. Greek is complete; English holds only the
 * translated lessons, with their English text, under the same lesson IDs.
 */
import { allLessons, allModules } from '$lib/db/seeds';
import type { Locale } from '$lib/paraglide/runtime';
import type { Lesson, Module } from '$lib/db/schema';
import { nextModuleIdForDevice, type ModuleDevice } from '$lib/config/moduleOrganization';
import { HAS_ENGLISH_CONTENT } from '$lib/runtimeConfig';
import { applyOverlay, hasGreek, type LessonOverlay } from './lessonOverlay';
import { englishReading, greekManifest } from './theory';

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

const lessonOverlays: Record<string, LessonOverlay> = HAS_ENGLISH_CONTENT
	? import.meta.glob('./lessons/en/*.json', {
			eager: true,
			import: 'default'
		})
	: {};

/** The lesson in English, or null when it is not translated. */
export function toEnglishLesson<
	T extends { lessonType: string; titleKey: string; config?: unknown }
>(lesson: T, overlay: LessonOverlay | undefined): T | null {
	if (!HAS_ENGLISH_CONTENT) return null;
	if (lesson.lessonType === 'reading') {
		const config = lesson.config as { mdPath: string };
		const reading = englishReading(config.mdPath);
		return (
			reading && {
				...lesson,
				titleKey: reading.title ?? lesson.titleKey,
				config: { ...config, mdPath: reading.mdPath }
			}
		);
	}
	if (overlay) return { ...lesson, config: applyOverlay(lesson.config, overlay) };
	return hasGreek(lesson.config) ? null : lesson;
}

let englishLessons: SeedLesson[] | undefined;

function seedLessons(locale: Locale): readonly SeedLesson[] {
	if (locale !== 'en') return allLessons;
	if (!HAS_ENGLISH_CONTENT) return [];
	return (englishLessons ??= allLessons.flatMap(
		(lesson) => toEnglishLesson(lesson, lessonOverlays[`./lessons/en/${lesson.id}.json`]) ?? []
	));
}

/** Enabled modules; in English, only those with at least one translated lesson. */
export function listEnabledModules(locale: Locale = 'el'): Module[] {
	const withLessons = new Set(
		seedLessons(locale)
			.filter((lesson) => lesson.enabled !== false)
			.map((lesson) => lesson.moduleId)
	);
	return allModules
		.filter((mod) => mod.enabled !== false && (locale !== 'en' || withLessons.has(mod.id)))
		.map(toModule)
		.sort((a, b) => a.orderIndex - b.orderIndex);
}

export interface LessonMeta {
	id: string;
	moduleId: string;
	lessonKey: string;
	lessonType: string;
	titleKey: string;
	orderIndex: number;
}

/** Enabled lessons inside enabled modules, ordered by module then lesson. */
export function listEnabledLessonMeta(locale: Locale = 'el'): LessonMeta[] {
	const moduleOrder = new Map(listEnabledModules(locale).map((mod, index) => [mod.id, index]));
	return seedLessons(locale)
		.filter((lesson) => lesson.enabled !== false && moduleOrder.has(lesson.moduleId))
		.map((lesson) => ({
			id: lesson.id,
			moduleId: lesson.moduleId,
			lessonKey: lesson.lessonKey,
			lessonType: lesson.lessonType,
			titleKey: lesson.titleKey,
			orderIndex: lesson.orderIndex
		}))
		.sort((a, b) => {
			const byModule = moduleOrder.get(a.moduleId)! - moduleOrder.get(b.moduleId)!;
			return byModule || a.orderIndex - b.orderIndex;
		});
}

export function listEnabledLessonsForModule(moduleId: string, locale: Locale = 'el'): Lesson[] {
	return seedLessons(locale)
		.filter((lesson) => lesson.moduleId === moduleId && lesson.enabled !== false)
		.map(toLesson)
		.sort((a, b) => a.orderIndex - b.orderIndex);
}

export function listEnabledLessonSummariesForModule(
	moduleId: string,
	locale: Locale = 'el'
): Omit<Lesson, 'config'>[] {
	return listEnabledLessonsForModule(moduleId, locale).map((lesson) => {
		const summary: Partial<Lesson> = { ...lesson };
		delete summary.config;
		return summary as Omit<Lesson, 'config'>;
	});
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

/**
 * Every English URL to prerender: one twin per Greek page, so an untranslated
 * one answers with its notice instead of a 404. Read by svelte.config.js,
 * because route `entries` can only name the Greek URLs.
 */
export function englishEntries(): `/en/${string}`[] {
	return [
		'/en/',
		'/en/offline',
		'/en/library',
		'/en/apates',
		'/en/synergos',
		'/en/about',
		'/en/privacy',
		'/en/terms',
		'/en/playground',
		'/en/challenge',
		...greekManifest.courses.flatMap((course) =>
			course.chapters.flatMap((chapter) =>
				chapter.subsections.map((sub) => `/en/library/${course.id}/${sub.id}` as const)
			)
		),
		...enabledModuleEntries().map(({ id }) => `/en/modules/${id}` as const),
		...enabledLessonEntries().map(({ id, lesson }) => `/en/modules/${id}/${lesson}` as const)
	];
}
