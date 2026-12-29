// Guide audio pipeline: inspect the `## id` clips in docs/guides/*.script.md and,
// only with --generate --execute and ELEVENLABS_API_KEY, synthesize missing mp3s.
// Usage and exact commands: docs/guides/audio-workflow.md
// Never logs the API key. Dry-run is the default for --generate.
import { createHash } from 'node:crypto';
import {
	closeSync,
	existsSync,
	mkdirSync,
	openSync,
	readFileSync,
	readSync,
	readdirSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { guides, clipIdsFor, hintClip, COMMON_CLIPS } from '../src/lib/guides/index.js';
import { parseScript } from '../src/lib/guides/script.js';

const ROOT = join(import.meta.dir, '..');
const AUDIO_DIR = join(ROOT, 'static/audio/guides');
const SCRIPT_DIR = join(ROOT, 'docs/guides');
const MANIFEST_PATH = join(AUDIO_DIR, 'manifest.json');

const DEFAULT_MODEL_ID = 'eleven_v4';
const DEFAULT_OUTPUT_FORMAT = 'mp3_44100_128';
const DEFAULT_CONCURRENCY = 2;
const DEFAULT_RETRIES = 3;
const API_BASE = 'https://api.elevenlabs.io/v1';

const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

const hintIds = new Set(
	Object.values(guides).flatMap((guide) => guide.steps.map((step) => hintClip(guide, step)))
);
const idleIds = new Set<string>(COMMON_CLIPS.idle);
const optionalIds = new Set([...hintIds, ...idleIds]);
const playedIds = new Set(
	[...new Set(Object.values(guides).flatMap(clipIdsFor))].filter((id) => !optionalIds.has(id))
);

interface ScriptClip {
	id: string;
	script: string;
	text: string;
	caption: string;
	textSha256: string;
	captionSha256: string;
	chars: number;
	captionChars: number;
	played: boolean;
	optional: boolean;
	hint: boolean;
	idle: boolean;
	filename: string;
}

interface AudioState {
	status: 'ok' | 'missing' | 'empty' | 'invalid';
	size: number;
	valid: boolean;
}

interface ManifestEntry {
	file: string;
	textSha256: string;
	captionSha256: string;
	chars: number;
	captionChars: number;
	generatedAt?: string;
	modelId?: string;
	voiceId?: string;
}

interface Manifest {
	version: 1;
	updatedAt: string;
	modelId?: string;
	voiceId?: string;
	outputFormat?: string;
	clips: Record<string, ManifestEntry>;
}

interface CatalogClip extends ScriptClip {
	audio: AudioState;
	outdated: boolean | null;
}

const scriptFiles = readdirSync(SCRIPT_DIR)
	.filter((file) => file.endsWith('.script.md'))
	.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

const sourceClips = new Map<string, ScriptClip>();
for (const file of scriptFiles) {
	const markdown = readFileSync(join(SCRIPT_DIR, file), 'utf8');
	const source = `docs/guides/${file}`;
	for (const [id, clip] of parseScript(markdown, source)) {
		if (sourceClips.has(id)) {
			throw new Error(`${source}: clip «${id}» is also defined in ${sourceClips.get(id)?.script}`);
		}
		sourceClips.set(id, {
			id,
			script: source,
			text: clip.text,
			caption: clip.caption,
			textSha256: sha256(clip.text),
			captionSha256: sha256(clip.caption),
			chars: clip.text.length,
			captionChars: clip.caption.length,
			played: playedIds.has(id),
			optional: optionalIds.has(id),
			hint: hintIds.has(id),
			idle: idleIds.has(id),
			filename: `${id}.mp3`
		});
	}
}

function readHead(path: string, bytes = 4096): Buffer {
	const fd = openSync(path, 'r');
	try {
		const buffer = Buffer.alloc(bytes);
		const read = readSync(fd, buffer, 0, bytes, 0);
		return buffer.subarray(0, read);
	} finally {
		closeSync(fd);
	}
}

/** A real mp3 starts with an ID3 tag or an MPEG audio frame, never HTML or silence. */
function isValidMp3(buffer: Buffer): boolean {
	if (buffer.length < 128) return false;
	if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) return true;
	const limit = Math.min(buffer.length - 1, 2048);
	for (let i = 0; i < limit; i++) {
		if (buffer[i] === 0xff && (buffer[i + 1] & 0xe0) === 0xe0) {
			const version = (buffer[i + 1] >> 3) & 0x03;
			const layer = (buffer[i + 1] >> 1) & 0x03;
			if (version !== 1 && layer !== 0) return true;
		}
	}
	return false;
}

