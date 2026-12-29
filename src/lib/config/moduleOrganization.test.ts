import { describe, it, expect } from 'vitest';
import {
	groupModulesByCategory,
	buildLessonSections,
	moduleCategories,
	getModuleDevices,
	getSimulationPlatform,
	isModuleForDevice,
	modulesSpecificToDevice,
	getBasePathLessonIds,
	getModuleCompletion,
	nextModuleIdForDevice,
	groupModulesForHome,
	pickModuleNextLesson,
	deviceResumeModuleOrder
} from './moduleOrganization';
import type { Lesson } from '$lib/db/schema';

const mods = (...ids: string[]) => ids.map((id) => ({ id }));

describe('groupModulesByCategory', () => {
	it('groups modules under their category in config order', () => {
		const groups = groupModulesByCategory(mods('module1', 'module5', 'module2'));
		expect(groups[0].category?.id).toBe('basics');
		expect(groups[0].modules.map((m) => m.id)).toEqual(['module1', 'module2']);
		expect(groups[1].category?.id).toBe('internet');
		expect(groups[1].modules.map((m) => m.id)).toEqual(['module5']);
	});

	it('puts uncategorised modules into a trailing "Άλλα" bucket', () => {
		const groups = groupModulesByCategory(mods('module1', 'mystery'));
		const last = groups[groups.length - 1];
		expect(last.category?.id).toBe('other');
		expect(last.modules.map((m) => m.id)).toEqual(['mystery']);
	});

	it('drops no modules and never duplicates', () => {
		const all = mods(
			'module1',
			'module2',
			'module3',
			'module4',
			'module5',
			'module6',
			'word',
			'module7',
			'module8',
			'module9',
			'module10',
			'module11',
			'module12',
			'module13',
			'android',
			'iphone'
		);
		const flat = groupModulesByCategory(all).flatMap((g) => g.modules.map((m) => m.id));
		expect(flat.sort()).toEqual(all.map((m) => m.id).sort());
		// all 16 covered by real categories → no "other" bucket
		expect(groupModulesByCategory(all).some((g) => g.category?.id === 'other')).toBe(false);
	});

	it('exposes 8 categories (incl. windows + mobile + mac device groups)', () => {
		expect(moduleCategories).toHaveLength(8);
		expect(moduleCategories.map((c) => c.id)).toContain('mobile');
		expect(moduleCategories.map((c) => c.id)).toContain('windows');
		expect(moduleCategories.map((c) => c.id)).toContain('mac');
	});

	it('groups the Windows-simulated environment modules under "windows"', () => {
		const windows = moduleCategories.find((c) => c.id === 'windows')!;
		expect(windows.moduleIds).toEqual(['module3', 'module4', 'module9']);
	});
});

const lessons = (n: number) =>
	Array.from({ length: n }, (_, i) => ({ id: `l${i}`, lessonKey: `key${i}` })) as Lesson[];

const real = (ids: string[]) =>
	ids.map((id, i) => ({ id, lessonKey: id, orderIndex: i })) as Lesson[];

