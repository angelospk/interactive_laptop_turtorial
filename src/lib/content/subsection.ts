import { findSubsection, flattenSubsections, type Manifest } from './manifest';

/** Subsection page data + prev/next context, computed from a manifest. */
export function subsectionContext(manifest: Manifest, courseId: string, subId: string) {
	const found = findSubsection(manifest, courseId, subId);
	if (!found) return null;
	const flat = flattenSubsections(found.course);
	const idx = flat.findIndex((s) => s.id === subId);
	const prev = idx > 0 ? { id: flat[idx - 1].id, title: flat[idx - 1].title } : null;
	const next = idx < flat.length - 1 ? { id: flat[idx + 1].id, title: flat[idx + 1].title } : null;
	return {
		sub: found.sub,
		courseId: found.course.id,
		courseTitle: found.course.title,
		chapterTitle: found.chapter.title,
		prev,
		next
	};
}
