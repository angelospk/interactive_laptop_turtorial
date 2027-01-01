/**
 * Non-destructive organization of modules and lessons.
 *
 * Pure config + helpers — no DB changes, no module/lesson ID changes, so user
 * progress, deep-links and the library bridge all keep working. The home page
 * groups module cards into categories; module pages group long lesson lists
 * into labelled sub-sections.
 */
import type { Lesson } from '$lib/db/schema';

// ── Module categories (home page) ──────────────────────────────────────────

export interface ModuleCategory {
	id: string;
	title: string;
	/** Module ids, in the order they should appear inside the category. */
	moduleIds: string[];
}

/**
 * The category's title in the learner's language. The Greek `title` above
 * stays the source of truth and the fallback; the message catalogue holds the
 * translations under `category_<id>`.
 */
export function categoryTitle(
	category: Pick<ModuleCategory, 'id' | 'title'>,
	messages: Record<string, unknown>
): string {
	const message = messages[`category_${category.id.replace(/-/g, '_')}`];
	return typeof message === 'function' ? (message as () => string)() : category.title;
}

export const moduleCategories: ModuleCategory[] = [
	{ id: 'basics', title: 'Τα πρώτα βήματα', moduleIds: ['module1', 'module2'] },
	{
		id: 'windows',
		title: 'Windows υπολογιστής',
		moduleIds: ['module3', 'module4', 'module9']
	},
	{ id: 'mobile', title: 'Κινητό τηλέφωνο', moduleIds: ['android', 'iphone'] },
	{ id: 'mac', title: 'Mac υπολογιστής', moduleIds: ['mac'] },
	{
		id: 'internet',
		title: 'Διαδίκτυο & Επικοινωνία',
		moduleIds: ['module5', 'module6', 'module11']
	},
	{ id: 'apps', title: 'Εφαρμογές & Παραγωγικότητα', moduleIds: ['word', 'module7'] },
	{ id: 'security', title: 'Ασφάλεια & Προστασία', moduleIds: ['module8', 'module10', 'bank'] },
	{
		id: 'digital-life',
		title: 'Ψηφιακή ζωή & υπηρεσίες',
		moduleIds: ['module12', 'module13', 'gov', 'health']
	}
];

// ── Device tags (device-aware prioritisation, ROADMAP Φάση 1) ───────────────

export type ModuleDevice = 'windows' | 'mac' | 'android' | 'iphone';

/**
 * Modules tied to a specific device family. A module NOT listed here is
 * "universal" — it applies to every device (e.g. internet safety, video calls,
 * gov services), so existing content needs zero migration.
 *
 * Semantics (CURRICULUM_PLAN §6): a tag means "the MATERIAL is useful on this
 * device" (concept level). Which environment the exercises visually simulate
 * is a separate axis — see `moduleSimulationPlatform` below. E.g. `word` is
 * useful on windows+mac (writing a document transfers), while module4's
 * File-Explorer exercises genuinely do not transfer to Mac/Finder.
 */
export const moduleDevices: Record<string, ModuleDevice[]> = {
	module1: ['windows', 'mac'], // Ποντίκι & Κλικ
	module2: ['windows', 'mac'], // Πληκτρολόγιο (Windows shortcuts: δικό τους section)
	module3: ['windows'], // Περιβάλλον Windows 11 (Windows-only)
	module4: ['windows'], // Αρχεία & Φάκελοι — ασκήσεις σε Windows File Explorer
	module9: ['windows'], // Προχωρημένες Λειτουργίες — ασκήσεις σε Windows Settings
	module7: ['windows', 'mac'], // Excel
	word: ['windows', 'mac'], // Επεξεργασία Κειμένου
	android: ['android'], // Android track (ROADMAP Φάση 2)
	iphone: ['iphone'], // iPhone track (ROADMAP Φάση 2)
	mac: ['mac'] // Mac track (CURRICULUM_PLAN §5): Dock/Finder/Spotlight, close≠quit
};

/**
 * Which device environment a module's interactive exercises visually simulate
 * (the "chrome" of the simulator). Absent = no simulated environment (pure
 * reading/quiz modules). Kept separate from `moduleDevices` so a module can be
 * concept-applicable on Mac while its exercises still render a Windows-like UI.
 */
export const moduleSimulationPlatform: Record<string, ModuleDevice> = {
	module3: 'windows',
	module4: 'windows',
	module5: 'windows',
	module6: 'windows',
	module7: 'windows',
	module9: 'windows',
	module10: 'windows',
	module11: 'windows',
	module13: 'windows',
	word: 'windows',
	android: 'android',
	iphone: 'iphone',
	mac: 'mac'
};

/** Device tags for a module, or `null` when it is universal (applies to all). */
export function getModuleDevices(moduleId: string): ModuleDevice[] | null {
	return moduleDevices[moduleId] ?? null;
}

