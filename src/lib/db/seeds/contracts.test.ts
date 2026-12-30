import { describe, it, expect } from 'vitest';
import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';
import { allLessons } from './index';
import { allModules } from './modules';
import { fillShortcutText } from '$lib/lessons/shortcuts';
import {
	moduleCategories,
	moduleSections,
	moduleDevices,
	moduleSimulationPlatform,
	isIdSection,
	getBasePathLessonIds,
	buildLessonSections
} from '$lib/config/moduleOrganization';
import type { Lesson } from '$lib/db/schema';
import { lessonTypeRegistry } from '$lib/components/lessons/lessonTypeRegistry';
import { DESKTOP_APPS, DESKTOP_ICON_APP_IDS } from '$lib/components/desktop/desktopApps';
import { parseMobileSimConfig } from '$lib/lessons/mobileSim';
import { parseMacSimConfig } from '$lib/lessons/macSim';
import { parseGovSimConfig } from '$lib/lessons/govSim';
import { parseHealthSimConfig } from '$lib/lessons/healthSim';
import { parseDesktopSimConfig } from '$lib/lessons/desktopSim';
import { parsePrimitiveGameConfig, isPrimitiveLessonType } from '$lib/lessons/gameConfig';
import el from '../../../../messages/el.json';
import en from '../../../../messages/en.json';
import theoryManifest from '../../../../content/manifest.json';
import type { Manifest } from '$lib/content/manifest';

const locales = { el, en } as const;
const shippedLocales = IS_ENGLISH_EDITION ? locales : ({ el } as const);

/**
 * Data-evolution contracts (codex plan review, docs/CURRICULUM_PLAN.md §6):
 * seeds, organization config, renderer registry and i18n must never drift
 * apart. These tests are the safety net for every future content wave.
 */

const moduleIds = new Set(allModules.map((m) => m.id));
const lessonIds = new Set(allLessons.map((l) => l.id));

// i18n keys are snake_case identifiers; EAPSI readings store literal Greek
// text in titleKey on purpose (rendered as-is via the raw-key fallback).
const looksLikeI18nKey = (k: string) => /^[a-z0-9_]+$/i.test(k);

describe('seed integrity', () => {
	it('has globally unique lesson ids', () => {
		expect(lessonIds.size).toBe(allLessons.length);
	});

	it('has globally unique module ids', () => {
		expect(moduleIds.size).toBe(allModules.length);
	});

	it('references an existing module from every lesson', () => {
		for (const l of allLessons) {
			expect(moduleIds, `lesson ${l.id} → module ${l.moduleId}`).toContain(l.moduleId);
		}
	});

	it('references an existing lesson from every requiredLessonId', () => {
		for (const l of allLessons) {
			if (l.requiredLessonId) {
				expect(lessonIds, `lesson ${l.id} requires ${l.requiredLessonId}`).toContain(
					l.requiredLessonId
				);
			}
		}
	});

	it('has a unique (moduleId, lessonKey) pair per lesson (DB unique constraint)', () => {
		const pairs = allLessons.map((l) => `${l.moduleId}::${l.lessonKey}`);
		expect(new Set(pairs).size).toBe(pairs.length);
	});
});

describe('renderer registry', () => {
	it('registers a component loader for every seeded lessonType', () => {
		const types = new Set(allLessons.map((l) => l.lessonType));
		for (const t of types) {
			expect(Object.keys(lessonTypeRegistry), `lessonType "${t}"`).toContain(t);
		}
	});

	it('keeps renderer-only lesson types explicit', () => {
		const seededTypes = new Set(allLessons.map((lesson) => lesson.lessonType));
		const compatibilityOnlyTypes = new Set(['window-management', 'file-explorer']);
		for (const type of Object.keys(lessonTypeRegistry)) {
			expect(
				seededTypes.has(type) || compatibilityOnlyTypes.has(type),
				`renderer ${type} has no seed or compatibility declaration`
			).toBe(true);
		}
	});
});

describe('lesson ordering', () => {
	it('has one order index per module', () => {
		const keys = allLessons.map((lesson) => `${lesson.moduleId}:${lesson.orderIndex}`);
		expect(new Set(keys).size).toBe(keys.length);
	});
});

describe('mobile-sim playability', () => {
	it('every seeded mobile-sim lesson has a valid, reachable config', () => {
		const sims = allLessons.filter((l) => l.lessonType === 'mobile-sim');
		expect(sims.length).toBeGreaterThan(0);
		for (const l of sims) {
			expect(() => parseMobileSimConfig(l.config), `lesson ${l.id}`).not.toThrow();
		}
	});
});

