// Split one continuous voice recording into the exact `static/audio/guides/<id>.mp3`
// files expected by the Guide. The `## id` headings in the chosen script are the
// clips, in order. Read the script, record all clips in one take with 1-1.5s
// pauses between them, then run this. Dry-run is the default; --execute writes
// normalized mono 128 kbps mp3s with ffmpeg.
// Workflow and naming rules: docs/guides/audio-workflow.md
import { spawnSync } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseScript } from '../src/lib/guides/script.js';

const ROOT = join(import.meta.dir, '..');
const DEFAULT_OUT_DIR = join(ROOT, 'static/audio/guides');
const DEFAULT_SILENCE_DB = -35;
const DEFAULT_SILENCE_DUR = 0.8;
// Ignore clicks/pops shorter than this when turning silences into clips.
const MIN_SEGMENT_SECONDS = 0.15;
// Keep a tiny slice of the surrounding silence so word edges are not clipped.
const EDGE_PAD_SECONDS = 0.05;
// Normalize every clip to the same loudness so the Guide sounds consistent.
const LOUDNORM_FILTER = 'loudnorm=I=-16:TP=-1.5:LRA=11';

interface Options {
	script?: string;
	input?: string;
	out: string;
	silenceDb: number;
	silenceDur: number;
	execute: boolean;
	dryRunFlag: boolean;
	help: boolean;
}

class CliError extends Error {}

interface Silence {
	start: number;
	end: number;
}

interface Segment {
	start: number;
	end: number;
}

function parseNumber(
	flag: string,
	value: string,
	check: (n: number) => boolean,
	requirement: string
): number {
	const n = Number(value);
	if (!Number.isFinite(n) || !check(n)) {
		throw new CliError(`${flag} must be ${requirement}`);
	}
	return n;
}

function parseArgs(argv: string[]): Options {
	const opts: Options = {
		out: DEFAULT_OUT_DIR,
		silenceDb: DEFAULT_SILENCE_DB,
		silenceDur: DEFAULT_SILENCE_DUR,
		execute: false,
		dryRunFlag: false,
		help: false
	};
	const valueFlags = new Set(['--script', '--input', '--out', '--silence-db', '--silence-dur']);
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (valueFlags.has(arg)) {
			const value = argv[++i];
			if (value === undefined || value.startsWith('--')) {
				throw new CliError(`${arg} needs a value`);
			}
			switch (arg) {
				case '--script':
					opts.script = resolve(process.cwd(), value);
					break;
				case '--input':
					opts.input = resolve(process.cwd(), value);
					break;
				case '--out':
					opts.out = resolve(process.cwd(), value);
					break;
				case '--silence-db':
					opts.silenceDb = parseNumber(arg, value, () => true, 'a finite number (e.g. -35)');
					break;
				case '--silence-dur':
					opts.silenceDur = parseNumber(
						arg,
						value,
						(n) => n > 0,
						'a positive number of seconds (e.g. 0.8)'
					);
					break;
			}
			continue;
		}
		switch (arg) {
			case '--dry-run':
				opts.dryRunFlag = true;
				break;
			case '--execute':
				opts.execute = true;
				break;
			case '--help':
			case '-h':
				opts.help = true;
				break;
			default:
				throw new CliError(`Unknown option: ${arg}`);
		}
	}
	if (opts.dryRunFlag && opts.execute) {
		throw new CliError('--dry-run and --execute cannot be combined');
	}
	if (!opts.help) {
		if (!opts.script)
			throw new CliError('--script is required (e.g. --script docs/guides/module5.script.md)');
		if (!opts.input)
			throw new CliError('--input is required (e.g. --input recordings/module5.m4a)');
	}
	return opts;
}

const HELP = `Split a continuous voice recording into Guide clips (docs/guides/audio-workflow.md)

Usage:
  bun run scripts/split-voice-recording.ts --script <docs/guides/<module>.script.md> --input <audio-file> [options]

Required:
  --script <path>       Script whose "## id" headings are the clips, in order
  --input <path>        One continuous recording for that script
Options:
  --out <dir>           Output directory (default: static/audio/guides)
  --silence-db <dB>     Silence threshold (default: ${DEFAULT_SILENCE_DB})
  --silence-dur <sec>   Minimum pause that separates clips (default: ${DEFAULT_SILENCE_DUR})
  --dry-run             Detect and print segments without writing files (default)
  --execute             Export normalized mono mp3s without replacing existing files
  --help                Show this help

Tips:
  - Leave 1-1.5 seconds of silence between clips, and less than ~0.5s inside a clip.
  - Read the "## id" clips in the exact order they appear in the script.
  - Lines starting with ">" are notes and are not read; "[audio tags]" are not spoken.
  - Start with the dry run, check the segment count, then add --execute.
`;