describe('buildLessonSections', () => {
	const MODULE2 = [
		'module2-guide',
		'module2-lesson1',
		'module2-lesson2',
		'module2-lesson3',
		'module2-lesson4',
		'module2-lesson5',
		'module2-lesson6',
		'module2-lesson6b',
		'module2-lesson6c',
		'module2-lesson7',
		'module2-lesson8',
		'module2-lesson9',
		'module2-lesson10',
		'module2-lesson11'
	];
	const MODULE1 = [
		'module1-guide',
		'module1-lesson1',
		'module1-lesson2',
		'module1-lesson3',
		'module1-lesson4',
		'module1-lesson5',
		'module1-lesson6',
		'module1-lesson7',
		'module1-lesson8',
		'module1-lesson9',
		'module1-lesson10',
		'read-esm001-c1-s3-module1'
	];
	const MODULE8 = [
		'module8-guide',
		'module8-lesson1',
		'module8-lesson2',
		'module8-lesson3',
		'module8-lesson4',
		'module8-lesson5',
		'module8-lesson6',
		'module8-lesson7',
		'module8-lesson8',
		'module8-lesson9',
		'module8-lesson10',
		'module8-lesson11',
		'module8-lesson12',
		'module8-lesson13',
		'read-esm002-c4-s2-module8',
		'read-esm002-c4-s3-module8',
		'read-eapsi001-c4-s2-module8',
		'read-eapsi001-c4-s3-module8',
		'read-esm005-c1-s2-module8',
		'read-esm005-c1-s3-module8',
		'read-esm005-c1-s4-module8'
	];

	it('returns null for an empty lesson list', () => {
		expect(buildLessonSections('module2', [])).toBeNull();
	});

	it('returns null for a module with no configured sections of its own', () => {
		expect(buildLessonSections('module-does-not-exist', lessons(7))).toBeNull();
	});

	it('splits module2 into guide, base typing and advanced/shortcuts sections', () => {
		const sections = buildLessonSections('module2', real(MODULE2))!;
		expect(sections.map((s) => s.title)).toEqual([
			'Οδηγός',
			'Βασική πληκτρολόγηση',
			'Συντομεύσεις & πιο προχωρημένα'
		]);
		expect(sections.map((s) => s.items.length)).toEqual([1, 9, 4]);
	});

	it('puts module1 guide and core practice before optional extras and theory', () => {
		const sections = buildLessonSections('module1', real(MODULE1))!;
		expect(sections.map((s) => s.title)).toEqual([
			'Οδηγός',
			'Βασική εξάσκηση',
			'Επιπλέον εξάσκηση (προαιρετική)',
			'Θεωρία'
		]);
		expect(sections.map((s) => s.items.length)).toEqual([1, 5, 5, 1]);
	});

	it('keeps module1 base practice intact when a lesson is disabled', () => {
		// module1-lesson6 (scroll) is disabled in the seeds; it must not shift the
		// other cards between sections (the old positional-count bug).
		const enabled = real(MODULE1.filter((id) => id !== 'module1-lesson6'));
		const sections = buildLessonSections('module1', enabled)!;
		expect(sections.map((s) => s.title)).toEqual([
			'Οδηγός',
			'Βασική εξάσκηση',
			'Επιπλέον εξάσκηση (προαιρετική)',
			'Θεωρία'
		]);
		expect(sections.map((s) => s.items.length)).toEqual([1, 5, 4, 1]);
		const base = sections.find((s) => s.title === 'Βασική εξάσκηση')!;
		expect(base.items.map((i) => i.lesson.id)).toContain('module1-lesson5');
		expect(base.items.map((i) => i.lesson.id)).not.toContain('module1-lesson7');
		const extra = sections.find((s) => s.title.startsWith('Επιπλέον'))!;
		expect(extra.items.map((i) => i.lesson.id)).toEqual([
			'module1-lesson7',
			'module1-lesson8',
			'module1-lesson9',
			'module1-lesson10'
		]);
	});

	it('groups module8 practice before the folded theory section', () => {
		const sections = buildLessonSections('module8', real(MODULE8))!;
		expect(sections.map((s) => s.title)).toEqual([
			'Οδηγός',
			'Κανόνες ασφαλείας',
			'Συναλλαγές & προστασία λογαριασμού',
			'Θεωρία'
		]);
		expect(sections.map((s) => s.items.length)).toEqual([1, 6, 7, 7]);
	});

	it('groups module9 with readability/Wi-Fi first and theory last', () => {
		const ids = [
			'module9-guide',
			...Array.from({ length: 14 }, (_, i) => `module9-lesson${i + 1}`),
			'read-esm001-c1-s4-module9'
		];
		const sections = buildLessonSections('module9', real(ids))!;
		expect(sections.map((s) => s.title)).toEqual([
			'Οδηγός',
			'Ρυθμίζω τον υπολογιστή για μένα',
			'Εφαρμογές & συνδέσεις',
			'Ακόμα ένα πρόβλημα',
			'Θεωρία'
		]);
		expect(sections[1].items[0].lesson.id).toBe('module9-lesson2');
		expect(sections.flatMap((s) => s.items)).toHaveLength(ids.length);
	});

	it('places mobile troubleshooting readings in the shared mobile track', () => {
		const mobileIds = [
			'read-esm006-c1-s2-module9',
			'read-esm006-c1-s3-module9',
			'read-esm006-c1-s4-module9',
			'read-esm006-c1-s5-module9',
			'read-esm006-c1-s6-module9',
			'read-esm006-c1-s7-module9'
		];
		const sections = buildLessonSections('mobile-help', real(mobileIds))!;
		expect(sections).toHaveLength(1);
		expect(sections[0].items.map((item) => item.lesson.id)).toEqual(mobileIds);
	});

	it('preserves original indices across sections', () => {
		const sections = buildLessonSections('module2', real(MODULE2))!;
		expect(sections[0].items[0].index).toBe(0);
		expect(sections[1].items[0].index).toBe(1);
		expect(sections[2].items[0].index).toBe(10);
		expect(sections[2].items.at(-1)!.index).toBe(13);
	});

	it('appends unknown lessons to «Επιπλέον μαθήματα» (never hides any)', () => {
		const sections = buildLessonSections('module2', real([...MODULE2, 'module2-mystery']))!;
		const total = sections.reduce((n, s) => n + s.items.length, 0);
		expect(total).toBe(15);
		expect(sections.at(-1)!.title).toBe('Επιπλέον μαθήματα');
		expect(sections.at(-1)!.items.at(-1)!.index).toBe(14);
	});

	it('maps id-based sections (android) by lesson id, preserving indices', () => {
		const androidLessons = [
			'android-open-viber',
			'android-call-number',
			'android-call-contact',
			'android-send-sms',
			'android-send-viber',
			'android-font-size',
			'android-connect-wifi',
			'android-videocall-viber'
		].map((id, i) => ({ id, orderIndex: i + 1 })) as Lesson[];
		const sections = buildLessonSections('android', androidLessons)!;
		expect(sections.map((s) => s.title)).toEqual(['Βασικά — πρώτα βήματα', 'Καθημερινή χρήση']);
		expect(sections[0].items).toHaveLength(7);
		expect(sections[1].items).toHaveLength(1);
		expect(sections[1].items[0].index).toBe(7); // original index in the flat list
	});
});