describe('mac-simulation playability', () => {
	it('every seeded mac-simulation lesson has a valid, reachable config', () => {
		const sims = allLessons.filter((l) => l.lessonType === 'mac-simulation');
		expect(sims.length).toBeGreaterThan(0);
		for (const l of sims) {
			expect(() => parseMacSimConfig(l.config), `lesson ${l.id}`).not.toThrow();
		}
	});
});

describe('gov-simulation playability', () => {
	it('every seeded gov-simulation lesson has a valid, reachable config', () => {
		const sims = allLessons.filter((l) => l.lessonType === 'gov-simulation');
		expect(sims.length).toBeGreaterThan(0);
		for (const l of sims) {
			expect(() => parseGovSimConfig(l.config), `lesson ${l.id}`).not.toThrow();
		}
	});
});

describe('health-simulation playability', () => {
	it('every seeded health-simulation lesson has a valid, reachable config', () => {
		const sims = allLessons.filter((l) => l.lessonType === 'health-simulation');
		expect(sims.length).toBeGreaterThan(0);
		for (const l of sims) {
			expect(() => parseHealthSimConfig(l.config), `lesson ${l.id}`).not.toThrow();
		}
	});
});

describe('desktop-simulation playability', () => {
	it('every seeded desktop-simulation lesson has a valid config', () => {
		const sims = allLessons.filter((lesson) => lesson.lessonType === 'desktop-simulation');
		expect(sims.length).toBeGreaterThan(0);
		for (const lesson of sims) {
			expect(() => parseDesktopSimConfig(lesson.config), `lesson ${lesson.id}`).not.toThrow();
		}
	});
});

// The gap that let bd-5t4 ship: the simulation lessonTypes each had a parser,
// the mouse/keyboard drills had none. A seed could name any theme it liked.
describe('primitive lesson playability', () => {
	const primitives = allLessons.filter((l) => isPrimitiveLessonType(l.lessonType));

	it('covers a meaningful share of the catalogue', () => {
		expect(primitives.length).toBeGreaterThan(20);
	});

	// Disabled lessons are checked too: a lesson nobody can reach today is
	// exactly the one that rots before somebody re-enables it.
	it('every seeded primitive lesson has a playable config', () => {
		const broken: string[] = [];
		for (const l of primitives) {
			try {
				parsePrimitiveGameConfig(l.lessonType, l.config);
			} catch (e) {
				broken.push(`${l.id} (${l.lessonType}): ${(e as Error).message}`);
			}
		}
		expect(broken, `unplayable lessons:\n${broken.join('\n')}`).toEqual([]);
	});

	it('registers a contract for every primitive type actually seeded', () => {
		for (const l of primitives) {
			expect(() => parsePrimitiveGameConfig(l.lessonType, l.config)).not.toThrow(
				/No playability contract/
			);
		}
	});
});

