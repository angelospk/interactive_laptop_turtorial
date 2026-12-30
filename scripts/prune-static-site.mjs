// Greek-first static build cleanup. The English edition is frozen in the repo
// but only ships when EN_EDITION=1; static/ is copied wholesale by adapter-static
// (including the static/content symlink), so remove its English outputs here.
import { existsSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'static-site');

if (process.env.EN_EDITION === '1') {
	console.log('static-site: EN_EDITION=1 — keeping the English edition');
} else {
	const targets = ['en', 'kapi/en', 'content/en'];
	for (const relative of targets) {
		const target = resolve(out, relative);
		if (!target.startsWith(`${out}/`)) throw new Error(`Refusing to remove ${target}`);
		if (!existsSync(target)) continue;
		rmSync(target, { recursive: true, force: true });
		console.log(`static-site: removed ${relative}/`);
	}
	console.log('static-site: Greek-only build (set EN_EDITION=1 to include English)');
}