describe('base path completion (CURRICULUM_PLAN §4β δ)', () => {
	const ANDROID_BASE = [
		'android-open-viber',
		'android-call-number',
		'android-call-contact',
		'android-send-sms',
		'android-send-viber',
		'android-font-size',
		'android-connect-wifi'
	];
	const allIds = [...ANDROID_BASE, 'android-videocall-viber'];
	const moduleLessonIds = { android: allIds };
	const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { completed: true }]));

	it('exposes the base path lesson ids for a mobile module', () => {
		expect(getBasePathLessonIds('android')).toEqual(ANDROID_BASE);
	});

	it('returns null for a module without a configured base section', () => {
		expect(getBasePathLessonIds('module-does-not-exist')).toBeNull();
	});

	it('marks the base path complete after 7/7 without demoting to «ημιτελές»', () => {
		const c = getModuleCompletion('android', moduleLessonIds, done(...ANDROID_BASE));
		expect(c.baseComplete).toBe(true);
		expect(c.allComplete).toBe(false); // the extension is still open
		expect(c.extensionTotal).toBe(1);
		expect(c.extensionCompleted).toBe(0);
		expect(c.overallPercent).toBe(88); // 7/8 — honest, but not the headline
	});

	it('does not treat an extension lesson as a substitute for the base path', () => {
		// Finished the extra videocall but not all base lessons → base NOT complete.
		const c = getModuleCompletion('android', moduleLessonIds, done('android-videocall-viber'));
		expect(c.baseComplete).toBe(false);
		expect(c.allComplete).toBe(false);
	});

	it('reports allComplete only when every lesson is done', () => {
		const c = getModuleCompletion('android', moduleLessonIds, done(...allIds));
		expect(c.baseComplete).toBe(true);
		expect(c.allComplete).toBe(true);
		expect(c.overallPercent).toBe(100);
	});

	it('an empty base (no base section) is never vacuously complete', () => {
		const c = getModuleCompletion(
			'module-does-not-exist',
			{ 'module-does-not-exist': ['a', 'b'] },
			{}
		);
		expect(c.hasBase).toBe(false);
		expect(c.baseComplete).toBe(false);
	});

	it('requires every configured base lesson to be done (no fake completion)', () => {
		// hasBase follows the CONFIG; completing only one of the seven base lessons
		// is NOT «βασική διαδρομή ολοκληρωμένη».
		const c = getModuleCompletion(
			'android',
			{ android: ['android-open-viber'] },
			done('android-open-viber')
		);
		expect(c.hasBase).toBe(true);
		expect(c.baseComplete).toBe(false);
	});
});