describe('module organization config', () => {
	it('places every seeded module in exactly one category', () => {
		const seen = new Map<string, number>();
		for (const c of moduleCategories) {
			for (const id of c.moduleIds) seen.set(id, (seen.get(id) ?? 0) + 1);
		}
		for (const m of allModules) {
			expect(seen.get(m.id), `module ${m.id} category coverage`).toBe(1);
		}
	});

	it('never references unknown modules from categories', () => {
		for (const c of moduleCategories) {
			for (const id of c.moduleIds) {
				expect(moduleIds, `category ${c.id} → module ${id}`).toContain(id);
			}
		}
	});

	it('keeps moduleSections counts in sync with actual seeded lesson counts', () => {
		for (const [moduleId, sections] of Object.entries(moduleSections)) {
			const actual = allLessons.filter((l) => l.moduleId === moduleId).length;
			const configured = sections.reduce(
				(n, s) => n + (isIdSection(s) ? s.lessonIds.length : s.count),
				0
			);
			expect(configured, `moduleSections[${moduleId}] sum vs ${actual} lessons`).toBe(actual);
		}
	});

	it('keeps every «Θεωρία» section made of reading lessons only', () => {
		for (const [moduleId, sections] of Object.entries(moduleSections)) {
			const byId = new Map(allLessons.filter((l) => l.moduleId === moduleId).map((l) => [l.id, l]));
			for (const section of sections) {
				if (section.title !== 'Θεωρία') continue;
				if (isIdSection(section)) {
					for (const id of section.lessonIds) {
						expect(byId.get(id)?.lessonType, `module ${moduleId}: ${id} in «Θεωρία»`).toBe(
							'reading'
						);
					}
				}
			}
		}
	});

	// ── Id-based sections (CURRICULUM_PLAN §4β στ) — strict contract so growing
	// a track can never silently drop, duplicate or misorder a lesson.
	it('every id-based section references only lessons of its own module, exactly once', () => {
		for (const [moduleId, sections] of Object.entries(moduleSections)) {
			const idSections = sections.filter(isIdSection);
			if (idSections.length === 0) continue;

			const moduleLessonIds = new Set(
				allLessons.filter((l) => l.moduleId === moduleId).map((l) => l.id)
			);
			const seen = new Set<string>();
			for (const s of idSections) {
				for (const id of s.lessonIds) {
					expect(moduleLessonIds, `section ${moduleId}/${s.id} → lesson ${id}`).toContain(id);
					expect(seen.has(id), `lesson ${id} appears in two sections of ${moduleId}`).toBe(false);
					seen.add(id);
				}
			}
			// No seeded lesson left unassigned (would fall into «Επιπλέον μαθήματα»).
			for (const id of moduleLessonIds) {
				expect(seen.has(id), `seeded lesson ${id} is not placed in any ${moduleId} section`).toBe(
					true
				);
			}
		}
	});

	it('groups by stable display order: guide first, theory last', () => {
		for (const [moduleId, sections] of Object.entries(moduleSections)) {
			const idSections = sections.filter(isIdSection);
			if (idSections.length !== sections.length) continue;
			if (idSections.some((s) => s.id === 'guide')) {
				expect(idSections[0].id, `module ${moduleId}: guide section first`).toBe('guide');
			}
			const theory = idSections.findIndex((s) => s.title === 'Θεωρία');
			if (theory >= 0) {
				expect(theory, `module ${moduleId}: theory section last`).toBe(idSections.length - 1);
			}
		}
	});

	it('declares at most one non-empty base path per module', () => {
		for (const [moduleId, sections] of Object.entries(moduleSections)) {
			const base = sections.filter(isIdSection).filter((s) => s.completionRole === 'base');
			expect(base.length, `module ${moduleId} base sections`).toBeLessThanOrEqual(1);
			for (const s of base) {
				expect(s.lessonIds.length, `base section ${moduleId}/${s.id} is empty`).toBeGreaterThan(0);
			}
			const baseIds = getBasePathLessonIds(moduleId);
			if (base.length === 1) expect(baseIds).toEqual(base[0].lessonIds);
			else expect(baseIds).toBeNull();
		}
	});

	it('never leaves the mobile base path behind (the immutable original 7)', () => {
		for (const mod of ['android', 'iphone']) {
			const baseIds = getBasePathLessonIds(mod)!;
			expect(baseIds, `${mod} base path size`).toHaveLength(7);
			const existing = new Set(allLessons.filter((l) => l.moduleId === mod).map((l) => l.id));
			for (const id of baseIds) expect(existing, `${mod} base lesson ${id}`).toContain(id);
		}
	});

	it('buildLessonSections hides no lesson even when config omits one', () => {
		// A live-DB lesson missing from compiled config must still render.
		const fake = [
			...allLessons.filter((l) => l.moduleId === 'android'),
			{ id: 'android-mystery-future', moduleId: 'android', orderIndex: 99, lessonKey: 'mystery' }
		] as Lesson[];
		const sections = buildLessonSections('android', fake)!;
		const shown = sections.flatMap((s) => s.items.map((i) => i.lesson.id));
		expect(shown).toContain('android-mystery-future');
		expect(sections.at(-1)!.title).toBe('Επιπλέον μαθήματα');
	});

	it('only tags devices/simulation for modules that exist', () => {
		for (const id of Object.keys(moduleDevices)) {
			expect(moduleIds, `moduleDevices → ${id}`).toContain(id);
		}
		for (const id of Object.keys(moduleSimulationPlatform)) {
			expect(moduleIds, `moduleSimulationPlatform → ${id}`).toContain(id);
		}
	});
});