function isFfmpegAvailable(): { ok: true } | { ok: false; error: string } {
	const res = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
	if (res.error) {
		const code = (res.error as NodeJS.ErrnoException).code;
		if (code === 'ENOENT') {
			return {
				ok: false,
				error:
					'ffmpeg is not installed (or not on PATH). Install it first: ' +
					'`sudo apt install ffmpeg` on Ubuntu/Debian or `brew install ffmpeg` on macOS.'
			};
		}
		return { ok: false, error: `could not start ffmpeg: ${res.error.message}` };
	}
	if (res.status !== 0) {
		const detail = (res.stderr ?? '').trim().split('\n').slice(-3).join('\n');
		return {
			ok: false,
			error: `ffmpeg exited with code ${res.status}${detail ? `: ${detail}` : ''}`
		};
	}
	return { ok: true };
}

function parseDuration(text: string): number | null {
	const match = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text);
	if (!match) return null;
	const hours = Number(match[1]);
	const minutes = Number(match[2]);
	const seconds = Number(match[3]);
	const total = hours * 3600 + minutes * 60 + seconds;
	return Number.isFinite(total) && total > 0 ? total : null;
}

function parseSilences(text: string, duration: number): Silence[] {
	const silences: Silence[] = [];
	let openStart: number | null = null;
	for (const line of text.split('\n')) {
		const startMatch = /silence_start:\s*(-?\d+(?:\.\d+)?)/.exec(line);
		if (startMatch) {
			openStart = Math.max(0, Number(startMatch[1]));
			continue;
		}
		const endMatch = /silence_end:\s*(-?\d+(?:\.\d+)?)/.exec(line);
		if (endMatch && openStart !== null) {
			const end = Math.min(duration, Math.max(openStart, Number(endMatch[1])));
			silences.push({ start: openStart, end });
			openStart = null;
		}
	}
	// A trailing silence can reach EOF without a silence_end line.
	if (openStart !== null) silences.push({ start: openStart, end: duration });
	return silences.sort((a, b) => a.start - b.start);
}

function segmentsFromSilences(
	silences: Silence[],
	duration: number,
	minDuration = MIN_SEGMENT_SECONDS
): Segment[] {
	const segments: Segment[] = [];
	let cursor = 0;
	for (const silence of silences) {
		const start = Math.max(0, Math.min(silence.start, duration));
		const end = Math.max(start, Math.min(silence.end, duration));
		if (start - cursor >= minDuration) segments.push({ start: cursor, end: start });
		cursor = Math.max(cursor, end);
	}
	if (duration - cursor >= minDuration) segments.push({ start: cursor, end: duration });
	return segments;
}

function padSegments(segments: Segment[], duration: number, pad = EDGE_PAD_SECONDS): Segment[] {
	return segments.map((segment, index) => {
		const prevEnd = index > 0 ? segments[index - 1].end : 0;
		const nextStart = index < segments.length - 1 ? segments[index + 1].start : duration;
		const start = Math.max(0, Math.max(segment.start - pad, (prevEnd + segment.start) / 2));
		const end = Math.min(duration, Math.min(segment.end + pad, (segment.end + nextStart) / 2));
		return { start, end: Math.max(start, end) };
	});
}

