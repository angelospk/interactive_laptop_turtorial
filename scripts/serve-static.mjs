// Minimal static server for local browser checks and Playwright's static mode.
// Mirrors GitHub Pages resolution: exact file, `<path>.html`, then `<path>/index.html`.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = 'static-site';
const base = process.env.BASE_PATH ?? '';
const port = Number(process.env.PORT ?? 4174);
const types = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.txt': 'text/plain; charset=utf-8',
	'.webmanifest': 'application/manifest+json'
};
const isFile = (path) => existsSync(path) && statSync(path).isFile();

const server = createServer((req, res) => {
	const url = new URL(req.url ?? '/', 'http://localhost');
	let path;
	try {
		path = normalize(decodeURIComponent(url.pathname));
	} catch {
		return res.writeHead(400).end();
	}
	const withinBase = base === '' || path === base || path.startsWith(`${base}/`);
	if (!withinBase) return res.writeHead(404).end();
	const file = join(root, path.slice(base.length) || '/');
	const found = [file, `${file}.html`, join(file, 'index.html')].find(isFile);
	if (!found || !normalize(found).startsWith(normalize(root))) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': types[extname(found)] ?? 'application/octet-stream' });
	res.end(readFileSync(found));
});

server.listen(port, () => {
	console.log(`static-site: serving ${root}/ at http://localhost:${port}${base}/`);
});