// Every seeded key must resolve in every shipped locale. English is frozen and
// only verified when EN_EDITION=1, so Greek-first content additions do not need
// English keys.
describe.each(Object.entries(shippedLocales))('i18n contract (%s)', (localeName, messages) => {
	it('resolves every module titleKey/descriptionKey', () => {
		for (const m of allModules) {
			for (const k of [m.titleKey, m.descriptionKey].filter((x): x is string => Boolean(x))) {
				if (looksLikeI18nKey(k)) {
					expect(messages, `[${localeName}] module ${m.id} key ${k}`).toHaveProperty(k);
				}
			}
		}
	});

	it('resolves every lesson titleKey/descriptionKey (literal-text readings excluded)', () => {
		for (const l of allLessons) {
			for (const k of [l.titleKey, l.descriptionKey].filter((x): x is string => Boolean(x))) {
				if (looksLikeI18nKey(k)) {
					expect(messages, `[${localeName}] lesson ${l.id} key ${k}`).toHaveProperty(k);
				}
			}
		}
	});
});

// Locales must stay in lockstep: no key may exist in one shipped locale but not
// another (both directions), so neither UI ever falls back to a raw key.
describe.runIf(IS_ENGLISH_EDITION)('i18n locale parity (el ↔ en)', () => {
	const keysOf = (m: Record<string, unknown>) =>
		new Set(Object.keys(m).filter((k) => k !== '$schema'));
	const elKeys = keysOf(el);
	const enKeys = keysOf(en);

	it('has no key present in el but missing from en', () => {
		const missing = [...elKeys].filter((k) => !enKeys.has(k));
		expect(missing, `missing from en: ${missing.join(', ')}`).toEqual([]);
	});

	it('has no key present in en but missing from el', () => {
		const missing = [...enKeys].filter((k) => !elKeys.has(k));
		expect(missing, `missing from el: ${missing.join(', ')}`).toEqual([]);
	});
});

// A lesson that tells a Mac learner to press "Ctrl+F" teaches a key that does
// nothing on their keyboard. Prose names shortcuts with {{shortcut:<action>}}
// (see $lib/lessons/shortcuts) and only the Mac track may pin ⌘ itself.
describe('shortcut prose', () => {
	const pinnedToMac = (moduleId: string) => moduleId.startsWith('mac');

	it('never hardcodes one platform’s shortcut key outside the Mac track', () => {
		const offenders = allLessons
			.filter((lesson) => !pinnedToMac(lesson.moduleId))
			.filter((lesson) => /\bCtrl\s*[+-]|\bCmd\b|⌘/.test(JSON.stringify(lesson.config ?? {})))
			.map((lesson) => lesson.id);
		expect(offenders, `hardcoded shortcut in: ${offenders.join(', ')}`).toEqual([]);
	});

	it('only uses shortcut tokens the shortcut module can fill', () => {
		const unfilled = allLessons.flatMap((lesson) =>
			[
				...fillShortcutText(JSON.stringify(lesson.config ?? {}), 'mac').matchAll(
					/\{\{[a-z]+:[a-z-]+\}\}/g
				)
			].map((match) => `${lesson.id}: ${match[0]}`)
		);
		expect(unfilled).toEqual([]);
	});
});

describe('theory → practice links (content/manifest.json lessonLinks)', () => {
	const subsections = (theoryManifest as Manifest).courses.flatMap((c) =>
		c.chapters.flatMap((ch) => ch.subsections)
	);
	const lessonByModuleKey = new Set(allLessons.map((l) => `${l.moduleId}/${l.lessonKey}`));

	it('points every lessonLink at a seeded (module, lessonKey)', () => {
		const broken = subsections.flatMap((s) =>
			(s.lessonLinks ?? [])
				.filter((link) => !lessonByModuleKey.has(`${link.module}/${link.lesson}`))
				.map((link) => `${s.id} → ${link.module}/${link.lesson}`)
		);
		expect(broken).toEqual([]);
	});

	it('links a meaningful share of theory sections to practice', () => {
		const linked = subsections.filter((s) => s.lessonLinks?.length);
		expect(linked.length).toBeGreaterThanOrEqual(25);
	});
});

// Every string inside a lesson config, however deeply nested.
function configStrings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (Array.isArray(value)) return value.flatMap(configStrings);
	if (value && typeof value === 'object') return Object.values(value).flatMap(configStrings);
	return [];
}

