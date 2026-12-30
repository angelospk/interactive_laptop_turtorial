import type { GroupedModules, ModuleDevice } from './config/moduleOrganization';
import { pickModuleNextLesson } from './config/moduleOrganization';
import type { SkillLevel } from './localProgress.svelte';
import type { ResumeLesson } from './resume';

const BEGINNER_CATEGORIES = new Set(['basics', 'windows', 'mac', 'mobile', 'security']);

/** Which module groups stay open on the home page. Nothing is ever dropped, only folded. */
export function splitGroupsForLevel<M extends { id: string }>(
	groups: GroupedModules<M>[],
	level: SkillLevel
): { open: GroupedModules<M>[]; folded: GroupedModules<M>[] } {
	if (level === 'familiar') return { open: groups, folded: [] };
	if (level === 'new') return { open: [], folded: groups };
	const isOpen = (g: GroupedModules<M>) => BEGINNER_CATEGORIES.has(g.category?.id ?? '');
	return { open: groups.filter(isOpen), folded: groups.filter((g) => !isOpen(g)) };
}

const STARTER_MODULES: Record<ModuleDevice, string[]> = {
	windows: ['module1', 'module2', 'module3'],
	mac: ['module1', 'module2', 'mac'],
	android: ['android'],
	iphone: ['iphone']
};

/** One lesson for a `'new'` learner: the module's guide first, then its practice. No theory. */
export function pickStarterLesson(
	lessons: readonly ResumeLesson[],
	progress: Readonly<Record<string, { completed?: boolean } | undefined>>,
	device: ModuleDevice | null
): ResumeLesson | null {
	for (const moduleId of STARTER_MODULES[device ?? 'windows']) {
		const own = lessons.filter((l) => l.moduleId === moduleId && !l.id.startsWith('read-'));
		const guide = own.find((l) => l.id === `${moduleId}-guide`);
		if (guide && !progress[guide.id]?.completed) return guide;
		const next = pickModuleNextLesson(
			moduleId,
			own.filter((l) => l !== guide),
			progress
		);
		if (next) return next;
	}
	return null;
}
