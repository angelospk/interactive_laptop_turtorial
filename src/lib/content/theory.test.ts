import { describe, expect, it } from 'vitest';
import type { Manifest } from './manifest';
import { subsectionContext } from './subsection';
import { buildEnglishManifest, manifestFor, type TitleShard } from './theory';

const section = (id: string) => ({
	id,
	title: `Τίτλος ${id}`,
	mdPath: `md/${id}.md`,
	sourceUrl: '',
	modules: [],
	kind: 'theory'
});
const course = (id: string, chapters: string[][]) => ({
	id,
	moduleNumber: 1,
	title: 'Μάθημα',
	courseUrl: '',
	chapters: chapters.map((ids) => ({ title: 'Κεφάλαιο', subsections: ids.map(section) }))
});
const manifest: Manifest = {
	courses: [course('a', [['a1', 'a2', 'a3'], ['a4']]), course('b', [['b1']])]
};
const shard = (index: number, sections: Record<string, string>): TitleShard => ({
	courseId: 'a',
	course: 'Course A',
	chapters: [{ index, title: `Chapter ${index}`, sections }]
});
const markdown = (...ids: string[]) => new Set(ids.map((id) => `en/md/${id}.md`));

describe('English theory catalogue', () => {
	it('merges shards of one chapter and hides everything untranslated', () => {
		const english = buildEnglishManifest(
			manifest,
			[shard(1, { a1: 'One' }), shard(1, { a3: 'Three' })],
			markdown('a1', 'a3')
		);
		expect(english.courses.map((c) => [c.id, c.title])).toEqual([['a', 'Course A']]);
		expect(english.courses[0].chapters).toHaveLength(1);
		const [chapter] = english.courses[0].chapters;
		expect(chapter.title).toBe('Chapter 1');
		expect(chapter.subsections.map((s) => [s.title, s.mdPath])).toEqual([
			['One', 'en/md/a1.md'],
			['Three', 'en/md/a3.md']
		]);
		// Next jumps over the untranslated a2.
		expect(subsectionContext(english, 'a', 'a1')?.next).toEqual({ id: 'a3', title: 'Three' });
		expect(subsectionContext(english, 'a', 'a2')).toBeNull();
	});

	it('needs both the title and the text', () => {
		const titles = [shard(1, { a1: 'One' })];
		expect(buildEnglishManifest(manifest, titles, markdown('a2')).courses).toEqual([]);
	});

	it('matches a chapter by its position in the Greek manifest', () => {
		const english = buildEnglishManifest(manifest, [shard(2, { a4: 'Four' })], markdown('a4'));
		expect(english.courses[0].chapters.map((c) => c.title)).toEqual(['Chapter 2']);
	});

	it('leaves the Greek library complete', () => {
		const sections = manifestFor('el').courses.flatMap((c) =>
			c.chapters.flatMap((ch) => ch.subsections)
		);
		expect(sections).toHaveLength(91);
		expect(sections.every((s) => s.mdPath.startsWith('md/'))).toBe(true);
	});
});
