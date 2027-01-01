import { it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import GovGrApp from './GovGrApp.svelte';
import '../../../routes/layout.css';

function coach() {
	const targets = document.querySelectorAll<HTMLElement>('[data-coach]');
	expect(targets).toHaveLength(1);
	expect(targets[0].matches(':disabled')).toBe(false);
	return targets[0];
}

it('guides login, focuses the first incorrect field and accepts Enter', async () => {
	const onEvent = vi.fn();
	const screen = render(GovGrApp, {
		config: {
			startScreen: 'login',
			goal: 'gov-login',
			prompt: 'Practice',
			demoUsername: 'demo',
			demoPassword: '654321'
		},
		onEvent
	});
	expect(coach().dataset.coach).toContain('demo');
	expect(coach().dataset.coachAction).toBe('type');
	await screen.getByLabelText('Όνομα χρήστη').fill('demo');
	expect(coach().dataset.coach).toContain('654321');
	await screen.getByLabelText('Κωδικός').fill('12');
	await userEvent.keyboard('{Enter}');
	expect(onEvent).toHaveBeenLastCalledWith('gov-login', { success: false });
	expect(coach()).toBe(document.activeElement);
	await screen.getByLabelText('Κωδικός').fill('654321');
	expect(coach().dataset.guide).toBe('gov-login-button');
	await userEvent.keyboard('{Enter}');
	expect(onEvent).toHaveBeenLastCalledWith('gov-login', { success: true });
	await screen.rerender({ done: true });
	expect(document.querySelector('[data-coach]')).toBeNull();
});

it('points to the missing authorization field after a premature submit', async () => {
	const onEvent = vi.fn();
	const screen = render(GovGrApp, {
		config: { startScreen: 'authorize', goal: 'gov-authorize', prompt: 'Practice' },
		onEvent
	});
	expect(coach().id).toBe('gov-auth-name');
	await screen.getByLabelText('Ονοματεπώνυμο ατόμου').fill('Μαρία Παπαδοπούλου');
	const submit = screen.getByRole('button', { name: 'Χορήγηση εξουσιοδότησης' });
	await submit.click();
	expect(coach().id).toBe('gov-auth-afm');
	expect(coach()).toBe(document.activeElement);
	await screen.getByLabelText('ΑΦΜ ατόμου').fill('123123123');
	await submit.click();
	expect(onEvent).toHaveBeenLastCalledWith('gov-authorization-incomplete', { success: false });
	expect(JSON.stringify(onEvent.mock.calls)).not.toContain('123123123');
	await screen.getByRole('button', { name: 'Συμπλήρωση παραδείγματος' }).click();
	expect(coach().dataset.guide).toBe('gov-authorize');
	await submit.click();
	expect(onEvent).toHaveBeenLastCalledWith('gov-authorize', {
		name: 'Μαρία Παπαδοπούλου',
		afm: '000000000'
	});
});

it('keeps the correct service marked after a miss', async () => {
	const screen = render(GovGrApp, {
		config: {
			startScreen: 'services',
			goal: 'gov-find-service',
			prompt: 'Practice',
			services: [
				{ id: 'one', label: 'Α' },
				{ id: 'two', label: 'Β' }
			],
			targetServiceId: 'two'
		},
		onEvent: vi.fn()
	});
	await screen.getByRole('button', { name: 'Α' }).click();
	expect(coach().dataset.guide).toBe('gov-service-two');
});

it('keeps long filenames inside the download button on a narrow phone', async () => {
	const onEvent = vi.fn();
	const filename = 'vevaiosi-oikogeneiakis-katastasis.pdf';
	const screen = render(GovGrApp, {
		config: {
			startScreen: 'certificate',
			goal: 'download-file',
			prompt: 'Practice',
			certificate: { title: 'Βεβαίωση', filename }
		},
		onEvent
	});
	screen.container.style.width = '280px';
	const button = coach();
	expect(button.dataset.guide).toBe('gov-download');
	expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
	expect(button.clientHeight).toBeGreaterThanOrEqual(44);
	await screen.getByRole('button').click();
	expect(onEvent).toHaveBeenCalledWith('download-file', { filename });
});
