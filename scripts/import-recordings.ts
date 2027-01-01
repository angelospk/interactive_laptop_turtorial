// Local, personal voice takes only. Each audio file sits next to the sheets/
// directory used to read it. Preflight every take before exporting any audio.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { recordingSheets } from './recording-sheets';

const root = join(import.meta.dir, '..');
const args = process.argv.slice(2);
let dir = join(root, 'recordings');
let out = join(root, 'static', 'audio', 'guides');
let execute = false;
for (let i = 0; i < args.length; i++) {
	const arg = args[i];
	if (arg === '--execute') execute = true;
	else if ((arg === '--dir' || arg === '--out') && args[i + 1] && !args[i + 1].startsWith('-')) {
		const value = resolve(args[++i]);
		if (arg === '--dir') dir = value;
		else out = value;
	} else
		throw new Error('Usage: bun run voice:import [--dir recordings] [--out directory] [--execute]');
}
const takes = (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [])
	.filter((f) => f.isFile() && /\.(m4a|wav|mp3|ogg|webm|flac|aac|opus)$/i.test(f.name))
	.map((f) => f.name)
	.sort();
if (!takes.length)
	throw new Error('Δεν βρέθηκε ηχογράφηση. Βάλτε π.χ. το 01-wizard-1.m4a στον φάκελο ' + dir);
const parts = recordingSheets();
const seen = new Set<string>();
const jobs: string[][] = [];
for (const file of takes) {
	const name = basename(file, extname(file));
	const batch = parts.find((b) => b.name === name);
	if (!batch || seen.has(name)) throw new Error('Άγνωστο ή διπλό όνομα ηχογράφησης · ' + file);
	seen.add(name);
	const script = join(dir, 'sheets', name + '.script.md');
	if (
		!existsSync(script) ||
		readFileSync(script, 'utf8').replaceAll('\r\n', '\n') !== batch.markdown
	)
		throw new Error(
			'Λείπει ή άλλαξε το φύλλο ' +
				name +
				'. Συγκρίνετε το κείμενο με την ηχογράφηση πριν συνεχίσετε.'
		);
	const existing = batch.lines.filter((l) => existsSync(join(out, l.id + '.mp3')));
	if (existing.length)
		throw new Error(
			'Υπάρχουν ήδη αρχεία για το ' + name + '. Χρησιμοποιήστε το --out με διαφορετικό φάκελο.'
		);
	jobs.push(['--script', script, '--input', join(dir, file), '--out', out]);
}
function split(job: string[], mode: '--dry-run' | '--execute') {
	const result = spawnSync(
		process.execPath,
		[join(import.meta.dir, 'split-voice-recording.ts'), ...job, mode],
		{ stdio: 'inherit' }
	);
	if (result.error) throw result.error;
	if (result.status !== 0) process.exit(1);
}
for (const job of jobs) split(job, '--dry-run');
if (execute) for (const job of jobs) split(job, '--execute');
console.log(
	execute ? 'Ολοκληρώθηκε η εισαγωγή.' : 'Ο έλεγχος ολοκληρώθηκε. Για εισαγωγή προσθέστε --execute.'
);