/** Simulated environment of a module's exercises, or `null` if none. */
export function getSimulationPlatform(moduleId: string): ModuleDevice | null {
	return moduleSimulationPlatform[moduleId] ?? null;
}

/** A universal module matches any device; a tagged one only its listed devices. */
export function isModuleForDevice(moduleId: string, device: ModuleDevice): boolean {
	const tags = moduleDevices[moduleId];
	return !tags || tags.includes(device);
}

/**
 * Modules explicitly tagged for the given device (universal modules excluded),
 * preserving input order. This is the focused "Για τη συσκευή σου" shortlist —
 * it is empty for devices whose dedicated content does not exist yet, which the
 * UI surfaces honestly rather than padding with universal modules.
 */
export function modulesSpecificToDevice<M extends { id: string }>(
	modules: M[],
	device: ModuleDevice
): M[] {
	return modules.filter((m) => moduleDevices[m.id]?.includes(device));
}

/**
 * The next enabled module after `moduleId` that is meaningful for `device`.
 * Modules tagged only for another device (e.g. the iPhone track at the end of
 * Android) are skipped, so finishing a device track never drops the learner
 * into a different device's lessons. Universal modules still count as relevant.
 * Without a device preference the plain flat order is kept.
 */
export function nextModuleIdForDevice<M extends { id: string }>(
	enabledModules: M[],
	moduleId: string,
	device: ModuleDevice | null
): string | null {
	const start = enabledModules.findIndex((m) => m.id === moduleId);
	if (start === -1) return null;
	for (let i = start + 1; i < enabledModules.length; i++) {
		const candidate = enabledModules[i];
		if (!device || isModuleForDevice(candidate.id, device)) return candidate.id;
	}
	return null;
}

export interface GroupedModules<M extends { id: string }> {
	category: ModuleCategory | null;
	modules: M[];
}

/** True when this module only exists for one device (e.g. android, mac). */
export function isDeviceDedicatedModule(moduleId: string, device: ModuleDevice | null): boolean {
	if (!device) return false;
	const tags = moduleDevices[moduleId];
	return tags?.length === 1 && tags[0] === device;
}

/**
 * Curriculum order for "Συνέχεια" / helper suggestions. Phone learners see
 * their own track first, so they do not land in a desktop browser module before
 * their phone basics. Desktop learners keep the curriculum order (mouse and
 * keyboard basics come first).
 */
export function deviceResumeModuleOrder<M extends { id: string }>(
	modules: M[],
	device: ModuleDevice | null
): string[] {
	const ids = modules.map((m) => m.id);
	if (device !== 'android' && device !== 'iphone') return ids;
	const dedicated = new Set(
		modules.filter((m) => isDeviceDedicatedModule(m.id, device)).map((m) => m.id)
	);
	return [...ids.filter((id) => dedicated.has(id)), ...ids.filter((id) => !dedicated.has(id))];
}

export interface HomeModuleGroups<M extends { id: string }> {
	/** Modules dedicated to the learner's device (shown once, up top). */
	deviceModules: M[];
	/** Relevant modules in their themed categories (no duplicates). */
	primaryGroups: GroupedModules<M>[];
	/** Modules meant for other devices, folded away but still reachable. */
	otherGroups: GroupedModules<M>[];
}

/**
 * The home page's module layout for one learner.
 *
 * Without a device preference this is the full catalog, unchanged. With one:
 * modules that exist *only* for that device go in the "Για τη συσκευή σου"
 * shortlist; shared or universal modules stay in their categories; modules
 * meant for other devices are grouped separately (the page folds them behind
 * a closed <details>). Every module appears exactly once.
 */
export function groupModulesForHome<M extends { id: string }>(
	modules: M[],
	device: ModuleDevice | null
): HomeModuleGroups<M> {
	if (!device) {
		return {
			deviceModules: [],
			primaryGroups: groupModulesByCategory(modules),
			otherGroups: []
		};
	}

	const deviceModules = modules.filter((m) => isDeviceDedicatedModule(m.id, device));
	const shown = new Set(deviceModules.map((m) => m.id));
	const primaryGroups: GroupedModules<M>[] = [];
	const otherGroups: GroupedModules<M>[] = [];

	for (const group of groupModulesByCategory(modules)) {
		const primary = group.modules.filter(
			(m) => !shown.has(m.id) && isModuleForDevice(m.id, device)
		);
		const other = group.modules.filter((m) => !shown.has(m.id) && !isModuleForDevice(m.id, device));
		if (primary.length) primaryGroups.push({ category: group.category, modules: primary });
		if (other.length) otherGroups.push({ category: group.category, modules: other });
	}

	return { deviceModules, primaryGroups, otherGroups };
}

/**
 * Group modules by category, preserving the category order above and the
 * module order within each category. Any module not listed in a category
 * falls into a trailing "Άλλα" bucket so nothing is ever dropped.
 */
