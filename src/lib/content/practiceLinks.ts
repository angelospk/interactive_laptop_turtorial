import * as m from '$lib/paraglide/messages.js';
import type { Locale } from '$lib/paraglide/runtime';
import { listEnabledLessonMeta, listEnabledModules } from './catalog';
import type { Subsection } from './manifest';

/**
 * A theory section's links to practice. In English only translated lessons and
 * modules stay, and a link is named after its lesson (manifest labels are Greek).
 */
export function localizePracticeLinks(sub: Subsection, locale: Locale): Subsection {
	if (locale !== 'en') return sub;
	const messages = m as unknown as Record<string, (() => string) | undefined>;
	const lessons = listEnabledLessonMeta(locale);
	const modules = new Set(listEnabledModules(locale).map((mod) => mod.id));
	return {
		...sub,
		modules: sub.modules.filter((id) => modules.has(id)),
		lessonLinks: sub.lessonLinks?.flatMap((link) => {
			const lesson = lessons.find((l) => l.moduleId === link.module && l.lessonKey === link.lesson);
			if (!lesson) return [];
			return { ...link, label: messages[lesson.titleKey]?.() ?? lesson.titleKey };
		})
	};
}
