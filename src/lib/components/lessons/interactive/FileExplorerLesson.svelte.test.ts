import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FileExplorerLesson from './FileExplorerLesson.svelte';

const lesson = (config: Record<string, unknown>) =>
	({ id: 'file-test', moduleId: 'module5', lessonType: 'file-explorer', config }) as never;

describe('FileExplorerLesson guidance', () => {
	it('marks the Documents folder for navigation', async () => {
		const screen = render(FileExplorerLesson, {
			lesson: lesson({ action: 'navigate' }),
			onComplete: vi.fn(),
			onBack: vi.fn()
		});
		await expect
			.element(screen.getByRole('button', { name: 'Έγγραφα', exact: true }))
			.toHaveAttribute('data-coach-action', 'doublePress');
	});

	it('moves the marker from selection to copy', async () => {
		const screen = render(FileExplorerLesson, {
			lesson: lesson({ action: 'copy', targetFile: 'Λίστα Ψώνια.txt' }),
			onComplete: vi.fn(),
			onBack: vi.fn()
		});
		await screen.getByText('Λίστα Ψώνια.txt').click();
		await expect
			.element(screen.getByRole('button', { name: 'Αντιγραφή' }))
			.toHaveAttribute('data-coach', 'Πατήστε «Αντιγραφή».');
	});
});

describe('File Explorer guided actions', () => {
	it.each([
		['select', ['Λίστα Ψώνια.txt']],
		['copy', ['Λίστα Ψώνια.txt', 'Αντιγραφή', 'Επικόλληση']],
		['cut', ['Λίστα Ψώνια.txt', 'Αποκοπή', 'Έγγραφα', 'Επικόλληση']],
		['drag-drop', ['Λίστα Ψώνια.txt', 'Έγγραφα']],
		['delete', ['Διακοπές.jpg', 'Διαγραφή']],
		['create-folder', ['Νέος Φάκελος', 'Όνομα νέου φακέλου', 'Δημιουργία']],
		['rename', ['Λίστα Ψώνια.txt', 'Μετονομασία', 'Νέο όνομα', 'Αποθήκευση']]
	] as const)('guides %s through completion', async (action, names) => {
		const onComplete = vi.fn();
		const screen = render(FileExplorerLesson, {
			lesson: lesson({ action, oldName: 'Λίστα Ψώνια.txt', newName: 'Εργασία' }),
			onComplete,
			onBack: vi.fn()
		});
		for (const name of names) {
			const typing = name === 'Όνομα νέου φακέλου' || name === 'Νέο όνομα';
			const target = screen.getByRole(typing ? 'textbox' : 'button', { name, exact: true });
			await expect.element(target).toHaveAttribute('data-coach');
			expect(document.querySelectorAll('[data-coach]')).toHaveLength(1);
			if (typing) await target.fill('Εργασία');
			else if (target.element().getAttribute('data-coach-action') === 'doublePress')
				await target.dblClick();
			else await target.click();
		}
		await expect.poll(() => onComplete.mock.calls.length, { timeout: 3000 }).toBe(1);
		expect(document.querySelector('[data-coach]')).toBeNull();
	});
});
