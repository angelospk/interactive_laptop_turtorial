import { COMMON_CLIPS, clipIdsFor, guides, hintClip } from './index';
import { WIZARD_CLIPS } from '../wizard/types';
import type { Clip } from './script';

// Each id corresponds to an actual help action. Contracts check both the
// Svelte controls and the source scripts, so the recording list cannot drift.
export const coachClips = [
	'common.coach.example',
	'common.coach.check',
	'common.coach.send',
	'common.coach.menu',
	'common.coach.address',
	'common.coach.phrase',
	'common.coach.sender',
	'common.coach.reply',
	'common.coach.recipient',
	'common.coach.enter',
	'common.coach.home'
];
export const idleIds = new Set<string>(COMMON_CLIPS.idle);
export const hintIds = new Set(
	Object.values(guides).flatMap((g) => g.steps.map((s) => hintClip(g, s)))
);
export const playedIds = new Set<string>([
	...Object.values(WIZARD_CLIPS),
	...coachClips,
	...Object.values(guides).flatMap(clipIdsFor)
]);

/** Start with the short shared prompts. Keep a guide together, in script order. */
export function recordingBatches(clips: Map<string, Clip>) {
	const missing = [...playedIds].filter((id) => !clips.get(id)?.caption.trim());
	if (missing.length) throw new Error('Missing recording text for ' + missing.join(', '));
	const batches: { name: string; lines: { id: string; text: string }[] }[] = [];
	const wizard = new Set<string>(Object.values(WIZARD_CLIPS));
	const coach = new Set(coachClips);
	const group = (id: string) =>
		wizard.has(id) ? 'wizard' : coach.has(id) ? 'coach' : id.split('.')[0];
	for (const section of [
		'wizard',
		'coach',
		'common',
		...Object.keys(guides).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
	]) {
		let length = 0;
		let part = 0;
		const lines = [...clips].filter(([id]) => playedIds.has(id) && group(id) === section);
		for (const [id, clip] of lines) {
			if (!part || batches.at(-1)!.lines.length >= 10 || length + clip.caption.length > 1350) {
				batches.push({
					name: `${String(batches.length + 1).padStart(2, '0')}-${section}-${++part}`,
					lines: []
				});
				length = 0;
			}
			batches.at(-1)!.lines.push({ id, text: clip.caption });
			length += clip.caption.length;
		}
	}
	return batches;
}
