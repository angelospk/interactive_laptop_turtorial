import script from '../../../docs/guides/common.script.md?raw';
import { parseScript } from '$lib/guides/script';

// Keep short help captions in the lesson bundle so even a first tap offline has words.
export const helpClips = parseScript(script, 'common.script.md');

export function guideMuted(): boolean {
	try {
		return localStorage.getItem('guide-muted') === '1';
	} catch {
		return false;
	}
}
