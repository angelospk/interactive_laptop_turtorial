import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import FileExplorerApp from './FileExplorerApp.svelte';
import '../../../routes/layout.css';

/**
 * File tiles only reacted to the mouse, so a keyboard learner could never
 * finish "select a file" or open a folder in the file-management lessons.
 */
describe('FileExplorerApp keyboard', () => {
	it('selects a file with Enter', async () => {
		const onAction = vi.fn();
		const screen = render(FileExplorerApp, { onAction });
		const tile = screen.getByRole('button', { name: /Λίστα Ψώνια\.txt/ });
		(tile.element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		expect(onAction).toHaveBeenCalledTimes(1);
		expect(onAction).toHaveBeenCalledWith('select-file', { id: '3' });
	});

	it('selects a folder with Space without opening it', async () => {
		const onAction = vi.fn();
		const screen = render(FileExplorerApp, { onAction });
		(screen.getByRole('button', { name: /^Έγγραφα/ }).element() as HTMLElement).focus();
		await userEvent.keyboard(' ');
		expect(onAction).toHaveBeenCalledWith('select-file', { id: '1' });
		await expect.element(screen.getByText('Συνταγή Κέικ.txt')).not.toBeInTheDocument();
	});

	it('opens a folder with Enter', async () => {
		const screen = render(FileExplorerApp, { onAction: vi.fn() });
		(screen.getByRole('button', { name: /^Έγγραφα/ }).element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		await expect.element(screen.getByText('Συνταγή Κέικ.txt')).toBeVisible();
	});
});

describe('FileExplorerApp files and folders', () => {
	const mount = (initialFiles?: unknown[]) => {
		const onAction = vi.fn();
		const screen = render(FileExplorerApp, { onAction, initialFiles } as never);
		return { screen, onAction };
	};
	const NESTED = [
		{ id: 'a', name: 'Εργασία', type: 'folder', parentId: 'root' },
		{ id: 'b', name: 'Τιμολόγια', type: 'folder', parentId: 'a' },
		{ id: 'c', name: 'Μάιος.txt', type: 'text', parentId: 'b' }
	];

	it('double click opens a file, and closing it returns to the folder', async () => {
		const { screen } = mount();
		await screen.getByRole('button', { name: /Λίστα Ψώνια/ }).dblClick();
		await expect.element(screen.getByRole('dialog')).toHaveTextContent('Ντομάτες');
		await screen.getByRole('button', { name: 'Κλείσιμο αρχείου' }).click();
		await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('shows the whole path, and Back returns to the previous folder', async () => {
		const { screen } = mount(NESTED);
		await screen.getByRole('button', { name: 'Εργασία', exact: true }).dblClick();
		await screen.getByRole('button', { name: 'Τιμολόγια', exact: true }).dblClick();
		const path = screen.getByRole('navigation', { name: 'Διαδρομή φακέλου' });
		await expect.element(path).toHaveTextContent(/Υπολογιστής\s*Εργασία\s*Τιμολόγια/);
		await path.getByRole('button', { name: 'Υπολογιστής' }).click();
		await screen.getByRole('button', { name: 'Πίσω', exact: true }).click();
		await expect.element(screen.getByText('Μάιος.txt')).toBeVisible();
	});

	it('the list view tells the type of each item', async () => {
		const { screen } = mount();
		await screen.getByRole('button', { name: 'Προβολή σε λίστα' }).click();
		await expect
			.element(screen.getByRole('button', { name: /Λίστα Ψώνια.*Έγγραφο κειμένου/ }))
			.toBeVisible();
	});

	it('copies and pastes with the keyboard', async () => {
		const { screen, onAction } = mount();
		(screen.getByRole('button', { name: /Λίστα Ψώνια/ }).element() as HTMLElement).focus();
		await userEvent.keyboard(' {Control>}cv{/Control}');
		expect(onAction).toHaveBeenLastCalledWith('paste-copy', { name: 'Λίστα Ψώνια.txt' });
		await expect.element(screen.getByText('Λίστα Ψώνια.txt (Αντίγραφο)')).toBeVisible();
	});

	const drop = (from: Element, to: Element) => {
		const dataTransfer = new DataTransfer();
		from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer }));
		to.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
	};

	it('reports a move only when the file reached another folder', async () => {
		const { screen, onAction } = mount();
		const file = screen.getByRole('button', { name: /Λίστα Ψώνια/ }).element();
		drop(file, document.querySelector('[data-guide="explorer-files"]')!);
		expect(onAction).not.toHaveBeenCalled();
		drop(file, screen.getByRole('button', { name: /^Έγγραφα/ }).element());
		expect(onAction).toHaveBeenCalledWith('drag-drop', {
			name: 'Λίστα Ψώνια.txt',
			targetFolderId: '1'
		});
	});

	it('does not lose a folder that is pasted inside itself', async () => {
		const { screen, onAction } = mount(NESTED);
		await screen.getByRole('button', { name: 'Εργασία', exact: true }).click();
		await screen.getByRole('button', { name: 'Αποκοπή' }).click();
		await screen.getByRole('button', { name: 'Εργασία', exact: true }).dblClick();
		await screen.getByRole('button', { name: 'Επικόλληση' }).click();
		expect(onAction).not.toHaveBeenCalledWith('paste-cut', expect.anything());
		await screen.getByRole('button', { name: 'Υπολογιστής', exact: true }).first().click();
		await expect
			.element(screen.getByRole('button', { name: 'Εργασία', exact: true }))
			.toBeVisible();
	});

	it('keeps every command on screen in a narrow window', () => {
		const { screen } = mount();
		screen.container.style.cssText = 'width: 340px; height: 560px;';
		const edge = screen.container.getBoundingClientRect().right;
		for (const el of screen.container.querySelectorAll('[data-guide^="explorer-"]')) {
			expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
		}
	});
});

it('does not repeat a learner’s renamed file in a hint', async () => {
	const screen = render(FileExplorerApp, {
		config: { goal: 'paste-copy', targetFileId: '3', targetFolderId: '1' },
		onAction: vi.fn()
	});
	await screen.getByRole('button', { name: /Λίστα Ψώνια/ }).click();
	await screen.getByRole('button', { name: 'Μετονομασία' }).click();
	await screen.getByLabelText('Νέο όνομα').fill('private-name.txt');
	await screen.getByRole('button', { name: 'Αποθήκευση' }).click();
	await screen.getByRole('button', { name: /Διακοπές.jpg/ }).click();
	const file = screen.getByRole('button', { name: /private-name/ });
	await expect.element(file).toHaveAttribute('data-coach', 'Πατήστε μία φορά το αρχείο.');
});

it('allows deleting the requested file while preventing a wrong deletion', async () => {
	const onAction = vi.fn();
	const screen = render(FileExplorerApp, {
		onAction,
		config: { goal: 'delete-file', targetFileId: '3' }
	} as never);
	const remove = screen.getByRole('button', { name: 'Διαγραφή', exact: true });
	await screen.getByRole('button', { name: /^Έγγραφα/ }).click();
	await remove.click();
	expect(onAction.mock.calls.filter(([action]) => action === 'delete')).toHaveLength(0);
	await screen.getByRole('button', { name: /Λίστα Ψώνια/ }).click();
	await remove.click();
	expect(onAction).toHaveBeenCalledWith('delete', expect.objectContaining({ id: '3' }));
});