export function groupModulesByCategory<M extends { id: string }>(
	modules: M[]
): GroupedModules<M>[] {
	const byId = new Map(modules.map((m) => [m.id, m]));
	const used = new Set<string>();
	const groups: GroupedModules<M>[] = [];

	for (const category of moduleCategories) {
		const found = category.moduleIds.map((id) => byId.get(id)).filter((m): m is M => Boolean(m));
		found.forEach((m) => used.add(m.id));
		if (found.length) groups.push({ category, modules: found });
	}

	const leftovers = modules.filter((m) => !used.has(m.id));
	if (leftovers.length) {
		groups.push({ category: { id: 'other', title: 'Άλλα', moduleIds: [] }, modules: leftovers });
	}

	return groups;
}

// ── Lesson sub-sections (module page, for long lesson lists) ────────────────

/**
 * Positional section: the first N lessons (by order) belong here. Fragile by
 * design — used for the stable reading-heavy modules whose «Θεωρία» boundary is
 * pinned to orderIndex and never grows.
 */
export interface PositionalSection {
	title: string;
	/** English title for the English edition; falls back to `title`. */
	titleEn?: string;
	/** Number of lessons (in order) that belong to this section. */
	count: number;
}

/**
 * Id-based section: lists its lessons by immutable lesson **id** (CURRICULUM_PLAN
 * §4β decision στ). Counts are derived, so growing a track never desyncs a hand
 * -written number. `completionRole: 'base'` marks the module's core path — the
 * lessons a learner must finish to have «Ολοκληρώθηκε η βασική διαδρομή», even
 * after later waves add more lessons (decision δ, migration-free).
 */
export interface IdSection {
	id: string;
	title: string;
	/** English title for the English edition; falls back to `title`. */
	titleEn?: string;
	/** Immutable lesson ids, in display order. */
	lessonIds: string[];
	completionRole?: 'base';
}

export type LessonSection = PositionalSection | IdSection;

/** Type guard: an id-based section (has an explicit lessonIds list). */
export function isIdSection(s: LessonSection): s is IdSection {
	return 'lessonIds' in s;
}

/**
 * Split points for modules whose lesson list is long enough to benefit from
 * labelled sub-sections. Two shapes coexist:
 *  - positional (`count`) for the stable reading modules, and
 *  - id-based (`lessonIds`) for tracks that grow across waves (mobile), where a
 *    `completionRole: 'base'` section defines the core path.
 * `buildLessonSections` tolerates drift defensively either way.
 */
