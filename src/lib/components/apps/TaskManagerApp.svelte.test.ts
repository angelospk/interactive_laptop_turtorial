import { describe, it, expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import TaskManagerApp from './TaskManagerApp.svelte';

const config = {
	taskManagerApps: [
		{ id: 'word', name: 'Επεξεργασία Κειμένου', status: 'Δεν αποκρίνεται' },
		{ id: 'browser', name: 'Browser', status: 'Εκτελείται' }
	]
};

describe('TaskManagerApp', () => {
	it('shows which program is not responding', async () => {
		const screen = render(TaskManagerApp, { config, onAction: vi.fn() } as never);
		await expect.element(screen.getByText('Δεν αποκρίνεται')).toBeInTheDocument();
	});

	it('ends the selected task and removes it from the list', async () => {
		const onAction = vi.fn();
		const screen = render(TaskManagerApp, { config, onAction } as never);
		const endTask = screen.getByRole('button', { name: 'Τερματισμός εργασίας' });
		await expect.element(endTask).toBeDisabled();
		await screen.getByRole('row', { name: /Επεξεργασία Κειμένου/ }).click();
		await endTask.click();
		expect(onAction).toHaveBeenCalledWith('end-task', { appId: 'word' });
		await expect
			.element(screen.getByRole('row', { name: /Επεξεργασία Κειμένου/ }))
			.not.toBeInTheDocument();
	});

	it('points to the frozen program first and then to the button', async () => {
		const screen = render(TaskManagerApp, {
			config: { ...config, goal: 'end-task', targetTaskId: 'word' },
			onAction: vi.fn()
		} as never);
		const row = screen.getByRole('row', { name: /Επεξεργασία Κειμένου/ });
		const endTask = screen.getByRole('button', { name: 'Τερματισμός εργασίας' });
		await expect.element(row).toHaveAttribute('data-coach');
		await expect.element(endTask).not.toHaveAttribute('data-coach');
		(row.element() as HTMLElement).focus();
		await userEvent.keyboard(' ');
		await expect.element(row).toHaveAttribute('aria-selected', 'true');
		await expect.element(row).not.toHaveAttribute('data-coach');
		await expect.element(endTask).toHaveAttribute('data-coach');
	});
});