function inspectAudio(id: string): AudioState {
	const path = join(AUDIO_DIR, `${id}.mp3`);
	if (!existsSync(path)) return { status: 'missing', size: 0, valid: false };
	const size = statSync(path).size;
	if (size === 0) return { status: 'empty', size, valid: false };
	const valid = isValidMp3(readHead(path));
	return { status: valid ? 'ok' : 'invalid', size, valid };
}

function readManifest(): { manifest: Manifest | null; error?: string } {
	if (!existsSync(MANIFEST_PATH)) return { manifest: null };
	try {
		const parsed = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
		if (!parsed || typeof parsed !== 'object' || typeof parsed.clips !== 'object') {
			return { manifest: null, error: 'manifest.json has an unexpected shape' };
		}
		return { manifest: parsed };
	} catch (err) {
		return { manifest: null, error: err instanceof Error ? err.message : String(err) };
	}
}

function writeAtomic(target: string, data: Buffer | string): void {
	mkdirSync(dirname(target), { recursive: true });
	const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	try {
		writeFileSync(tmp, data);
		renameSync(tmp, target);
	} catch (err) {
		try {
			rmSync(tmp, { force: true });
		} catch {
			// ignore cleanup failure
		}
		throw err;
	}
}

const { manifest, error: manifestError } = readManifest();

function buildCatalog(): CatalogClip[] {
	return [...sourceClips.values()].map((clip) => {
		const audio = inspectAudio(clip.id);
		const entry = manifest?.clips[clip.id];
		const outdated = entry ? entry.textSha256 !== clip.textSha256 : null;
		return { ...clip, audio, outdated };
	});
}

function catalogOutdated(manifestData: Manifest | null, clips: CatalogClip[]): number {
	if (!manifestData) return 0;
	return clips.filter((clip) => clip.audio.valid && clip.outdated === true).length;
}

interface Options {
	list: boolean;
	missing: boolean;
	json: boolean;
	hash: boolean;
	clip?: string;
	out?: string;
	generate: boolean;
	dryRunFlag: boolean;
	execute: boolean;
	writeManifest: boolean;
	force: boolean;
	includeOptional: boolean;
	voiceId?: string;
	modelId?: string;
	outputFormat?: string;
	concurrency: number;
	retries: number;
	help: boolean;
}

class CliError extends Error {}

