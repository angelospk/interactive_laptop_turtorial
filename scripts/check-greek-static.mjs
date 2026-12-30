// Verifies that the default static build is Greek-only: no English pages,
// content, KAPI decks, links to them, or English lesson overlays in JS chunks.
// Run after `bun run build:static` (without EN_EDITION=1).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.EN_EDITION === '1') {
	console.log('check-greek-static: skipped because EN_EDITION=1');
	process.exit(0);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'static-site');
if (!existsSync(root)) {
	console.error('check-greek-static: static-site/ is missing; run bun run build:static first');
	process.exit(1);
}

const failures = [];
const fail = (message) => {
	console.log(`FAIL ${message}`);
	failures.push(message);
};

for (const relative of ['en', 'kapi/en', 'content/en']) {
	if (existsSync(join(root, relative))) fail(`static-site/${relative}/ should not exist`);
}

const files = readdirSync(root, { recursive: true }).map((file) => join(root, file));
const htmlFiles = files.filter((file) => extname(file) === '.html');
const jsFiles = files.filter((file) => file.endsWith('.js'));

// Same-origin/relative links only: external URLs may legitimately contain /en/.
const englishLink = /(?:href|src)\s*=\s*["'](?:\.\.?\/)*\/?(?:en\/|kapi\/en\/|content\/en\/)/i;
for (const file of htmlFiles) {
	const html = readFileSync(file, 'utf8');
	if (englishLink.test(html)) fail(`${file.slice(root.length + 1)} links to the English edition`);
}

let overlayChunks = 0;
for (const file of jsFiles) {
	const js = readFileSync(file, 'utf8');
	const name = file.slice(root.length + 1);
	if (js.includes('redFlags[1]')) {
		overlayChunks++;
		fail(`${name} contains English overlay keys`);
	}
	for (const marker of ['/content/en/', '/kapi/en/', '/en/offline']) {
		if (js.includes(marker)) fail(`${name} references ${marker}`);
	}
}

console.log(
	`check-greek-static: ${htmlFiles.length} HTML files, ${jsFiles.length} JS files, ${overlayChunks} English overlay chunks`
);

if (failures.length) {
	console.error(`check-greek-static: ${failures.length} failed`);
	process.exit(1);
}
console.log('check-greek-static: ok');
