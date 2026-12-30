import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourceManifestPath = path.join(root, 'content', 'manifest.json');
const outputRoot = path.join(root, 'static-site');
const templateRoot = path.join(root, 'static-site-src');
const sourceMarkdown = path.join(root, 'content', 'md');

const manifest = JSON.parse(await readFile(sourceManifestPath, 'utf8'));
const englishRoot = path.join(root, 'content', 'md', 'en');

function englishPathFor(subsection) {
	if (!subsection.mdPath) return null;
	const relative = subsection.mdPath.replace(/^md\//, '');
	const candidate = path.join(englishRoot, relative);
	return existsSync(candidate) ? `md/${relative}` : null;
}

const englishManifest = {
	...manifest,
	courses: manifest.courses.map((course) => ({
		...course,
		title: `Course ${course.moduleNumber}`,
		chapters: course.chapters.map((chapter, chapterIndex) => ({
			...chapter,
			title: `Chapter ${chapterIndex + 1}`,
			subsections: chapter.subsections.map((subsection) => {
				const mdPath = englishPathFor(subsection);
				return {
					...subsection,
					title: mdPath
						? `English translation ready · ${subsection.id}`
						: `English version coming soon · ${subsection.id}`,
					searchText: subsection.title,
					mdPath: mdPath ?? '',
					sourceUrl: mdPath ? subsection.sourceUrl : '',
					modules: mdPath ? subsection.modules : [],
					lessonLinks: mdPath ? subsection.lessonLinks : [],
					available: Boolean(mdPath)
				};
			})
		}))
	}))
};

await rm(outputRoot, { recursive: true, force: true });
await cp(templateRoot, outputRoot, { recursive: true });
await mkdir(path.join(outputRoot, 'catalog', 'el'), { recursive: true });
await mkdir(path.join(outputRoot, 'catalog', 'en'), { recursive: true });
await cp(sourceMarkdown, path.join(outputRoot, 'catalog', 'el', 'md'), {
	recursive: true,
	filter: (source) => source !== englishRoot && !source.startsWith(`${englishRoot}${path.sep}`)
});
if (existsSync(englishRoot)) {
	await cp(englishRoot, path.join(outputRoot, 'catalog', 'en', 'md'), { recursive: true });
}
await writeFile(
	path.join(outputRoot, 'catalog', 'el', 'manifest.json'),
	JSON.stringify(manifest, null, 2) + '\n'
);
await writeFile(
	path.join(outputRoot, 'catalog', 'en', 'manifest.json'),
	JSON.stringify(englishManifest, null, 2) + '\n'
);
await writeFile(
	path.join(outputRoot, 'config.json'),
	JSON.stringify({ appUrl: process.env.APP_URL ?? '' }, null, 2) + '\n'
);
await writeFile(path.join(outputRoot, '.nojekyll'), '');

console.log(
	`Static catalog built: ${manifest.courses.length} courses, ${manifest.courses.flatMap((c) => c.chapters).flatMap((c) => c.subsections).length} sections`
);