function parseArgs(argv: string[]): Options {
	const opts: Options = {
		list: false,
		missing: false,
		json: false,
		hash: false,
		generate: false,
		dryRunFlag: false,
		execute: false,
		writeManifest: false,
		force: false,
		includeOptional: false,
		concurrency: DEFAULT_CONCURRENCY,
		retries: DEFAULT_RETRIES,
		help: false
	};
	const valueFlags = new Set([
		'--clip',
		'--out',
		'--voice-id',
		'--model-id',
		'--output-format',
		'--concurrency',
		'--retries'
	]);
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (valueFlags.has(arg)) {
			const value = argv[++i];
			if (value === undefined || value.startsWith('--')) {
				throw new CliError(`${arg} needs a value`);
			}
			switch (arg) {
				case '--clip':
					opts.clip = value;
					break;
				case '--out':
					opts.out = value;
					break;
				case '--voice-id':
					opts.voiceId = value;
					break;
				case '--model-id':
					opts.modelId = value;
					break;
				case '--output-format':
					opts.outputFormat = value;
					break;
				case '--concurrency': {
					const n = Number(value);
					if (!Number.isInteger(n) || n < 1 || n > 8) {
						throw new CliError('--concurrency must be an integer from 1 to 8');
					}
					opts.concurrency = n;
					break;
				}
				case '--retries': {
					const n = Number(value);
					if (!Number.isInteger(n) || n < 0 || n > 10) {
						throw new CliError('--retries must be an integer from 0 to 10');
					}
					opts.retries = n;
					break;
				}
			}
			continue;
		}
		switch (arg) {
			case '--list':
				opts.list = true;
				break;
			case '--missing':
				opts.missing = true;
				break;
			case '--json':
				opts.json = true;
				break;
			case '--hash':
				opts.hash = true;
				break;
			case '--generate':
				opts.generate = true;
				break;
			case '--dry-run':
				opts.dryRunFlag = true;
				break;
			case '--execute':
				opts.execute = true;
				break;
			case '--write-manifest':
				opts.writeManifest = true;
				break;
			case '--force':
				opts.force = true;
				break;
			case '--include-optional':
				opts.includeOptional = true;
				break;
			case '--help':
			case '-h':
				opts.help = true;
				break;
			default:
				throw new CliError(`Unknown option: ${arg}`);
		}
	}
	if (opts.execute && !opts.generate) throw new CliError('--execute only works with --generate');
	if (opts.dryRunFlag && opts.execute)
		throw new CliError('--dry-run and --execute cannot be combined');
	if (opts.generate && (opts.list || opts.json || opts.hash)) {
		throw new CliError('--generate cannot be combined with --list, --json or --hash');
	}
	if (opts.force && !opts.generate) throw new CliError('--force only works with --generate');
	if (opts.includeOptional && !opts.generate) {
		throw new CliError('--include-optional only works with --generate');
	}
	return opts;
}

const HELP = `Guide audio pipeline (docs/guides/audio-workflow.md)

Inspect:
  bun run scripts/generate-guide-audio.ts --list [--json] [--out <file>]
  bun run scripts/generate-guide-audio.ts --missing [--json] [--out <file>]
  bun run scripts/generate-guide-audio.ts --clip <id> [--json]
  bun run scripts/generate-guide-audio.ts --hash [--missing]

Generate (dry-run is the default; --execute actually calls ElevenLabs TTS):
  acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --generate --execute [--missing]
  acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --clip <id> --generate --execute --force

Flags:
  --clip <id>            exact "## id" from docs/guides/*.script.md
  --missing              only clips the guide plays that lack a valid mp3
  --json                 machine-readable output (text with tags, caption, sha256, filename)
  --hash                 lines of "<sha256>  <chars>  <id>" to detect changed scripts
  --out <file>           also write the output to a file
  --generate             select clips to synthesize (played clips; only missing unless --force)
  --include-optional     with --generate: also select hint/idle clips (not played today)
  --force                with --generate: regenerate even if a valid mp3 exists
  --dry-run              default for --generate; print the plan, spend no credits
  --execute              with --generate: perform the ElevenLabs TTS requests (needs API key)
  --voice-id <id>        voice id (or env ELEVENLABS_VOICE_ID); required with --execute
  --model-id <id>        default ${DEFAULT_MODEL_ID} (or env ELEVENLABS_MODEL_ID; confirm in ElevenLabs UI)
  --output-format <fmt>  default ${DEFAULT_OUTPUT_FORMAT} (or env ELEVENLABS_OUTPUT_FORMAT)
  --concurrency <1-8>    default ${DEFAULT_CONCURRENCY}
  --retries <0-10>       default ${DEFAULT_RETRIES}
  --write-manifest       baseline static/audio/guides/manifest.json for existing valid mp3s
  --help                 this text
`;

function clipJson(clip: CatalogClip, manifestData: Manifest | null) {
	return {
		id: clip.id,
		script: clip.script,
		filename: clip.filename,
		path: `static/audio/guides/${clip.filename}`,
		text: clip.text,
		caption: clip.caption,
		textSha256: clip.textSha256,
		captionSha256: clip.captionSha256,
		chars: clip.chars,
		captionChars: clip.captionChars,
		played: clip.played,
		optional: clip.optional,
		hint: clip.hint,
		idle: clip.idle,
		audio: {
			status: clip.audio.status,
			size: clip.audio.size,
			valid: clip.audio.valid
		},
		outdated: manifestData?.clips[clip.id] ? clip.outdated : null
	};
}

