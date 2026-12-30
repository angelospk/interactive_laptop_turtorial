import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outputRoot = path.join(root, 'static-site');
const elManifestPath = path.join(outputRoot, 'catalog/el/manifest.json');
const enManifestPath = path.join(outputRoot, 'catalog/en/manifest.json');

assert.ok(
	existsSync(elManifestPath) && existsSync(enManifestPath),
	'static-site/ has not been built yet; run `bun run build:static-catalog` before `bun run test:static-catalog`'
);

const source = JSON.parse(await readFile(path.join(root, 'content/manifest.json'), 'utf8'));
const greekManifest = JSON.parse(await readFile(elManifestPath, 'utf8'));
const manifest = JSON.parse(await readFile(enManifestPath, 'utf8'));
const sourceSections = source.courses.flatMap((course) =>
	course.chapters.flatMap((chapter) => chapter.subsections)
);
const greekSections = greekManifest.courses.flatMap((course) =>
	course.chapters.flatMap((chapter) => chapter.subsections)
);
const sections = manifest.courses.flatMap((course) =>
	course.chapters.flatMap((chapter) => chapter.subsections)
);

test('static Greek catalogue retains every unique stable ID and resolves mdPath', () => {
	assert.deepEqual(
		greekSections.map((section) => section.id),
		sourceSections.map((section) => section.id)
	);
	assert.equal(new Set(greekSections.map((section) => section.id)).size, greekSections.length);
	for (const section of greekSections) {
		assert.match(section.mdPath, /^md\//, section.id);
		assert.ok(
			existsSync(path.join(outputRoot, 'catalog/el', section.mdPath)),
			`missing Greek markdown for ${section.id}: ${section.mdPath}`
		);
	}
});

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
			assert.ok(existsSync(path.join(outputRoot, 'catalog/en', section.mdPath)), section.id);
		}
	}
});

test('static build writes config.json, template assets, and .nojekyll', async () => {
	const config = JSON.parse(await readFile(path.join(outputRoot, 'config.json'), 'utf8'));
	assert.equal(config.appUrl, process.env.APP_URL ?? '');
	for (const asset of ['index.html', 'article.html', '.nojekyll']) {
		assert.ok(existsSync(path.join(outputRoot, asset)), `missing static asset: ${asset}`);
	}
});
