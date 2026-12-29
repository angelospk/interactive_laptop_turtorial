import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PracticeScreen from './PracticeScreen.svelte';

const props = (moduleId: string) => ({
	moduleId,
	moduleTitle: 'Ενότητα',
	label: 'Επόμενο μάθημα',
	title: 'Ένα μάθημα',
	done: 1,
	total: 3
});

describe('PracticeScreen follows the module platform', () => {
	it('shows a Windows window and taskbar for Windows modules', () => {
		const screen = render(PracticeScreen, props('module3'));
		const root = screen.container.querySelector('.screen')!;
		expect(root.getAttribute('data-device')).toBe('windows');
		expect(screen.container.querySelector('.taskbar')).not.toBeNull();
	});

	it('shows a phone frame (no Windows taskbar) for Android and iPhone', () => {
		for (const id of ['android', 'iphone']) {
			const screen = render(PracticeScreen, props(id));
			const root = screen.container.querySelector('.screen')!;
			expect(root.getAttribute('data-device')).toBe('phone');
			expect(screen.container.querySelector('.taskbar')).toBeNull();
			expect(screen.container.querySelector('.home-indicator')).not.toBeNull();
		}
	});

	it('shows a Mac window with traffic lights and a Dock', () => {
		const screen = render(PracticeScreen, props('mac'));
		const root = screen.container.querySelector('.screen')!;
		expect(root.getAttribute('data-device')).toBe('mac');
		expect(screen.container.querySelector('.traffic-lights')).not.toBeNull();
		expect(screen.container.querySelector('.dock')).not.toBeNull();
		expect(screen.container.querySelector('.taskbar')).toBeNull();
	});
});