function flagsFor(clip: CatalogClip): string {
	if (!clip.optional) return 'played';
	return clip.hint ? 'optional,hint' : clip.idle ? 'optional,idle' : 'optional';
}

function audioLabel(clip: CatalogClip): string {
	if (clip.audio.status !== 'ok') return clip.audio.status;
	return clip.outdated === true ? 'outdated' : 'ok';
}

function summarize(clips: CatalogClip[], manifestData: Manifest | null): string {
	const played = clips.filter((clip) => clip.played);
	const missingPlayed = played.filter((clip) => !clip.audio.valid);
	const optional = clips.filter((clip) => clip.optional);
	const outdated = catalogOutdated(manifestData, clips);
	const unverified =
		manifestData === null
			? 0
			: played.filter((clip) => clip.audio.valid && !manifestData.clips[clip.id]).length;
	const lines = [
		`Scripts: ${scriptFiles.length} · clips: ${clips.length} · played: ${played.length} · optional (hint/idle): ${optional.length}`,
		`Played with valid mp3: ${played.length - missingPlayed.length}/${played.length} · missing/invalid: ${missingPlayed.length}`,
		`Manifest: ${manifestData ? `present (${Object.keys(manifestData.clips).length} entries)` : 'absent (out-of-date detection needs --write-manifest or --generate)'}${
			outdated ? ` · outdated: ${outdated}` : ''
		}${unverified ? ` · unverified: ${unverified}` : ''}`
	];
	if (manifestError) lines.push(`Manifest warning: ${manifestError}`);
	return lines.join('\n');
}

function writeManifestFile(data: Manifest): void {
	writeAtomic(MANIFEST_PATH, `${JSON.stringify(data, null, 2)}\n`);
}

function baselineManifest(clips: CatalogClip[]): { written: number } {
	const previous = manifest;
	const entries: Record<string, ManifestEntry> = {};
	const now = new Date().toISOString();
	for (const clip of clips) {
		if (!clip.audio.valid) continue;
		entries[clip.id] = {
			file: clip.filename,
			textSha256: clip.textSha256,
			captionSha256: clip.captionSha256,
			chars: clip.chars,
			captionChars: clip.captionChars,
			generatedAt: previous?.clips[clip.id]?.generatedAt ?? now
		};
	}
	const data: Manifest = {
		version: 1,
		updatedAt: now,
		modelId: previous?.modelId,
		voiceId: previous?.voiceId,
		outputFormat: previous?.outputFormat,
		clips: entries
	};
	writeManifestFile(data);
	return { written: Object.keys(entries).length };
}

function mergeManifest(
	previous: Manifest | null,
	generated: { clip: CatalogClip; generatedAt: string; modelId: string; voiceId: string }[],
	outputFormat: string
): void {
	const now = new Date().toISOString();
	const entries: Record<string, ManifestEntry> = {};
	for (const [id, entry] of Object.entries(previous?.clips ?? {})) {
		if (sourceClips.has(id)) entries[id] = entry;
	}
	let modelId = previous?.modelId;
	let voiceId = previous?.voiceId;
	for (const item of generated) {
		entries[item.clip.id] = {
			file: item.clip.filename,
			textSha256: item.clip.textSha256,
			captionSha256: item.clip.captionSha256,
			chars: item.clip.chars,
			captionChars: item.clip.captionChars,
			generatedAt: item.generatedAt,
			modelId: item.modelId,
			voiceId: item.voiceId
		};
		modelId = item.modelId;
		voiceId = item.voiceId;
	}
	writeManifestFile({
		version: 1,
		updatedAt: now,
		modelId,
		voiceId,
		outputFormat,
		clips: entries
	});
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function retryDelay(attempt: number, retryAfter: string | null): number {
	if (retryAfter) {
		const seconds = Number(retryAfter);
		if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, 30_000);
		const date = Date.parse(retryAfter);
		if (!Number.isNaN(date)) return Math.min(Math.max(date - Date.now(), 0), 30_000);
	}
	return Math.min(1000 * 2 ** (attempt - 1), 15_000);
}

