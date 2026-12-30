import { describe, it, expect } from 'vitest';
import { load, entries } from './+page';
import { subsectionContext } from '$lib/content/subsection';
import type { Manifest, Course } from '$lib/content/manifest';

/**
 * The prev/next arithmetic lives in subsectionContext — so the off-by-one risk
 * at both ends of the flat list is only reachable there. The page load uses the
 * bundled manifest and the same helper.
 */

function makeCourse(id: string): Course {
	const sub = (sid: string, title: string) => ({
		id: sid,
		title,
		mdPath: `md/${id}/${sid}.md`,
		sourceUrl: `https://example.test/${sid}`,
		modules: ['module1'],
		kind: 'section'
	});
	return {
		id,
		moduleNumber: 5,
		title: `Course ${id}`,
		courseUrl: `https://example.test/${id}`,
		chapters: [
			{ title: 'Chapter 1', subsections: [sub('c1-s1', 'First'), sub('c1-s2', 'Second')] },
			{ title: 'Chapter 2', subsections: [sub('c2-s1', 'Third'), sub('c2-s2', 'Fourth')] }
		]
	};
}

const MANIFEST: Manifest = { courses: [makeCourse('esm005'), makeCourse('esm001')] };

function context(course: string, sub: string, manifest: Manifest = MANIFEST) {
	const data = subsectionContext(manifest, course, sub);
	if (!data) throw new Error('missing test fixture');
	return data;
}

describe('library/[course]/[sub] subsection context', () => {
	it('returns the subsection with its course and chapter context', () => {
		const data = context('esm005', 'c1-s2');
		expect(data.sub.title).toBe('Second');
		expect(data.courseId).toBe('esm005');
		expect(data.courseTitle).toBe('Course esm005');
		expect(data.chapterTitle).toBe('Chapter 1');
	});

	it('has no prev at the very first subsection', () => {
		const data = context('esm005', 'c1-s1');
		expect(data.prev).toBeNull();
		expect(data.next).toEqual({ id: 'c1-s2', title: 'Second' });
	});

	it('has no next at the very last subsection', () => {
		const data = context('esm005', 'c2-s2');
		expect(data.next).toBeNull();
		expect(data.prev).toEqual({ id: 'c2-s1', title: 'Third' });
	});

	it('links prev and next across the chapter boundary', () => {
		const data = context('esm005', 'c1-s2');
		expect(data.prev).toEqual({ id: 'c1-s1', title: 'First' });
		expect(data.next).toEqual({ id: 'c2-s1', title: 'Third' });
	});

	it('resolves neighbours inside the requested course, not the first one', () => {
		const data = context('esm001', 'c1-s2');
		expect(data.courseId).toBe('esm001');
		expect(data.next).toEqual({ id: 'c2-s1', title: 'Third' });
	});

	it('returns null for an unknown course or subsection', () => {
		expect(subsectionContext(MANIFEST, 'nope', 'c1-s1')).toBeNull();
		expect(subsectionContext(MANIFEST, 'esm005', 'nope')).toBeNull();
	});

	it('handles a single-subsection course with neither prev nor next', () => {
		const solo: Manifest = {
			courses: [
				{
					...makeCourse('esm009'),
					chapters: [
						{
							title: 'Only',
							subsections: [
								{
									id: 'only-s1',
									title: 'Only one',
									mdPath: 'md/esm009/only-s1.md',
									sourceUrl: 'https://example.test/only-s1',
									modules: [],
									kind: 'section'
								}
							]
						}
					]
				}
			]
		};
		const data = context('esm009', 'only-s1', solo);
		expect(data.prev).toBeNull();
		expect(data.next).toBeNull();
	});
});

describe('library/[course]/[sub] prerender entries and load', () => {
	it('generates one entry for every real theory subsection (91)', async () => {
		const list = await entries();
		expect(list).toHaveLength(91);
		expect(new Set(list.map((e) => e.sub)).size).toBe(91);
	});

	it('throws 404 for an unknown subsection', () => {
		const event = { params: { course: 'nope', sub: 'nope' } } as unknown as Parameters<
			typeof load
		>[0];
		expect(() => load(event)).toThrow();
	});
});
