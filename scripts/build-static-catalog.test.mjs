import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source = JSON.parse(await readFile(path.join(root, 'content/manifest.json')));
const manifest = JSON.parse(
	await readFile(path.join(root, 'static-site/catalog/en/manifest.json'))
);
const sourceSections = source.courses.flatMap((course) =>
	course.chapters.flatMap((chapter) => chapter.subsections)
);
const sections = manifest.courses.flatMap((course) =>
	course.chapters.flatMap((chapter) => chapter.subsections)
);

test('static English catalogue keeps every stable section ID', () => {
	assert.deepEqual(
		sections.map((section) => section.id),
		sourceSections.map((section) => section.id)
	);
	assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
});

test('English availability follows the translation files', () => {
	for (const section of sections) {
		const sourceSection = sourceSections.find((candidate) => candidate.id === section.id);
		const relative = sourceSection.mdPath.replace(/^md\//, '');
		const translated = existsSync(path.join(root, 'content/md/en', relative));
		assert.equal(section.available, translated, section.id);
		assert.equal(Boolean(section.mdPath), translated, section.id);
		if (translated) {
			assert.match(section.mdPath, /^md\//, section.id);
			assert.ok(existsSync(path.join(root, 'static-site/catalog/en', section.mdPath)), section.id);
		}
	}
});