export const moduleSections: Record<string, LessonSection[]> = {
	// Every module now uses id-based sections: immutable lesson ids are the source
	// of truth, so disabling or adding a lesson never shifts another lesson into
	// the wrong group. Display order follows the teaching order (guide → core
	// practice → theory → extras); navigation numbering still follows orderIndex.
	module1: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module1-guide'] },
		{
			id: 'base',
			title: 'Βασική εξάσκηση',
			titleEn: 'Core practice',
			completionRole: 'base',
			lessonIds: [
				'module1-lesson1',
				'module1-lesson2',
				'module1-lesson3',
				'module1-lesson4',
				'module1-lesson5'
			]
		},
		{
			id: 'extra',
			title: 'Επιπλέον εξάσκηση (προαιρετική)',
			titleEn: 'Extra practice (optional)',
			lessonIds: [
				'module1-lesson6',
				'module1-lesson7',
				'module1-lesson8',
				'module1-lesson9',
				'module1-lesson10'
			]
		},
		{ id: 'theory', title: 'Θεωρία', titleEn: 'Theory', lessonIds: ['read-esm001-c1-s3-module1'] }
	],
	module2: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module2-guide'] },
		{
			id: 'base',
			title: 'Βασική πληκτρολόγηση',
			titleEn: 'Core typing',
			completionRole: 'base',
			lessonIds: [
				'module2-lesson1',
				'module2-lesson2',
				'module2-lesson3',
				'module2-lesson4',
				'module2-lesson5',
				'module2-lesson6',
				'module2-lesson6b',
				'module2-lesson6c',
				'module2-lesson7'
			]
		},
		{
			id: 'more',
			title: 'Συντομεύσεις & πιο προχωρημένα',
			titleEn: 'Shortcuts & more advanced',
			lessonIds: ['module2-lesson8', 'module2-lesson9', 'module2-lesson10', 'module2-lesson11']
		}
	],
	module3: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module3-guide'] },
		{
			id: 'base',
			title: 'Άνοιγμα & χειρισμός παραθύρων',
			titleEn: 'Opening & managing windows',
			completionRole: 'base',
			lessonIds: [
				'module3-lesson1',
				'module3-lesson2',
				'module3-lesson3',
				'module3-lesson4',
				'module3-lesson5',
				'module3-lesson7'
			]
		},
		{
			id: 'more',
			title: 'Γρήγορες ρυθμίσεις & Προβολή Εργασιών',
			titleEn: 'Quick settings & Task View',
			lessonIds: ['module3-lesson6', 'module3-lesson8']
		},
		{ id: 'theory', title: 'Θεωρία', titleEn: 'Theory', lessonIds: ['read-esm001-c1-s3-module3'] }
	],
	module4: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module4-guide'] },
		{
			id: 'base',
			title: 'Αρχεία & Φάκελοι',
			titleEn: 'Files & Folders',
			completionRole: 'base',
			lessonIds: [
				'module4-lesson1',
				'module4-lesson2',
				'module4-lesson3',
				'module4-lesson4',
				'module4-lesson6',
				'module4-lesson7'
			]
		},
		{
			id: 'more',
			title: 'Προχωρημένα: μετακίνηση & σύρσιμο',
			titleEn: 'Advanced: moving & dragging',
			lessonIds: ['module4-lesson5', 'module4-lesson8']
		}
	],
	module5: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module5-guide'] },
		{
			id: 'base',
			title: 'Βασική περιήγηση',
			titleEn: 'Core browsing',
			completionRole: 'base',
			lessonIds: [
				'module5-lesson1',
				'module5-lesson2',
				'module5-lesson3',
				'module5-lesson9',
				'module5-lesson11',
				'module5-lesson12'
			]
		},
		{
			id: 'more',
			title: 'Καρτέλες, αγαπημένα & λήψεις',
			titleEn: 'Tabs, favorites & downloads',
			lessonIds: [
				'module5-lesson4',
				'module5-lesson5',
				'module5-lesson6',
				'module5-lesson7',
				'module5-lesson8',
				'module5-lesson10'
			]
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: [
				'read-esm002-c1-s2-module5',
				'read-esm002-c1-s3-module5',
				'read-esm002-c1-s4-module5',
				'read-esm002-c2-s2-module5'
			]
		}
	],
	module6: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module6-guide'] },
		{
			id: 'base',
			title: 'Διαβάζω, απαντώ & επισυνάπτω',
			titleEn: 'Reading, replying & attaching',
			completionRole: 'base',
			lessonIds: [
				'module6-lesson1',
				'module6-lesson2',
				'module6-lesson3',
				'module6-lesson6',
				'module6-lesson7'
			]
		},
		{
			id: 'more',
			title: 'Προώθηση & διαγραφή',
			titleEn: 'Forwarding & deleting',
			lessonIds: ['module6-lesson4', 'module6-lesson5']
		},
		{ id: 'theory', title: 'Θεωρία', titleEn: 'Theory', lessonIds: ['read-eapsi001-c1-s3-module6'] }
	],
	word: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['word-guide'] },
		{
			id: 'base',
			title: 'Γράφω & αποθηκεύω',
			titleEn: 'Writing & saving',
			completionRole: 'base',
			lessonIds: ['word-lesson1', 'word-lesson2', 'word-lesson3', 'word-lesson10']
		},
		{
			id: 'formatting',
			title: 'Μορφοποίηση κειμένου',
			titleEn: 'Text formatting',
			lessonIds: [
				'word-lesson4',
				'word-lesson5',
				'word-lesson6',
				'word-lesson7',
				'word-lesson8',
				'word-lesson9'
			]
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: ['read-eapsi001-c3-s6-word', 'read-esm004-c1-s2-word']
		}
	],
	module7: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module7-guide'] },
		{
			id: 'base',
			title: 'Λίστα εξόδων & σύνολο',
			titleEn: 'Expense list & total',
			completionRole: 'base',
			lessonIds: [
				'module7-lesson1',
				'module7-lesson2',
				'module7-lesson3',
				'module7-lesson4',
				'module7-lesson5',
				'module7-lesson7'
			]
		},
		{
			id: 'calculations',
			title: 'Μορφοποίηση & ακόμα υπολογισμοί',
			titleEn: 'Formatting & more calculations',
			lessonIds: ['module7-lesson6', 'module7-lesson8', 'module7-lesson9', 'module7-lesson10']
		},
		{ id: 'theory', title: 'Θεωρία', titleEn: 'Theory', lessonIds: ['read-esm004-c1-s3-module7'] }
	],
	module8: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module8-guide'] },
		{
			id: 'base',
			title: 'Κανόνες ασφαλείας',
			titleEn: 'Safety rules',
			completionRole: 'base',
			lessonIds: [
				'module8-lesson1',
				'module8-lesson2',
				'module8-lesson3',
				'module8-lesson5',
				'module8-lesson9',
				'module8-lesson11'
			]
		},
		{
			id: 'protection',
			title: 'Συναλλαγές & προστασία λογαριασμού',
			titleEn: 'Transactions & account protection',
			lessonIds: [
				'module8-lesson4',
				'module8-lesson6',
				'module8-lesson7',
				'module8-lesson8',
				'module8-lesson10',
				'module8-lesson12',
				'module8-lesson13'
			]
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: [
				'read-esm002-c4-s2-module8',
				'read-esm002-c4-s3-module8',
				'read-eapsi001-c4-s2-module8',
				'read-eapsi001-c4-s3-module8',
				'read-esm005-c1-s2-module8',
				'read-esm005-c1-s3-module8',
				'read-esm005-c1-s4-module8'
			]
		}
	],
	// 9: readability & Wi-Fi first — the settings a beginner needs — then apps
	// and optional extras. Theory stays folded.
	module9: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module9-guide'] },
		{
			id: 'base',
			title: 'Ρυθμίζω τον υπολογιστή για μένα',
			titleEn: 'Setting up my computer',
			completionRole: 'base',
			lessonIds: [
				'module9-lesson2',
				'module9-lesson7',
				'module9-lesson8',
				'module9-lesson9',
				'module9-lesson13',
				'module9-lesson14'
			]
		},
		{
			id: 'apps',
			title: 'Εφαρμογές & συνδέσεις',
			titleEn: 'Apps & connections',
			lessonIds: [
				'module9-lesson1',
				'module9-lesson3',
				'module9-lesson4',
				'module9-lesson5',
				'module9-lesson6',
				'module9-lesson10',
				'module9-lesson11'
			]
		},
		{
			id: 'more',
			title: 'Ακόμα ένα πρόβλημα',
			titleEn: 'One more problem',
			lessonIds: ['module9-lesson12']
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: [
				'read-esm001-c1-s4-module9',
				'read-esm006-c1-s2-module9',
				'read-esm006-c1-s3-module9',
				'read-esm006-c1-s4-module9',
				'read-esm006-c1-s5-module9',
				'read-esm006-c1-s6-module9',
				'read-esm006-c1-s7-module9'
			]
		}
	],
	module10: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module10-guide'] },
		{
			id: 'base',
			title: 'Πρώτα σενάρια απάτης',
			titleEn: 'First scam scenarios',
			completionRole: 'base',
			lessonIds: [
				'module10-lesson1',
				'module10-lesson2',
				'module10-lesson9',
				'module10-lesson10',
				'module10-lesson12'
			]
		},
		{
			id: 'practice',
			title: 'Κι άλλα σενάρια & κουίζ',
			titleEn: 'More scenarios & quiz',
			lessonIds: [
				'module10-lesson3',
				'module10-lesson4',
				'module10-lesson5',
				'module10-lesson6',
				'module10-lesson7',
				'module10-lesson8',
				'module10-lesson11',
				'module10-lesson13',
				'module10-lesson14'
			]
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: ['read-esm004-c3-s5-module10', 'read-esm005-c1-s3-module10']
		}
	],
	module11: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module11-guide'] },
		{
			id: 'base',
			title: 'Βιντεοκλήση βήμα-βήμα',
			titleEn: 'Video call step by step',
			completionRole: 'base',
			lessonIds: [
				'module11-lesson1',
				'module11-lesson2',
				'module11-lesson3',
				'module11-lesson4',
				'module11-lesson5',
				'module11-lesson6'
			]
		},
		{
			id: 'more',
			title: 'Σύσκεψη από πρόσκληση',
			titleEn: 'Joining a meeting from an invitation',
			lessonIds: ['module11-lesson7']
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: [
				'read-eapsi001-c1-s4-module11',
				'read-eapsi001-c1-s5-module11',
				'read-eapsi001-c3-s3-module11',
				'read-eapsi001-c3-s4-module11',
				'read-eapsi001-c3-s5-module11'
			]
		}
	],
	module12: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module12-guide'] },
		{
			id: 'base',
			title: 'Βρες υπηρεσία',
			titleEn: 'Find a service',
			completionRole: 'base',
			lessonIds: ['module12-lesson1']
		},
		{
			id: 'theory',
			title: 'Θεωρία',
			titleEn: 'Theory',
			lessonIds: [
				'read-esm002-c3-s2-module12',
				'read-esm002-c3-s3-module12',
				'read-esm002-c3-s4-module12'
			]
		}
	],
	module13: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['module13-guide'] },
		{
			id: 'base',
			title: 'Ρωτώ έναν βοηθό AI',
			titleEn: 'Asking an AI assistant',
			completionRole: 'base',
			lessonIds: ['module13-lesson1', 'module13-lesson2', 'module13-lesson3']
		},
		{
			id: 'more',
			title: 'Όρια & σύγκριση',
			titleEn: 'Limits & comparison',
			lessonIds: ['module13-lesson4', 'module13-lesson5']
		},
		{
			id: 'practice',
			title: 'Δοκιμάστε το',
			titleEn: 'Try it',
			lessonIds: ['module13-chatgpt-email', 'module13-gemini-plan']
		},
		{ id: 'theory', title: 'Θεωρία', titleEn: 'Theory', lessonIds: ['read-esm002-c2-s3-module13'] }
	],
	// Mobile tracks: id-based sections (grow across waves). «Βασικά» is the base
	// path — its 7 lesson ids are the immutable original track (7/7 = «βασική
	// διαδρομή ολοκληρωμένη»). Later waves append lessons to the other sections.
	android: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['android-guide'] },
		{
			id: 'basics',
			title: 'Βασικά — πρώτα βήματα',
			titleEn: 'Basics — first steps',
			completionRole: 'base',
			lessonIds: [
				'android-open-viber',
				'android-call-number',
				'android-call-contact',
				'android-send-sms',
				'android-send-viber',
				'android-font-size',
				'android-connect-wifi'
			]
		},
		{
			id: 'daily',
			title: 'Καθημερινή χρήση',
			titleEn: 'Everyday use',
			lessonIds: [
				'android-videocall-viber',
				'android-screenshot',
				'android-force-close',
				'android-scan-qr',
				'android-mail-reply'
			]
		},
		{
			id: 'settings-help',
			title: 'Ρυθμίσεις & βοήθεια',
			titleEn: 'Settings & help',
			lessonIds: ['android-night-mode', 'android-find-device', 'android-update-app']
		},
		{
			id: 'advanced-ai',
			title: 'Πιο προχωρημένα & AI',
			titleEn: 'More advanced & AI',
			lessonIds: ['android-assistant-alarm', 'android-assistant-reminder', 'android-assistant-ask']
		},
		{
			id: 'smart-safety',
			title: 'Έξυπνα & ασφάλεια',
			titleEn: 'Smart & safety',
			lessonIds: ['android-scam-sms', 'android-two-factor']
		},
		{
			id: 'more-daily',
			title: 'Περισσότερα για κάθε μέρα',
			titleEn: 'More for every day',
			lessonIds: [
				'android-viber-group',
				'android-viber-photo',
				'android-install-app',
				'android-quick-torch'
			]
		}
	],
	iphone: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['iphone-guide'] },
		{
			id: 'basics',
			title: 'Βασικά — πρώτα βήματα',
			titleEn: 'Basics — first steps',
			completionRole: 'base',
			lessonIds: [
				'iphone-open-facetime',
				'iphone-call-number',
				'iphone-call-contact',
				'iphone-send-sms',
				'iphone-send-viber',
				'iphone-font-size',
				'iphone-connect-wifi'
			]
		},
		{
			id: 'daily',
			title: 'Καθημερινή χρήση',
			titleEn: 'Everyday use',
			lessonIds: [
				'iphone-videocall-viber',
				'iphone-screenshot',
				'iphone-force-close',
				'iphone-scan-qr',
				'iphone-mail-reply'
			]
		},
		{
			id: 'settings-help',
			title: 'Ρυθμίσεις & βοήθεια',
			titleEn: 'Settings & help',
			lessonIds: ['iphone-night-mode', 'iphone-find-device', 'iphone-update-app']
		},
		{
			id: 'advanced-ai',
			title: 'Πιο προχωρημένα & AI',
			titleEn: 'More advanced & AI',
			lessonIds: ['iphone-assistant-alarm', 'iphone-assistant-reminder', 'iphone-assistant-ask']
		},
		{
			id: 'smart-safety',
			title: 'Έξυπνα & ασφάλεια',
			titleEn: 'Smart & safety',
			lessonIds: ['iphone-scam-sms', 'iphone-two-factor']
		},
		{
			id: 'more-daily',
			title: 'Περισσότερα για κάθε μέρα',
			titleEn: 'More for every day',
			lessonIds: [
				'iphone-viber-group',
				'iphone-viber-photo',
				'iphone-install-app',
				'iphone-quick-torch'
			]
		}
	],
	// Mac track (CURRICULUM_PLAN §5). «Τα βασικά του Mac» is the base path — its
	// four lessons (γνωριμία + άνοιγμα + κλείσιμο ≠ τερματισμός) are the core.
	mac: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['mac-guide'] },
		{
			id: 'basics',
			title: 'Τα βασικά του Mac',
			titleEn: 'Mac basics',
			completionRole: 'base',
			lessonIds: ['mac-intro', 'mac-open-dock', 'mac-close-window', 'mac-quit']
		},
		{
			id: 'finder-spotlight',
			title: 'Finder & Spotlight',
			titleEn: 'Finder & Spotlight',
			lessonIds: ['mac-finder', 'mac-spotlight']
		},
		{
			id: 'settings-shortcuts',
			title: 'Ρυθμίσεις & συντομεύσεις',
			titleEn: 'Settings & shortcuts',
			lessonIds: ['mac-text-size', 'mac-copy-paste', 'mac-pointer-size']
		}
	],
	// gov.gr track (Φάση 3). Base = σύνδεση + εύρεση + λήψη βεβαίωσης.
	gov: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['gov-guide'] },
		{
			id: 'get-certificate',
			title: 'Βρες τη βεβαίωσή σου',
			titleEn: 'Find your certificate',
			completionRole: 'base',
			lessonIds: ['gov-login', 'gov-find-family-cert', 'gov-download-cert']
		},
		{
			id: 'more',
			title: 'Περισσότερα',
			titleEn: 'More',
			lessonIds: ['gov-find-birth-cert', 'gov-authorize']
		},
		{
			id: 'everyday-services',
			title: 'Καθημερινές υπηρεσίες',
			titleEn: 'Everyday services',
			lessonIds: [
				'gov-find-unemployment-card',
				'gov-download-unemployment-card',
				'gov-find-citizen-mailbox',
				'gov-wallet-id',
				'gov-efka-registration'
			]
		}
	],
	// Health services track (Φάση 3).
	health: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['health-guide'] },
		{
			id: 'eprescription',
			title: 'Άυλη συνταγογράφηση',
			titleEn: 'e-Prescription',
			completionRole: 'base',
			lessonIds: ['health-lesson1', 'health-lesson2', 'health-lesson3']
		},
		{
			id: 'myhealth-appointments',
			title: 'MyHealth & ραντεβού',
			titleEn: 'MyHealth & appointments',
			lessonIds: ['health-lesson4', 'health-lesson5', 'health-lesson6']
		}
	],
	// e-banking track (Φάση 3).
	bank: [
		{ id: 'guide', title: 'Οδηγός', titleEn: 'Guide', lessonIds: ['bank-guide'] },
		{
			id: 'core',
			title: 'Ασφαλής τραπεζική',
			titleEn: 'Safe banking',
			completionRole: 'base',
			lessonIds: ['bank-padlock-quiz', 'bank-open-secure', 'bank-secure-login', 'bank-transfer']
		},
		{
			id: 'protection',
			title: 'Προστασία από απάτες',
			titleEn: 'Scam protection',
			lessonIds: ['bank-fake-sms-quiz', 'bank-iris-recipient']
		}
	]
};

