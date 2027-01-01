import { describe, expect, it } from 'vitest';
import { allLessons } from '$lib/db/seeds';
import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';
import { hasGreek, valueAt, type LessonOverlay } from './lessonOverlay';
import { englishMarkdown, englishMdPath, greekManifest, titleShards } from './theory';

/**
 * Checks the English files in the repo. A mistake here would not break the
 * site: it would quietly hide a section or leave Greek text in a lesson.
 */
describe.runIf(IS_ENGLISH_EDITION)('English content files', () => {
	it('gives every titled section a text, under its own course and chapter', () => {
		const problems: string[] = [];
		for (const [file, shard] of Object.entries(titleShards)) {
			const course = greekManifest.courses.find((c) => c.id === shard.courseId);
			for (const chapter of shard.chapters) {
				for (const id of Object.keys(chapter.sections)) {
					const section = course?.chapters[chapter.index - 1]?.subsections.find((s) => s.id === id);
					if (!section) problems.push(`${file}: ${id} is not in chapter ${chapter.index}`);
					else if (!englishMarkdown.has(englishMdPath(section.mdPath)))
						problems.push(`${file}: ${id} has no content/${englishMdPath(section.mdPath)}`);
				}
			}
		}
		expect(problems).toEqual([]);
	});

	it('points every lesson overlay at text that exists', () => {
		const overlays = import.meta.glob<LessonOverlay>('./lessons/en/*.json', {
			eager: true,
			import: 'default'
		});
		const problems: string[] = [];
		for (const [file, overlay] of Object.entries(overlays)) {
			const id = file.slice('./lessons/en/'.length, -'.json'.length);
			const lesson = allLessons.find((l) => l.id === id);
			if (!lesson) problems.push(`${file}: no lesson has this ID`);
			else
				for (const [path, text] of Object.entries(overlay)) {
					const source = valueAt(lesson.config, path);
					if (
						/^apps\[\d+\]\.label$/.test(path) &&
						(source === 'Siri' || source === 'Google Assistant') &&
						text !== source
					)
						problems.push(`${file}: keep the assistant name "${source}" in both languages`);
					if (typeof source !== 'string')
						problems.push(`${file}: "${path}" is not a text in the lesson`);
					if (!text || hasGreek(text)) problems.push(`${file}: "${path}" is not in English`);
				}
		}
		expect(problems).toEqual([]);
	});
});