// A learner once read «…μετονομάσετε\n2. Επιλέξτε…» on screen: an escaped
// newline in the source survives as two literal characters.
describe('instruction prose', () => {
	it('never carries a literal backslash-n instead of a line break', () => {
		const offenders = allLessons
			.filter((lesson) => configStrings(lesson.config).some((s) => s.includes('\\n')))
			.map((lesson) => lesson.id);
		expect(offenders, `literal \\n in: ${offenders.join(', ')}`).toEqual([]);
	});
});

// The Windows simulation can only open apps it knows. A lesson that names an
// unknown app shows an empty window that, once minimised, has no taskbar icon
// to bring it back (module3 «Επαναφορά» with the old 'notepad').
describe('desktop-simulation playability', () => {
	const desktopLessons = allLessons.filter((l) => l.lessonType === 'desktop-simulation');
	const known = new Set<string>(DESKTOP_APPS.map((a) => a.id));
	const appOf = (item: unknown) =>
		typeof item === 'string' ? item : (item as { appId: string }).appId;

	it('only opens and targets apps the simulation has', () => {
		const unknown = desktopLessons.flatMap((lesson) => {
			const config = (lesson.config ?? {}) as { initialApps?: unknown[]; targetAppId?: string };
			const ids = [...(config.initialApps ?? []).map(appOf), config.targetAppId].filter(
				(id): id is string => !!id
			);
			return ids.filter((id) => !known.has(id)).map((id) => `${lesson.id}: ${id}`);
		});
		expect(unknown).toEqual([]);
	});

	it('names the app to open in every window-goal lesson', () => {
		const windowGoals = ['open-app', 'minimize-app', 'restore-app', 'maximize-app', 'close-app'];
		const vague = desktopLessons
			.filter((l) => windowGoals.includes((l.config as { goal?: string } | null)?.goal ?? ''))
			.filter((l) => {
				const config = l.config as { targetAppId?: string; instructions?: string };
				const app = DESKTOP_APPS.find((a) => a.id === config.targetAppId);
				return !app || !config.instructions?.includes(app.shortName);
			})
			.map((l) => l.id);
		expect(vague, `instructions do not name the app in: ${vague.join(', ')}`).toEqual([]);
	});

	// module11-lesson2 said «διπλό κλικ στο εικονίδιο Viber στην επιφάνεια
	// εργασίας», but the wallpaper only has the everyday apps (bd 7r0).
	it('sends the learner to a desktop icon only when the desktop has one', () => {
		const icons = new Set<string>(DESKTOP_ICON_APP_IDS);
		const missing = desktopLessons
			.filter((l) => {
				const config = l.config as { targetAppId?: string; instructions?: string };
				return (
					!!config.targetAppId &&
					/εικονίδιο[^.]*επιφάνεια εργασίας/.test(config.instructions ?? '') &&
					!icons.has(config.targetAppId)
				);
			})
			.map((l) => l.id);
		expect(missing).toEqual([]);
	});
});

describe('prerequisite metadata', () => {
	it('never makes an enabled lesson depend on a disabled, missing or later lesson', () => {
		const byId = new Map(allLessons.map((l) => [l.id, l]));
		for (const lesson of allLessons) {
			const requiredId = lesson.requiredLessonId;
			if (!requiredId) continue;
			const required = byId.get(requiredId);
			expect(required, `${lesson.id} requires missing ${requiredId}`).toBeDefined();
			expect(required!.moduleId, `${lesson.id} requires another module's ${requiredId}`).toBe(
				lesson.moduleId
			);
			expect(required!.orderIndex, `${lesson.id} requires later ${requiredId}`).toBeLessThan(
				lesson.orderIndex
			);
			if (lesson.enabled) {
				expect(required!.enabled, `${lesson.id} requires disabled ${requiredId}`).toBe(true);
			}
		}
	});
});

describe('base path playability', () => {
	it('never puts a disabled or unknown lesson in a base path that blocks completion', () => {
		const byId = new Map(allLessons.map((l) => [l.id, l]));
		for (const moduleId of Object.keys(moduleSections)) {
			const base = getBasePathLessonIds(moduleId);
			if (!base) continue;
			expect(base.length, `${moduleId} base is non-empty`).toBeGreaterThan(0);
			for (const id of base) {
				const lesson = byId.get(id);
				expect(lesson, `${moduleId} base lesson ${id} exists`).toBeDefined();
				expect(lesson!.enabled, `${moduleId} base lesson ${id} is enabled`).toBe(true);
				expect(lesson!.moduleId, `${moduleId} base lesson ${id} same module`).toBe(moduleId);
			}
		}
	});
});
