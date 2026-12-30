// Opens the built static site in a browser and checks both editions. Run it
// after `build:static`, with the same BASE_PATH. Serves ./static-site the way
// GitHub Pages does.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const root = 'static-site';
const base = process.env.BASE_PATH ?? '';
const types = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml'
};
const isFile = (path) => existsSync(path) && statSync(path).isFile();

const server = createServer((req, res) => {
	const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
	const file = join(root, path.slice(base.length) || '/');
	const found = [file, `${file}.html`, join(file, 'index.html')].find(isFile);
	if (!path.startsWith(base) || !found) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': types[extname(found)] ?? 'text/plain; charset=utf-8' });
	res.end(readFileSync(found));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const failures = [];
const check = (name, ok) => {
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
	if (!ok) failures.push(name);
};

/** A page that shows the notice, read from the build so new translations never break this. */
function firstUntranslated(folder) {
	const dir = join(root, 'en', folder);
	const file = readdirSync(dir, { recursive: true })
		.filter((name) => name.includes('/') && name.endsWith('.html'))
		.sort()
		.find((name) => readFileSync(join(dir, name), 'utf8').includes('data-testid="open-greek"'));
	return file && `/en/${folder}/${file.replace(/\.html$/, '')}`;
}

const browser = await chromium.launch();
const context = await browser.newContext({ serviceWorkers: 'block' });
// A device is chosen, so the first-visit question does not cover the page.
await context.addInitScript(() => localStorage.setItem('ilp-device-v1', 'windows'));
const page = await context.newPage();
page.setDefaultTimeout(10_000);
page.on('pageerror', (error) => check(`no error on ${page.url()}: ${error.message}`, false));

const pathname = () => new URL(page.url()).pathname.slice(base.length);
const documentLang = () => page.getAttribute('html', 'lang');

/** Checks the language of the served HTML, then of the page once it is running. */
async function open(path, lang, text) {
	const html = await (await fetch(origin + base + path)).text();
	check(`${path} HTML is lang=${lang}`, html.includes(`<html lang="${lang}"`));
	await page.goto(origin + base + path, { waitUntil: 'load' });
	const shown = await page
		.getByText(text)
		.first()
		.waitFor()
		.then(
			() => true,
			() => false
		);
	check(`${path} shows "${text}"`, shown);
}

async function switchTo(name, path) {
	await page.getByRole('link', { name, exact: true }).click();
	await page.waitForURL(origin + base + path);
	check(`"${name}" leads to ${path}`, pathname() === path);
}

try {
	await open('/', 'el', 'Τα πρώτα βήματα');
	await switchTo('English', '/en/');
	await open('/en/', 'en', 'First steps');

	await page.locator('a[href$="/en/library"]').first().click();
	await page.getByText('Module 1: Introduction').waitFor();
	check('an app link stays in English', pathname() === '/en/library');
	check('and so does the document', (await documentLang()) === 'en');

	await open('/library/esm001/esm001-c1-s1', 'el', 'Τι θα δούμε σε αυτή την ενότητα');
	await switchTo('English', '/en/library/esm001/esm001-c1-s1');
	await open('/en/library/esm001/esm001-c1-s1', 'en', 'What we will cover in this unit');

	await open('/en/modules/module1', 'en', 'Continue from here');
	await open('/en/modules/module1/hover-balloons', 'en', 'Move the mouse over the balloons');
	await open('/modules/module1/hover-balloons', 'el', 'Μετακινήστε το ποντίκι');

	for (const folder of ['library', 'modules']) {
		const path = firstUntranslated(folder);
		if (!path) {
			console.log(`skip the ${folder} notice: everything is translated`);
			continue;
		}
		await open(path, 'en', 'Not translated yet');
		check('the notice has no Greek article', (await page.locator('article').count()) === 0);
		const greek = path.replace('/en', '');
		await page.getByTestId('open-greek').click();
		await page.waitForURL(origin + base + greek);
		check(`the notice leads to ${greek}, lang=el`, (await documentLang()) === 'el');
	}
} finally {
	await browser.close();
	server.close();
}

if (failures.length) {
	console.error(`${failures.length} failed`);
	process.exit(1);
}