interface RuntimeConfig {
	apiKey: string;
	voiceId: string;
	modelId: string;
	outputFormat: string;
	concurrency: number;
	retries: number;
}

async function synthesizeClip(
	clip: CatalogClip,
	cfg: RuntimeConfig
): Promise<{ ok: true } | { ok: false; error: string }> {
	const url = `${API_BASE}/text-to-speech/${encodeURIComponent(cfg.voiceId)}?output_format=${encodeURIComponent(cfg.outputFormat)}`;
	const body = JSON.stringify({
		text: clip.text,
		model_id: cfg.modelId,
		voice_settings: { stability: 0.5, similarity_boost: 0.75 }
	});
	let lastError = 'unknown error';
	for (let attempt = 0; attempt <= cfg.retries; attempt++) {
		let retryAfter: string | null = null;
		try {
			const res = await fetch(url, {
				method: 'POST',
				headers: {
					'xi-api-key': cfg.apiKey,
					'Content-Type': 'application/json',
					Accept: 'audio/mpeg'
				},
				body
			});
			if (res.ok) {
				const audio = Buffer.from(await res.arrayBuffer());
				if (!isValidMp3(audio)) {
					return {
						ok: false,
						error: `response is not a valid mp3 (${audio.length} bytes, magic bytes rejected)`
					};
				}
				writeAtomic(join(AUDIO_DIR, clip.filename), audio);
				return { ok: true };
			}
			retryAfter = res.headers.get('retry-after');
			const detail = (await res.text()).slice(0, 300).replace(/\s+/g, ' ').trim();
			lastError = `HTTP ${res.status}${detail ? `: ${detail}` : ''}`;
			if (res.status !== 429 && res.status < 500) return { ok: false, error: lastError };
		} catch (err) {
			lastError = err instanceof Error ? err.message : String(err);
		}
		if (attempt < cfg.retries) await sleep(retryDelay(attempt + 1, retryAfter));
	}
	return { ok: false, error: lastError };
}