export interface BuiltSection<L extends { id: string } = Lesson> {
	id?: string;
	title: string;
	/** English title for the English edition; falls back to `title`. */
	titleEn?: string;
	/** Lessons in this section, each carrying its original index in the full list. */
	items: { lesson: L; index: number }[];
}

/**
 * Turn a flat lesson list into labelled sections for the given module.
 * Returns `null` when the module has no configured sections (caller renders a
 * plain grid).
 *
 * Positional specs slice by count; id-based specs map by lesson id. Either way
 * no lesson is ever hidden: positional overflow lands in the last section, and
 * id-based lessons absent from every section fall into a trailing «Επιπλέον
 * μαθήματα» bucket (guards against a live-DB lesson missing from compiled
 * config — codex plan review).
 */
export function buildLessonSections<L extends { id: string }>(
	moduleId: string,
	lessons: L[]
): BuiltSection<L>[] | null {
	const spec = moduleSections[moduleId];
	if (!spec || lessons.length === 0) return null;

	const idBased = spec.every(isIdSection);
	const sections: BuiltSection<L>[] = idBased
		? buildIdSections(spec as IdSection[], lessons)
		: buildPositionalSections(spec as PositionalSection[], lessons);

	return sections.length ? sections : null;
}

function buildPositionalSections<L extends { id: string }>(
	spec: PositionalSection[],
	lessons: L[]
): BuiltSection<L>[] {
	const sections: BuiltSection<L>[] = [];
	let cursor = 0;
	spec.forEach((section, i) => {
		const isLast = i === spec.length - 1;
		const end = isLast ? lessons.length : Math.min(cursor + section.count, lessons.length);
		const items = lessons.slice(cursor, end).map((lesson, j) => ({ lesson, index: cursor + j }));
		if (items.length) sections.push({ title: section.title, titleEn: section.titleEn, items });
		cursor = end;
	});
	return sections;
}