describe('device tags', () => {
	it('returns tags for desktop-specific modules and null for universal ones', () => {
		expect(getModuleDevices('module1')).toEqual(['windows', 'mac']);
		expect(getModuleDevices('module3')).toEqual(['windows']); // Windows-only
		expect(getModuleDevices('module10')).toBeNull(); // phishing = universal
	});

	it('tags the Windows-UI exercise modules as windows-only (A1 fix)', () => {
		// File Explorer / Windows Settings exercises do not transfer to Mac.
		expect(getModuleDevices('module4')).toEqual(['windows']);
		expect(getModuleDevices('module9')).toEqual(['windows']);
	});

	it('exposes the simulation platform separately from concept applicability', () => {
		// word is useful concept-wise on windows+mac, but its exercises render
		// a Windows-like environment (applicable ≠ simulated).
		expect(getModuleDevices('word')).toEqual(['windows', 'mac']);
		expect(getSimulationPlatform('word')).toBe('windows');
		expect(getSimulationPlatform('android')).toBe('android');
		expect(getSimulationPlatform('module12')).toBeNull(); // reading/quiz only
	});

	it('treats untagged (universal) modules as matching every device', () => {
		for (const d of ['windows', 'mac', 'android', 'iphone'] as const) {
			expect(isModuleForDevice('module10', d)).toBe(true);
		}
	});

	it('matches a tagged module only for its listed devices', () => {
		expect(isModuleForDevice('module3', 'windows')).toBe(true);
		expect(isModuleForDevice('module3', 'mac')).toBe(false);
		expect(isModuleForDevice('module1', 'mac')).toBe(true);
		expect(isModuleForDevice('module1', 'android')).toBe(false);
	});

	it('shortlists device-specific modules and excludes universal ones', () => {
		const all = mods('module1', 'module3', 'module10', 'word');
		expect(modulesSpecificToDevice(all, 'windows').map((m) => m.id)).toEqual([
			'module1',
			'module3',
			'word'
		]);
		// Mac: module3 is Windows-only, so it drops out
		expect(modulesSpecificToDevice(all, 'mac').map((m) => m.id)).toEqual(['module1', 'word']);
	});

	it('returns an empty shortlist for devices without dedicated content yet', () => {
		const all = mods('module1', 'module3', 'module10', 'word');
		expect(modulesSpecificToDevice(all, 'android')).toEqual([]);
		expect(modulesSpecificToDevice(all, 'iphone')).toEqual([]);
	});
});

