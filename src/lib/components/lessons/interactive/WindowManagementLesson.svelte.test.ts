import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import WindowManagementLesson from './WindowManagementLesson.svelte';

function start(action: string) {
	const onComplete = vi.fn();
	const screen = render(WindowManagementLesson, {
		lesson: {
			id: 'window-test',
			moduleId: 'module5',
			lessonType: 'window-management',
			config: { action }
		} as never,
		onComplete,
		onBack: vi.fn()
	});
	return { screen, onComplete };
}

describe('WindowManagementLesson guidance', () => {
	it.each([
		['open', 'Άνοιγμα Σημειωματάριου'],
		['restore', 'Επαναφορά Σημειωματάριου'],
		['close', 'Κλείσιμο'],
		['minimize', 'Ελαχιστοποίηση'],
		['maximize', 'Μεγιστοποίηση']
	])('starts %s with a working control', async (action, name) => {
		const { screen, onComplete } = start(action);
		const button = screen.getByRole('button', { name, exact: true });
		await expect.element(button).toHaveAttribute('data-coach');
		await button.click();
		await expect.poll(() => onComplete.mock.calls.length, { timeout: 3000 }).toBe(1);
		expect(document.querySelector('[data-coach]')).toBeNull();
	});

	it('moves from Quick Settings to the volume control', async () => {
		const { screen, onComplete } = start('quick-settings');
		const tray = screen.getByRole('button', { name: 'Γρήγορες Ρυθμίσεις' });
		await expect.element(tray).toHaveAttribute('data-coach');
		await tray.click();
		const slider = screen.getByRole('slider', { name: 'Ένταση ήχου' });
		await expect.element(slider).toHaveAttribute('data-coach-action', 'drag');
		await expect.element(slider).toHaveAttribute('data-coach', 'Ρυθμίστε την ένταση στο 50%.');
		const input = slider.element() as HTMLInputElement;
		input.value = '50';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		await expect.poll(() => onComplete.mock.calls.length, { timeout: 3000 }).toBe(1);
	});
});
