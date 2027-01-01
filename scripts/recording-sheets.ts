import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseScript, type Clip } from '../src/lib/guides/script';
import { recordingBatches } from '../src/lib/guides/recordingPlan';

export function recordingSheets() {
	const source = join(import.meta.dir, '..', 'docs', 'guides');
	const clips = new Map<string, Clip>();
	for (const file of readdirSync(source)
		.filter((name) => name.endsWith('.script.md'))
		.sort()) {
		for (const [id, clip] of parseScript(readFileSync(join(source, file), 'utf8'), file)) {
			if (clips.has(id)) throw new Error('Repeated clip ' + id);
			clips.set(id, clip);
		}
	}
	return recordingBatches(clips).map(({ name, lines }) => ({
		name,
		lines,
		markdown: lines.map(({ id, text }) => '## ' + id + '\n\n' + text + '\n').join('\n')
	}));
}
