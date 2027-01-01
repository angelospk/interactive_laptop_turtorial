import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import InstallerApp from './InstallerApp.svelte';
import '../../../routes/layout.css';

const mount = () => {
	const onAction = vi.fn();
	const screen = render(InstallerApp, {
		config: { goal: 'install-app', appName: 'Viber' },
		onAction
	} as never);
	screen.container.style.cssText = 'width:340px;height:420px';
	return { screen, onAction };
};

describe('InstallerApp', () => {
	it('points to each next control and reports the finished installation', async () => {
		const { screen, onAction } = mount();
		const terms = screen.getByRole('checkbox');
		const next = screen.getByRole('button', { name: 'Επόμενο' });
		await expect.element(next).toBeDisabled();
		await expect.element(terms).toHaveAttribute('data-coach');
		await terms.click();
		await expect.element(terms).not.toHaveAttribute('data-coach');
		await expect.element(next).toHaveAttribute('data-coach');
		await next.click();
		await expect.element(screen.getByText('Βήμα 2 από 4', { exact: false })).toBeVisible();
		await next.click();
		const finish = screen.getByRole('button', { name: 'Τέλος' });
		await expect.element(finish, { timeout: 8000 }).toHaveAttribute('data-coach');
		expect(onAction).toHaveBeenCalledWith('install-complete', { appName: 'Viber' });
		await finish.click();
		expect(onAction).toHaveBeenLastCalledWith('finish');
	});

	it('a cancelled installation can start again', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: 'Άκυρο' }).click();
		expect(onAction).toHaveBeenCalledWith('cancel');
		await screen.getByRole('button', { name: 'Ξανά από την αρχή' }).click();
		await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
	});
});