function buildIdSections<L extends { id: string }>(
	spec: IdSection[],
	lessons: L[]
): BuiltSection<L>[] {
	const indexById = new Map(lessons.map((l, i) => [l.id, i]));
	const placed = new Set<string>();
	const sections: BuiltSection<L>[] = [];

	for (const section of spec) {
		const items = section.lessonIds
			.map((id) => {
				const index = indexById.get(id);
				if (index === undefined) return null;
				placed.add(id);
				return { lesson: lessons[index], index };
			})
			.filter((x): x is { lesson: L; index: number } => x !== null);
		if (items.length)
			sections.push({
				id: section.id,
				title: section.title,
				titleEn: section.titleEn,
				items
			});
	}

	// Any seeded/live lesson not named by a section still shows up (never hidden).
	const leftovers = lessons
		.map((lesson, index) => ({ lesson, index }))
		.filter(({ lesson }) => !placed.has(lesson.id));
	if (leftovers.length)
		sections.push({
			id: 'leftovers',
			title: 'Επιπλέον μαθήματα',
			titleEn: 'More lessons',
			items: leftovers
		});

	return sections;
}

// ── Module completion semantics (base path vs extensions, CURRICULUM_PLAN §4β δ)

/**
 * Immutable lesson ids that form a module's core «base path» (the section marked
 * `completionRole: 'base'`), or `null` when the module has no base section.
 * These are the lessons whose completion means «Ολοκληρώθηκε η βασική διαδρομή»
 * — stable even as later waves append more lessons.
 */
