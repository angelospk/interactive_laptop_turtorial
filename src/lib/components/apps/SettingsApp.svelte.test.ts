import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SettingsApp from './SettingsApp.svelte';
import { osState } from '$lib/osState.svelte';

/**
 * bd-cc7: `initialPage` used to be re-applied by a prop->state `$effect`, so any
 * re-render of the parent snapped the learner back to the deep-linked page. It
 * is a reassignable `$derived` now: the prop is the default, a click overrides
 * it, and a genuinely new value takes over again.
 */
const mount = (initialPage?: string) =>
	render(SettingsApp, { config: { initialPage }, onAction: vi.fn() } as never);

describe('SettingsApp deep link', () => {
	it('opens on the page the deep link asked for', async () => {
		const screen = mount('bluetooth');
		await expect.element(screen.getByRole('heading', { name: 'Bluetooth' })).toBeInTheDocument();
	});

	it('opens on the system page when no page is requested', async () => {
		const screen = mount();
		await expect.element(screen.getByRole('heading', { name: 'Οθόνη & Ήχος' })).toBeInTheDocument();
	});

	it('keeps the learner where they clicked instead of snapping back', async () => {
		const screen = mount('bluetooth');
		await screen.getByRole('button', { name: /Εφαρμογές/ }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Εφαρμογές & Δυνατότητες' }))
			.toBeInTheDocument();
	});
});

describe('SettingsApp accessibility switches', () => {
	it('turns a setting on, reports it, and makes the text larger', async () => {
		const onAction = vi.fn();
		const screen = render(SettingsApp, {
			config: { initialPage: 'accessibility' },
			onAction
		} as never);
		const larger = screen.getByRole('switch', { name: 'Μεγαλύτερο κείμενο' });
		await larger.click();
		await expect.element(larger).toBeChecked();
		expect(onAction).toHaveBeenCalledWith('toggle-accessibility', {
			setting: 'larger-text',
			on: true
		});
		await expect.element(screen.getByTestId('accessibility-panel')).toHaveClass(/text-lg/);
	});

	it('reports switching a setting back off', async () => {
		const onAction = vi.fn();
		const screen = render(SettingsApp, {
			config: { initialPage: 'accessibility' },
			onAction
		} as never);
		const contrast = screen.getByRole('switch', { name: 'Υψηλή αντίθεση' });
		await contrast.click();
		await contrast.click();
		expect(onAction).toHaveBeenLastCalledWith('toggle-accessibility', {
			setting: 'high-contrast',
			on: false
		});
	});
});

describe('SettingsApp display page', () => {
	it('dims the same screen as the Quick Settings slider', async () => {
		osState.reset();
		const screen = mount('display');
		await screen.getByRole('slider', { name: 'Φωτεινότητα' }).fill('40');
		expect(osState.brightness).toBe(40);
		await expect.element(screen.getByText('40%')).toBeVisible();
		osState.reset();
	});

	it('switches the whole machine to dark mode', async () => {
		osState.reset();
		const screen = mount();
		await screen.getByRole('switch', { name: 'Σκοτεινή λειτουργία' }).click();
		expect(osState.darkMode).toBe(true);
		osState.reset();
	});

	it('tells the lesson which page was opened', async () => {
		const onAction = vi.fn();
		const screen = render(SettingsApp, { onAction } as never);
		for (const [name, event] of [
			['Bluetooth', 'open-bluetooth-settings'],
			['Οθόνη', 'open-display-settings'],
			['Προσβασιμότητα', 'open-accessibility'],
			['Ήχος', 'open-sound-settings']
		]) {
			await screen.getByRole('button', { name, exact: true }).click();
			expect(onAction).toHaveBeenLastCalledWith(event, {});
		}
	});
});