describe('device-aware next module', () => {
	const ordered = mods(
		'module1',
		'module2',
		'module3',
		'module4',
		'module5',
		'module6',
		'word',
		'module7',
		'module8',
		'module9',
		'module10',
		'module11',
		'module12',
		'module13',
		'android',
		'iphone',
		'mac',
		'gov',
		'health',
		'bank'
	);

	it('does not send an Android learner to the iPhone track', () => {
		// After the Android track the next relevant module is a universal one (gov).
		expect(nextModuleIdForDevice(ordered, 'android', 'android')).toBe('gov');
	});

	it('does not send an iPhone learner to the Mac track', () => {
		expect(nextModuleIdForDevice(ordered, 'iphone', 'iphone')).toBe('gov');
	});

	it('skips other-device tracks for a Windows learner but keeps universal modules', () => {
		expect(nextModuleIdForDevice(ordered, 'module2', 'windows')).toBe('module3');
		// After module13 the Android/iPhone/Mac tracks are skipped; gov is relevant.
		expect(nextModuleIdForDevice(ordered, 'module13', 'windows')).toBe('gov');
	});

	it('continues to the next module when no device preference is set', () => {
		expect(nextModuleIdForDevice(ordered, 'android', null)).toBe('iphone');
	});

	it('returns null when this is the last relevant module', () => {
		expect(nextModuleIdForDevice(ordered, 'bank', 'windows')).toBeNull();
		// With only other-device tracks after the current one, there is no next module.
		expect(
			nextModuleIdForDevice(mods('module1', 'android', 'iphone', 'mac'), 'module1', 'windows')
		).toBeNull();
	});
});

describe('groupModulesForHome', () => {
	const all = mods(
		'module1',
		'module2',
		'module3',
		'module4',
		'android',
		'iphone',
		'mac',
		'module5',
		'module6',
		'module11',
		'word',
		'module7',
		'module8',
		'module10',
		'bank',
		'module12',
		'module13',
		'gov',
		'health',
		'module9'
	);
	const flattened = (r: ReturnType<typeof groupModulesForHome>) => [
		...r.deviceModules.map((m) => m.id),
		...r.primaryGroups.flatMap((g) => g.modules.map((m) => m.id)),
		...r.otherGroups.flatMap((g) => g.modules.map((m) => m.id))
	];

	it('without a device keeps the full catalog as before', () => {
		const r = groupModulesForHome(all, null);
		expect(r.deviceModules).toEqual([]);
		expect(r.otherGroups).toEqual([]);
		expect(r.primaryGroups.flatMap((g) => g.modules)).toHaveLength(all.length);
	});

	it('shows Windows-only modules in the device section, and never twice', () => {
		const r = groupModulesForHome(all, 'windows');
		expect(r.deviceModules.map((m) => m.id)).toEqual(['module3', 'module4', 'module9']);
		// Shared desktop basics/apps stay in the main catalog, not in the device shortlist.
		expect(r.deviceModules.map((m) => m.id)).not.toContain('module1');
		const ids = flattened(r);
		expect(new Set(ids).size).toBe(all.length);
		expect(ids.sort()).toEqual(all.map((m) => m.id).sort());
		// Android/iPhone/Mac are folded away, not in the primary view.
		const primaryIds = r.primaryGroups.flatMap((g) => g.modules.map((m) => m.id));
		expect(primaryIds).not.toContain('android');
		expect(primaryIds).not.toContain('mac');
		expect(r.otherGroups.flatMap((g) => g.modules.map((m) => m.id)).sort()).toEqual([
			'android',
			'iphone',
			'mac'
		]);
	});

	it('Android gets its own module and universal modules; desktop-only tracks are folded', () => {
		const r = groupModulesForHome(all, 'android');
		expect(r.deviceModules.map((m) => m.id)).toEqual(['android']);
		const primaryIds = r.primaryGroups.flatMap((g) => g.modules.map((m) => m.id));
		expect(primaryIds).not.toContain('iphone');
		expect(primaryIds).not.toContain('module3');
		expect(primaryIds).toContain('module8');
		expect(primaryIds).toContain('gov');
		const otherIds = r.otherGroups.flatMap((g) => g.modules.map((m) => m.id));
		expect(otherIds).toContain('module1');
		expect(otherIds).toContain('iphone');
		expect(otherIds).toContain('mac');
		expect(new Set(flattened(r)).size).toBe(all.length);
	});

	it('Mac gets the mac track and folds Windows-only modules', () => {
		const r = groupModulesForHome(all, 'mac');
		expect(r.deviceModules.map((m) => m.id)).toEqual(['mac']);
		const otherIds = r.otherGroups.flatMap((g) => g.modules.map((m) => m.id));
		expect(otherIds).toContain('module3');
		expect(otherIds).not.toContain('module1'); // shared desktop basics stay primary
		expect(new Set(flattened(r)).size).toBe(all.length);
	});
});