export function getBasePathLessonIds(moduleId: string): string[] | null {
	const spec = moduleSections[moduleId];
	if (!spec) return null;
	const base = spec.filter(isIdSection).filter((s) => s.completionRole === 'base');
	if (base.length === 0) return null;
	return base.flatMap((s) => s.lessonIds);
}

/**
 * Where a learner should continue inside one module: the first unfinished
 * lesson of its base path, then the remaining sections in display order (guide
 * tours and theory are not suggested ahead of practice), else null.
 * Pure so the module page can show one clear next step.
 */
export function pickModuleNextLesson<L extends { id: string; lessonType?: string | null }>(
	moduleId: string,
	lessons: readonly L[],
	progress: Readonly<Record<string, { completed?: boolean } | undefined>>
): L | null {
	const isDone = (id: string) => progress?.[id]?.completed === true;
	const spec = moduleSections[moduleId] ?? [];
	const idSections = spec.filter(isIdSection);
	const guideIds = new Set(
		idSections
			.filter((section) => section.id === 'guide' || section.title === 'Οδηγός')
			.flatMap((section) => section.lessonIds)
	);
	const displayIds = idSections
		.filter((section) => !guideIds.has(section.lessonIds[0]))
		.flatMap((section) => section.lessonIds);
	const rank = new Map(displayIds.map((id, index) => [id, index]));

	const known = lessons
		.filter((lesson) => rank.has(lesson.id))
		.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
	const rest = lessons.filter(
		(lesson) => !rank.has(lesson.id) && !guideIds.has(lesson.id) && lesson.lessonType !== 'guide'
	);

	// A guide tour is never the "next lesson" here: once practice is done the
	// module page should offer a review/nothing rather than push the tour.
	return [...known, ...rest].find((lesson) => !isDone(lesson.id)) ?? null;
}