async function runPool<T>(
	items: T[],
	limit: number,
	worker: (item: T, index: number) => Promise<void>
): Promise<void> {
	let next = 0;
	const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (true) {
			const index = next++;
			if (index >= items.length) return;
			await worker(items[index], index);
		}
	});
	await Promise.all(workers);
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

	const catalog = buildCatalog();
	const byId = new Map(catalog.map((clip) => [clip.id, clip]));

	const unscriptedPlayed = [...playedIds].filter((id) => !sourceClips.has(id));
	if (unscriptedPlayed.length) {
		console.error(`Error: played clips without a script entry: ${unscriptedPlayed.join(', ')}`);
		return 2;
	}

	if (opts.writeManifest && !opts.generate) {
		if (opts.dryRunFlag) {
			const count = catalog.filter((clip) => clip.audio.valid).length;
			console.log(
				`Dry run: would write ${relative(ROOT, MANIFEST_PATH)} for ${count} valid existing mp3(s).`
			);
			return 0;
		}
		const { written } = baselineManifest(catalog);
		console.log(`Wrote ${relative(ROOT, MANIFEST_PATH)} with ${written} valid existing clip(s).`);
		console.log(
			'Note: this records the current script hash for those files; only baseline after confirming they match the current text.'
		);
		return 0;
	}

	if (opts.generate) {
		let targets: CatalogClip[];
		if (opts.clip !== undefined) {
			const clip = byId.get(opts.clip);
			if (!clip) {
				console.error(`Error: unknown clip id «${opts.clip}» (not found in any script heading).`);
				return 2;
			}
			targets = [clip];
		} else if (opts.missing) {
			targets = catalog.filter((clip) => clip.played && !clip.audio.valid);
		} else if (opts.includeOptional) {
			targets = catalog;
		} else {
			targets = catalog.filter((clip) => clip.played);
		}

		let skipped = 0;
		if (!opts.force) {
			const remaining: CatalogClip[] = [];
			for (const clip of targets) {
				if (clip.audio.valid) {
					skipped++;
				} else {
					remaining.push(clip);
				}
			}
			targets = remaining;
		}

		const apiKey = process.env.ELEVENLABS_API_KEY ?? '';
		const voiceId = opts.voiceId ?? process.env.ELEVENLABS_VOICE_ID ?? '';
		const modelId = opts.modelId ?? process.env.ELEVENLABS_MODEL_ID ?? DEFAULT_MODEL_ID;
		const outputFormat =
			opts.outputFormat ?? process.env.ELEVENLABS_OUTPUT_FORMAT ?? DEFAULT_OUTPUT_FORMAT;
		const realRun = opts.execute && !opts.dryRunFlag;

		if (targets.length === 0) {
			console.log(
				`Nothing to generate: ${skipped} existing valid clip(s) skipped (use --force to regenerate).`
			);
			if (skipped > 0 && opts.dryRunFlag) {
				console.log('Hint: single clip -> --clip <id> --generate --execute --force');
			}
			return 0;
		}

		const totalChars = targets.reduce((sum, clip) => sum + clip.chars, 0);
		console.log(
			`${realRun ? 'Generating' : 'Dry run (no requests, no credits):'} ${targets.length} clip(s), ${totalChars} prompt chars` +
				`${skipped ? ` · ${skipped} existing skipped` : ''}`
		);
		console.log(
			`Endpoint: POST ${API_BASE}/text-to-speech/{voice_id}?output_format=${outputFormat}`
		);
		console.log(
			`Headers: xi-api-key: $ELEVENLABS_API_KEY (${apiKey ? 'set' : 'unset'}), Content-Type: application/json`
		);
		console.log(
			`Body: { text, model_id: "${modelId}", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }`
		);
		console.log(
			`Voice: ${voiceId || '(not set: pass --voice-id or ELEVENLABS_VOICE_ID)'} · concurrency ${opts.concurrency} · retries ${opts.retries}`
		);

		if (!realRun) {
			for (const [index, clip] of targets.entries()) {
				console.log(
					`  [${index + 1}/${targets.length}] ${clip.id} → static/audio/guides/${clip.filename} (${clip.chars} prompt chars, caption ${clip.captionChars}, sha256 ${clip.textSha256.slice(0, 12)}…)`
				);
			}
			console.log(
				'No files written. To call ElevenLabs, add --execute and set ELEVENLABS_API_KEY (and --voice-id / ELEVENLABS_VOICE_ID).'
			);
			return 0;
		}

		if (!apiKey) {
			console.error(
				'Error: ELEVENLABS_API_KEY is not set. Use: acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts ...'
			);
			return 2;
		}
		if (!voiceId) {
			console.error(
				'Error: voice id is not set. Pass --voice-id <id> or set ELEVENLABS_VOICE_ID (choose the voice in the ElevenLabs UI and confirm it speaks Greek).'
			);
			return 2;
		}

		const cfg: RuntimeConfig = {
			apiKey,
			voiceId,
			modelId,
			outputFormat,
			concurrency: opts.concurrency,
			retries: opts.retries
		};
		const generated: {
			clip: CatalogClip;
			generatedAt: string;
			modelId: string;
			voiceId: string;
		}[] = [];
		const failures: { id: string; error: string }[] = [];
		let done = 0;
		await runPool(targets, cfg.concurrency, async (clip) => {
			const result = await synthesizeClip(clip, cfg);
			done++;
			if (result.ok) {
				generated.push({
					clip,
					generatedAt: new Date().toISOString(),
					modelId,
					voiceId
				});
				console.log(
					`  [${done}/${targets.length}] ${clip.id} → static/audio/guides/${clip.filename} (${clip.chars} chars) ok`
				);
			} else {
				failures.push({ id: clip.id, error: result.error });
				console.error(`  [${done}/${targets.length}] ${clip.id} FAILED: ${result.error}`);
			}
		});

		if (generated.length > 0 || opts.writeManifest) {
			mergeManifest(
				manifest,
				generated.map((item) => ({
					clip: item.clip,
					generatedAt: item.generatedAt,
					modelId: item.modelId,
					voiceId: item.voiceId
				})),
				outputFormat
			);
			console.log(
				`Updated ${relative(ROOT, MANIFEST_PATH)}: ${generated.length} new clip(s), ${failures.length} failed.`
			);
		}
		if (failures.length) {
			console.error(`\n${failures.length} clip(s) failed:`);
			for (const failure of failures) console.error(`  ${failure.id}: ${failure.error}`);
			return 1;
		}
		return 0;
	}

	// Read-only modes: --clip, --hash, --json, --missing, default summary.
	let selected: CatalogClip[];
	if (opts.clip !== undefined) {
		const clip = byId.get(opts.clip);
		if (!clip) {
			console.error(`Error: unknown clip id «${opts.clip}» (not found in any script heading).`);
			return 2;
		}
		selected = [clip];
	} else if (opts.missing) {
		selected = catalog.filter((clip) => clip.played && !clip.audio.valid);
	} else {
		selected = catalog;
	}

	let output = '';
	if (opts.json) {
		const payload = {
			generatedAt: new Date().toISOString(),
			audioDir: 'static/audio/guides',
			manifest: manifest
				? {
						present: true,
						entries: Object.keys(manifest.clips).length,
						updatedAt: manifest.updatedAt
					}
				: { present: false },
			counts: {
				clips: catalog.length,
				played: catalog.filter((clip) => clip.played).length,
				optional: catalog.filter((clip) => clip.optional).length,
				hint: catalog.filter((clip) => clip.hint).length,
				idle: catalog.filter((clip) => clip.idle).length,
				selected: selected.length,
				missingPlayed: catalog.filter((clip) => clip.played && !clip.audio.valid).length,
				outdated: catalogOutdated(manifest, catalog)
			},
			clips: selected.map((clip) => clipJson(clip, manifest))
		};
		output = `${JSON.stringify(payload, null, 2)}\n`;
	} else if (opts.hash) {
		output = `${selected.map((clip) => `${clip.textSha256}  ${clip.chars}  ${clip.id}`).join('\n')}\n`;
	} else if (opts.clip !== undefined) {
		const clip = selected[0];
		output = [
			`id: ${clip.id}`,
			`script: ${clip.script}`,
			`file: static/audio/guides/${clip.filename}`,
			`status: ${flagsFor(clip)} · audio ${audioLabel(clip)} · ${clip.chars} prompt chars (caption ${clip.captionChars})`,
			`textSha256: ${clip.textSha256}`,
			'--- prompt (paste as-is into ElevenLabs; audio tags included) ---',
			clip.text,
			'--- caption (shown on screen; tags stripped) ---',
			clip.caption,
			''
		].join('\n');
	} else if (opts.missing) {
		const lines = selected.map(
			(clip) =>
				`static/audio/guides/${clip.filename}  (${clip.audio.status}, ${clip.chars} prompt chars, ${clip.captionChars} caption chars)`
		);
		output = `${summarize(catalog, manifest)}\n`;
		if (lines.length === 0) {
			output += '\nNothing missing: every played clip has a valid mp3.\n';
		} else {
			output += `\nPlayed clips lacking a valid mp3 (${lines.length}):\n${lines.join('\n')}\n`;
		}
	} else {
		const lines = selected.map(
			(clip) =>
				`${clip.id.padEnd(34)} ${String(clip.chars).padStart(4)} chars  ${flagsFor(clip).padEnd(14)} ${audioLabel(clip).padEnd(8)} ${clip.script}`
		);
		output = `${summarize(catalog, manifest)}\n\n${lines.join('\n')}\n`;
	}

	process.stdout.write(output);
	if (opts.out) {
		const target = resolve(process.cwd(), opts.out);
		writeAtomic(target, output);
		console.log(`\nWrote ${relative(process.cwd(), target) || target}`);
	}
	return 0;
}

const code = await main();
// Setting exitCode instead of process.exit() lets a large piped --json drain fully.
process.exitCode = code;
