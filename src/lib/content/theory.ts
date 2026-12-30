/**
 * The theory library in each edition. Greek is `content/manifest.json` as is;
 * English is the same manifest with the title shards laid over it and every
 * untranslated section left out.
 */
import type { Locale } from '$lib/paraglide/runtime';
import { HAS_ENGLISH_CONTENT } from '$lib/runtimeConfig';
import type { Manifest, Subsection } from './manifest';
import manifestJson from '../../../content/manifest.json';

export interface TitleShard {
	courseId: string;
	course: string;
	/** `index` is the chapter's 1-based position in the manifest. */
	chapters: { index: number; title: string; sections: Record<string, string> }[];
}

export const greekManifest = manifestJson as Manifest;

export const titleShards: Record<string, TitleShard> = HAS_ENGLISH_CONTENT
	? import.meta.glob('/content/en/titles/*.json', { eager: true, import: 'default' })
	: {};

/** Content-relative paths (`en/md/...`) of the English markdown that exists. */
export const englishMarkdown: ReadonlySet<string> = new Set(
	HAS_ENGLISH_CONTENT
		? Object.keys(import.meta.glob('/content/en/md/**/*.md')).map((path) =>
				path.replace('/content/', '')
			)
		: []
);

export const englishMdPath = (greekMdPath: string) => `en/${greekMdPath}`;

/**
 * A section is translated only when it has both an English title and an English
 * text. Chapters and courses left without sections disappear.
 */
export function buildEnglishManifest(
	manifest: Manifest,
	shards: readonly TitleShard[],
	markdown: ReadonlySet<string>
): Manifest {
	const courses = manifest.courses.map((course) => {
		const own = shards.filter((shard) => shard.courseId === course.id);
		const chapters = course.chapters.map((chapter, i) => {
			const parts = own.flatMap((shard) => shard.chapters.filter((ch) => ch.index === i + 1));
			const titles: Record<string, string> = Object.assign({}, ...parts.map((ch) => ch.sections));
			const subsections = chapter.subsections
				.filter((sub) => titles[sub.id] && markdown.has(englishMdPath(sub.mdPath)))
				.map((sub) => ({ ...sub, title: titles[sub.id], mdPath: englishMdPath(sub.mdPath) }));
			return { ...chapter, title: parts[0]?.title ?? chapter.title, subsections };
		});
		return {
			...course,
			title: own[0]?.course ?? course.title,
			chapters: chapters.filter((chapter) => chapter.subsections.length > 0)
		};
	});
	return { courses: courses.filter((course) => course.chapters.length > 0) };
}

const emptyManifest: Manifest = { courses: [] };
const englishManifest: Manifest = HAS_ENGLISH_CONTENT
	? buildEnglishManifest(greekManifest, Object.values(titleShards), englishMarkdown)
	: emptyManifest;

export function manifestFor(locale: Locale): Manifest {
	if (locale !== 'en') return greekManifest;
	return HAS_ENGLISH_CONTENT ? englishManifest : emptyManifest;
}

const sectionsOf = (manifest: Manifest) =>
	manifest.courses.flatMap((course) => course.chapters.flatMap((chapter) => chapter.subsections));

const englishSections = new Map(sectionsOf(englishManifest).map((sub) => [sub.mdPath, sub]));
const greekMdPaths = new Set(sectionsOf(greekManifest).map((sub) => sub.mdPath));

/**
 * English text for a reading lesson, from its Greek `mdPath`; null when it is
 * not translated. `title` is null for a reading outside the library, whose
 * title comes from the message catalogue like any other lesson's.
 */
export function englishReading(
	greekMdPath: string
): { mdPath: string; title: string | null } | null {
	if (!HAS_ENGLISH_CONTENT) return null;
	const mdPath = englishMdPath(greekMdPath);
	const section: Subsection | undefined = englishSections.get(mdPath);
	if (section) return { mdPath, title: section.title };
	if (greekMdPaths.has(greekMdPath) || !englishMarkdown.has(mdPath)) return null;
	return { mdPath, title: null };
}