export interface ModuleCompletion {
	overallPercent: number;
	allComplete: boolean;
	/** Whether this module has a defined base path at all. */
	hasBase: boolean;
	/** Base path fully done (false when there is no base path). */
	baseComplete: boolean;
	/** Lessons beyond the base path (0 when there is no base path). */
	extensionTotal: number;
	extensionCompleted: number;
}

/**
 * Full completion summary for a module. The overall percent is the honest
 * completed/all ratio (unchanged), but `baseComplete` lets the UI show «βασική
 * διαδρομή ολοκληρωμένη» so adding lessons never demotes a finished learner to
 * «7/12, ημιτελές» (codex plan review, decision δ). Migration-free: reads only
 * the existing progress map, keyed by immutable lesson id.
 */
export function getModuleCompletion(
	moduleId: string,
	moduleLessonIds: Record<string, string[]>,
	userProgress: Record<string, { completed?: boolean } | undefined>
): ModuleCompletion {
	const lessonIds = moduleLessonIds?.[moduleId] ?? [];
	const isDone = (id: string) => Boolean(userProgress?.[id]?.completed);
	const total = lessonIds.length;
	const completed = lessonIds.filter(isDone).length;
	const overallPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

	// `hasBase` reflects the CONFIG (is a base path declared), independent of the
	// live lesson list. Every configured base lesson must be completed for
	// `baseComplete` — a base lesson missing from the learner's progress simply
	// isn't done, so it can't fake completion (CodeRabbit).
	const configuredBaseIds = getBasePathLessonIds(moduleId) ?? [];
	const hasBase = configuredBaseIds.length > 0;
	const baseComplete = hasBase && configuredBaseIds.every(isDone);

	const baseSet = new Set(configuredBaseIds);
	const extensionIds = hasBase ? lessonIds.filter((id) => !baseSet.has(id)) : [];

	return {
		overallPercent,
		allComplete: total > 0 && completed === total,
		hasBase,
		baseComplete,
		extensionTotal: extensionIds.length,
		extensionCompleted: extensionIds.filter(isDone).length
	};
}