function detectSegments(
	input: string,
	silenceDb: number,
	silenceDur: number
): { ok: true; duration: number; segments: Segment[] } | { ok: false; error: string } {
	const filter = `silencedetect=noise=${silenceDb}dB:d=${silenceDur}`;
	const res = spawnSync(
		'ffmpeg',
		['-hide_banner', '-nostats', '-i', input, '-af', filter, '-f', 'null', '-'],
		{ encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
	);
	if (res.error) {
		const code = (res.error as NodeJS.ErrnoException).code;
		if (code === 'ENOENT') return { ok: false, error: 'ffmpeg is not installed (or not on PATH).' };
		return { ok: false, error: `could not start ffmpeg: ${res.error.message}` };
	}
	if (res.status !== 0) {
		const detail = (res.stderr ?? '').trim().split('\n').slice(-4).join('\n');
		return {
			ok: false,
			error: `ffmpeg failed to analyse the input (exit ${res.status})${detail ? `:\n${detail}` : ''}`
		};
	}
	const log = `${res.stderr ?? ''}\n${res.stdout ?? ''}`;
	const duration = parseDuration(log);
	if (duration === null) {
		return {
			ok: false,
			error:
				'could not read the audio duration from ffmpeg output. Is the input a valid audio file?'
		};
	}
	const silences = parseSilences(log, duration);
	const trimmed = segmentsFromSilences(silences, duration);
	return { ok: true, duration, segments: padSegments(trimmed, duration) };
}

function formatTime(seconds: number): string {
	const mins = Math.floor(seconds / 60);
	const secs = seconds - mins * 60;
	return `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
}

function displayPath(path: string): string {
	const rel = relative(process.cwd(), path);
	return rel && !rel.startsWith('..') ? rel : path;
}

function printPlan(
	scriptDisplay: string,
	inputDisplay: string,
	clipIds: string[],
	duration: number,
	segments: Segment[],
	silenceDb: number,
	silenceDur: number
): void {
	console.log(`Script: ${scriptDisplay} · expected clips: ${clipIds.length}`);
	console.log(
		`Input: ${inputDisplay} · duration ${duration.toFixed(2)}s · silence ≤ ${silenceDb}dB for ≥ ${silenceDur}s`
	);
	console.log(`Detected segments: ${segments.length}`);
	console.log('');
	const rows = Math.max(clipIds.length, segments.length);
	for (let i = 0; i < rows; i++) {
		const id = clipIds[i] ?? '(extra segment)';
		const segment = segments[i];
		const timing = segment
			? `${formatTime(segment.start)}–${formatTime(segment.end)} (${(segment.end - segment.start).toFixed(2)}s)`
			: '(missing)';
		console.log(`  ${String(i + 1).padStart(3)}  ${id.padEnd(32)}  ${timing}`);
	}
	if (clipIds.length > 0) console.log('');
}

function executeExport(
	input: string,
	outDir: string,
	clipIds: string[],
	segments: Segment[]
): { written: number; failed: { id: string; error: string }[] } {
	mkdirSync(outDir, { recursive: true });
	let written = 0;
	const failed: { id: string; error: string }[] = [];
	for (let i = 0; i < clipIds.length; i++) {
		const id = clipIds[i];
		const segment = segments[i];
		const target = join(outDir, `${id}.mp3`);
		const tmp = join(outDir, `.${id}.tmp-${process.pid}-${i}.mp3`);
		const duration = Math.max(0.01, segment.end - segment.start);
		const args = [
			'-hide_banner',
			'-loglevel',
			'error',
			'-y',
			'-i',
			input,
			'-ss',
			segment.start.toFixed(3),
			'-t',
			duration.toFixed(3),
			'-map_metadata',
			'-1',
			'-ac',
			'1',
			'-ar',
			'44100',
			'-af',
			LOUDNORM_FILTER,
			'-codec:a',
			'libmp3lame',
			'-b:a',
			'128k',
			tmp
		];
		const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
		if (res.error || res.status !== 0) {
			const detail = res.error
				? res.error.message
				: (res.stderr ?? '').trim().split('\n').slice(-3).join(' ');
			try {
				rmSync(tmp, { force: true });
			} catch {
				// ignore cleanup failure
			}
			failed.push({ id, error: detail || `ffmpeg exited with code ${res.status}` });
			console.error(
				`  [${i + 1}/${clipIds.length}] ${id} FAILED: ${detail || `exit ${res.status}`}`
			);
			continue;
		}
		let size = 0;
		try {
			size = statSync(tmp).size;
		} catch {
			size = 0;
		}
		if (size === 0) {
			try {
				rmSync(tmp, { force: true });
			} catch {
				// ignore cleanup failure
			}
			failed.push({ id, error: 'ffmpeg produced an empty file' });
			console.error(`  [${i + 1}/${clipIds.length}] ${id} FAILED: ffmpeg produced an empty file`);
			continue;
		}
		// linkSync publishes the finished file only if no earlier take exists.
		// This also protects against two imports running at the same time.
		try {
			linkSync(tmp, target);
		} catch (error) {
			failed.push({ id, error: error instanceof Error ? error.message : String(error) });
			continue;
		} finally {
			try {
				rmSync(tmp, { force: true });
			} catch (error) {
				console.warn(`Could not remove temporary file ${displayPath(tmp)}`, error);
			}
		}
		written++;
		console.log(
			`  [${i + 1}/${clipIds.length}] ${id} → ${displayPath(target)} (${(segment.end - segment.start).toFixed(2)}s, ${(size / 1024).toFixed(0)} KB) ok`
		);
	}
	return { written, failed };
}

async function main(): Promise<number> {
	let opts: Options;
	try {
		opts = parseArgs(process.argv.slice(2));
	} catch (err) {
		if (err instanceof CliError) {
			console.error(`Error: ${err.message}`);
			console.error('Run with --help for usage.');
			return 2;
		}
		throw err;
	}
	if (opts.help) {
		console.log(HELP);
		return 0;
	}

	const scriptPath = opts.script as string;
	const inputPath = opts.input as string;

	if (!existsSync(scriptPath)) {
		console.error(`Error: script not found: ${scriptPath}`);
		return 2;
	}
	if (!existsSync(inputPath)) {
		console.error(`Error: input audio file not found: ${inputPath}`);
		return 2;
	}

	let clipIds: string[];
	try {
		const markdown = readFileSync(scriptPath, 'utf8');
		clipIds = [...parseScript(markdown, scriptPath).keys()];
	} catch (err) {
		console.error(
			`Error: could not read script ${scriptPath}: ${err instanceof Error ? err.message : String(err)}`
		);
		return 2;
	}
	if (clipIds.length === 0) {
		console.error(`Error: no "## id" clips found in ${scriptPath}`);
		return 2;
	}

	const ffmpegCheck = isFfmpegAvailable();
	if (!ffmpegCheck.ok) {
		console.error(`Error: ${ffmpegCheck.error}`);
		return 1;
	}

	const detection = detectSegments(inputPath, opts.silenceDb, opts.silenceDur);
	if (!detection.ok) {
		console.error(`Error: ${detection.error}`);
		return 1;
	}

	printPlan(
		displayPath(scriptPath),
		displayPath(inputPath),
		clipIds,
		detection.duration,
		detection.segments,
		opts.silenceDb,
		opts.silenceDur
	);

	if (detection.segments.length !== clipIds.length) {
		console.error(
			`Error: detected ${detection.segments.length} segment(s) but the script has ${clipIds.length} clip(s).`
		);
		console.error(
			'Adjust your recording or the detection flags: pause 1-1.5s between clips (and <0.5s inside a clip), ' +
				'or try --silence-db -40 / --silence-dur 1.0. No files were written.'
		);
		return 1;
	}

	if (!opts.execute) {
		console.log(
			'Dry run: no files written. Re-run with --execute to export normalized mono 128k mp3s.'
		);
		return 0;
	}

	const existing = clipIds.filter((id) => existsSync(join(opts.out, `${id}.mp3`)));
	if (existing.length) {
		console.error(
			`Clips already exist: ${existing.join(', ')}. Use --out with a new folder to compare takes. No files were written.`
		);
		return 1;
	}
	console.log(`Exporting ${clipIds.length} clip(s) to ${displayPath(opts.out)} ...`);
	const { written, failed } = executeExport(inputPath, opts.out, clipIds, detection.segments);
	if (failed.length > 0) {
		console.error(`\n${failed.length} clip(s) failed:`);
		for (const failure of failed) console.error(`  ${failure.id}: ${failure.error}`);
		console.error(`${written} clip(s) were written successfully.`);
		return 1;
	}
	console.log(`\nDone: ${written} clip(s) written to ${displayPath(opts.out)}.`);
	console.log('Next steps:');
	console.log('  bun run scripts/check-guide-audio.ts');
	console.log('  bun run build:static');
	return 0;
}

const code = await main();
process.exitCode = code;
