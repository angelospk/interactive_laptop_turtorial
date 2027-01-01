import { it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import HealthApp from './HealthApp.svelte';
import '../../../routes/layout.css';

function coach() {
	const targets = document.querySelectorAll<HTMLElement>('[data-coach]');
	expect(targets).toHaveLength(1);
	expect(targets[0].matches(':disabled')).toBe(false);
	return targets[0];
}

it('guides the learner back to the official SMS and waits for confirmation', async () => {
	const onAction = vi.fn();
	const screen = render(HealthApp, {
		config: {
			screen: 'sms',
			goal: 'health-read-eprescription-code',
			prompt: 'Practice',
			sender: 'ΕΦΚΑ 1517',
			code: 'AB12'
		},
		onAction
	});
	await screen.getByRole('button', { name: /Ελένη/ }).click();
	expect(onAction).toHaveBeenLastCalledWith('health-wrong-message', { from: 'friend' });
	expect(coach().dataset.coach).toContain('ΕΦΚΑ 1517');
	await screen.getByRole('button', { name: /ΕΦΚΑ/ }).click();
	expect(document.activeElement?.textContent).toContain('AB12');
	expect(coach().textContent).toContain('Το είδα');
	await userEvent.keyboard('{Tab}{Enter}');
	expect(onAction).toHaveBeenLastCalledWith('health-code-revealed', {
		confirmed: true,
		code: 'AB12'
	});
});

it('switches from mock sign-in to prescriptions and recovers after a wrong section', async () => {
	const onAction = vi.fn();
	const screen = render(HealthApp, {
		config: {
			screen: 'portal',
			goal: 'health-view-prescriptions',
			prompt: 'Practice',
			prescriptions: [{ title: 'Δείγμα', detail: 'A' }]
		},
		onAction
	});
	expect(coach().textContent).toContain('Σύνδεση');
	await screen.getByRole('button').click();
	expect(coach()).toBe(document.activeElement);
	await screen.getByRole('button', { name: /παραπεμπτικά/ }).click();
	expect(coach().textContent).toContain('Οι συνταγές μου');
	await screen.getByRole('button', { name: /Οι συνταγές μου/ }).click();
	expect(document.querySelector('[data-coach]')).toBeNull();
	expect(onAction).toHaveBeenLastCalledWith('health-prescriptions-viewed', {});
});

const config = {
	screen: 'appointments',
	goal: 'health-book-appointment',
	prompt: 'Practice',
	slots: [
		{ id: 'mon', label: 'Δευτέρα' },
		{ id: 'tue', label: 'Τρίτη' }
	]
} as const;

it('guides a wrong booking back to the required time and supports arrows', async () => {
	const onAction = vi.fn();
	const screen = render(HealthApp, {
		config: { ...config, slots: [...config.slots], targetSlotId: 'tue' },
		onAction
	});
	screen.container.style.width = '280px';
	expect(coach().dataset.coach).toContain('Τρίτη');
	expect(coach().clientHeight).toBeGreaterThanOrEqual(44);
	const first = screen.getByRole('radio', { name: 'Δευτέρα' });
	await first.click();
	await screen.getByRole('button').click();
	expect(onAction).toHaveBeenLastCalledWith('health-appointment-booked', { slotId: 'mon' });
	expect(coach().dataset.coach).toContain('Τρίτη');
	await first.click();
	await userEvent.keyboard('{ArrowDown}');
	expect(coach().textContent).toContain('Κλείσε ραντεβού');
	await userEvent.keyboard('{Tab}{Enter}');
	expect(onAction).toHaveBeenLastCalledWith('health-appointment-booked', { slotId: 'tue' });
	await screen.rerender({ disabled: true });
	expect(document.querySelector('[data-coach]')).toBeNull();
});

it('accepts any available slot if no time is required', async () => {
	const screen = render(HealthApp, {
		config: { ...config, slots: [...config.slots] },
		onAction: vi.fn()
	});
	await screen.getByRole('radio', { name: 'Τρίτη' }).click();
	expect(coach().textContent).toContain('Κλείσε ραντεβού');
});