describe('pickModuleNextLesson', () => {
	const ids = [
		'module1-guide',
		'module1-lesson1',
		'module1-lesson2',
		'module1-lesson3',
		'module1-lesson4',
		'module1-lesson5',
		'module1-lesson7',
		'module1-lesson8',
		'module1-lesson9',
		'module1-lesson10',
		'read-esm001-c1-s3-module1'
	];
	const lessons = ids.map((id) => ({ id, lessonKey: id }));
	const done = (...doneIds: string[]) =>
		Object.fromEntries(doneIds.map((id) => [id, { completed: true }]));

	it('sends the learner to the first unfinished base lesson, not the guide/theory', () => {
		expect(pickModuleNextLesson('module1', lessons, {})?.id).toBe('module1-lesson1');
		expect(
			pickModuleNextLesson('module1', lessons, done('module1-lesson1', 'module1-lesson2'))?.id
		).toBe('module1-lesson3');
	});

	it('falls back to the first unfinished extra lesson after the base path is complete', () => {
		const p = done(
			'module1-lesson1',
			'module1-lesson2',
			'module1-lesson3',
			'module1-lesson4',
			'module1-lesson5'
		);
		expect(pickModuleNextLesson('module1', lessons, p)?.id).toBe('module1-lesson7');
	});

	it('returns null when every lesson is done', () => {
		expect(pickModuleNextLesson('module1', lessons, done(...ids))).toBeNull();
	});

	it('does not fall back to the guide when practice is done but the guide is not', () => {
		// All practice + theory done, only the guide lesson unfinished.
		const p = done(...ids.filter((id) => id !== 'module1-guide'));
		expect(pickModuleNextLesson('module1', lessons, p)).toBeNull();
	});

	it('starts module9 from Wi-Fi (readability first), ignoring the guide', () => {
		const m9 = ['module9-guide', 'module9-lesson1', 'module9-lesson2', 'module9-lesson7'].map(
			(id) => ({ id, lessonKey: id })
		);
		expect(pickModuleNextLesson('module9', m9, {})?.id).toBe('module9-lesson2');
	});
});

describe('phone learners start on their own track', () => {
	const modsList = mods('module1', 'module3', 'module5', 'android', 'iphone', 'gov');
	it('puts the Android/iPhone track first for Continue and the helper', () => {
		expect(deviceResumeModuleOrder(modsList, 'android')[0]).toBe('android');
		expect(deviceResumeModuleOrder(modsList, 'iphone')[0]).toBe('iphone');
	});
	it('keeps the curriculum order for desktop learners and no device', () => {
		expect(deviceResumeModuleOrder(modsList, 'windows')[0]).toBe('module1');
		expect(deviceResumeModuleOrder(modsList, 'mac')[0]).toBe('module1');
		expect(deviceResumeModuleOrder(modsList, null)[0]).toBe('module1');
	});
});
