import { localize } from '$lib/i18n/ui';
import type { MacMenuItem } from '../macShell.svelte';

const STEPS = [1, 1.25, 1.5, 2];

/** View → zoom, the same three commands in Safari and Notes. */
export function zoomMenuItems(zoom: number, set: (zoom: number) => void): MacMenuItem[] {
	const at = STEPS.indexOf(zoom);
	return [
		{
			label: localize('Μεγέθυνση', 'Zoom In'),
			shortcut: '⌘+',
			disabled: at === STEPS.length - 1,
			run: () => set(STEPS[at + 1])
		},
		{
			label: localize('Σμίκρυνση', 'Zoom Out'),
			shortcut: '⌘−',
			disabled: at === 0,
			run: () => set(STEPS[at - 1])
		},
		{
			label: localize('Πραγματικό μέγεθος', 'Actual Size'),
			shortcut: '⌘0',
			disabled: at === 0,
			run: () => set(1)
		}
	];
}
