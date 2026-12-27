import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Folder } from 'lucide-svelte';
import AppIcon from './AppIcon.svelte';
import { DESKTOP_APPS } from './desktopApps';

describe('AppIcon', () => {
	// A new app without a drawing would show an empty square on the taskbar.
	it.each([
		...DESKTOP_APPS.map((app) => app.id),
		'this-pc',
		'recycle',
		'folder',
		'file-text',
		'file-image'
	])('draws a picture for «%s»', (id) => {
		const screen = render(AppIcon, { id });
		const svg = screen.container.querySelector(`[data-app-icon="${id}"]`);
		expect(svg?.querySelector('path, rect, circle')).not.toBeNull();
	});

	it('falls back to the line icon for an unknown id', () => {
		const screen = render(AppIcon, { id: 'nope', fallback: Folder });
		expect(screen.container.querySelector('.lucide-folder')).not.toBeNull();
	});
});
