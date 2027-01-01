import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../../../routes/layout.css';
import MobileSettingsApp from './apps/MobileSettingsApp.svelte';
import QuickSettingsPanel from './QuickSettingsPanel.svelte';
import MobileSimLesson from '$lib/components/lessons/interactive/MobileSimLesson.svelte';
import { buildMobileTrackLessons } from '$lib/db/seeds/mobile-track';
import { PhoneState } from './phoneState.svelte';
import type { MobileVariant } from '$lib/lessons/mobileSim';

const VARIANTS: MobileVariant[] = ['ios', 'samsung', 'xiaomi', 'android'];
const open = (variant: MobileVariant, phone = new PhoneState(), width = '') => {
	const onEvent = vi.fn();
	const target = document.createElement('div');
	target.style.height = '700px';
	if (width) target.style.width = width;
	document.body.appendChild(target);
	const screen = render(MobileSettingsApp, {
		target,
		props: { variant, phone, onEvent, wifiNetworks: ['SPITI-WIFI', 'CAFE-NET'] }
	} as never);
	return { screen, phone, onEvent, target };
};
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-settings-row]')];
const frame = () => document.querySelector<HTMLElement>('[data-testid="mobile-frame"]')!;

describe('mobile settings menus', () => {
	it('every row, at every depth, opens a page with something in it and comes back', async () => {
		for (const variant of VARIANTS) {
			const { screen, onEvent } = open(variant);
			const title = () => document.querySelector('[data-settings-title]')!.textContent!.trim();
			const visited = new Set<string>();
			const walk = async (depth: number) => {
				const here = title();
				for (const id of rows().map((r) => r.dataset.settingsRow!)) {
					if (visited.has(id)) continue;
					visited.add(id);
					document.querySelector<HTMLElement>(`[data-settings-row="${id}"]`)!.click();
					await vi.waitFor(() =>
						expect(document.querySelector('[data-settings-page]')).not.toBeNull()
					);
					await vi.waitFor(() => expect(title(), `${variant}/${id}`).not.toBe(here));
					expect(
						document.querySelector('[data-settings-page]')!.textContent!.trim().length
					).toBeGreaterThan(20);
					if (depth < 4) await walk(depth + 1);
					document.querySelector<HTMLElement>('[data-phone-back]')!.click();
					await vi.waitFor(() => expect(title()).toBe(here));
				}
			};
			await walk(0);
			expect(visited.size).toBeGreaterThan(18);
			// Looking around is never a lesson event.
			expect(onEvent).not.toHaveBeenCalled();
			screen.unmount();
		}
	});

	it('the lesson settings are one tap from the first screen on every phone', async () => {
		for (const variant of VARIANTS) {
			const { screen } = open(variant);
			for (const name of ['Wi-Fi', 'Μέγεθος γραμμάτων', 'Νυχτερινή λειτουργία', 'Εύρεση συσκευής'])
				expect(screen.getByRole('button', { name }).elements(), `${variant} ${name}`).toHaveLength(
					1
				);
			screen.unmount();
		}
	});

	it('only names brand extras on the phones that have them', async () => {
		for (const [variant, name, there] of [
			['samsung', 'Εύκολη λειτουργία', true],
			['xiaomi', 'Απλή λειτουργία', true],
			['ios', 'Εύκολη λειτουργία', false]
		] as const) {
			const { screen } = open(variant);
			expect(screen.getByRole('button', { name }).elements().length > 0).toBe(there);
			screen.unmount();
		}
		const { screen } = open('ios');
		await expect
			.element(screen.getByRole('switch', { name: 'Λειτουργία πτήσης' }))
			.toBeInTheDocument();
	});

	it('controls change the phone, say so, and the message goes away with the page', async () => {
		const { screen, phone, onEvent } = open('android');
		await screen.getByRole('button', { name: 'Ειδοποιήσεις' }).click();
		await screen.getByRole('switch', { name: 'Μηνύματα' }).click();
		expect(phone.alerts.messages).toBe(false);
		await expect.element(screen.getByRole('status')).toHaveTextContent(/Μηνύματα/);
		await screen.getByRole('button', { name: 'Πίσω στις Ρυθμίσεις' }).click();
		expect(document.querySelector('[data-settings-feedback]')?.textContent?.trim() ?? '').toBe('');
		expect(onEvent).not.toHaveBeenCalled();
	});

	it('disconnects from Wi-Fi again', async () => {
		const { screen, phone } = open('ios');
		await screen.getByRole('button', { name: 'Wi-Fi' }).click();
		await screen.getByRole('button', { name: 'Σύνδεση στο δίκτυο SPITI-WIFI' }).click();
		expect(phone.connectedSsid).toBe('SPITI-WIFI');
		await screen.getByRole('button', { name: 'Αποσύνδεση' }).click();
		expect(phone.connectedSsid).toBeNull();
		expect(phone.wifiOn).toBe(true);
	});

	it('search also finds settings that live inside a page', async () => {
		const { screen } = open('samsung');
		await screen.getByRole('searchbox').fill('φωτειν');
		await screen.getByRole('button', { name: 'Φωτεινότητα' }).click();
		await expect.element(screen.getByRole('slider', { name: 'Φωτεινότητα' })).toBeInTheDocument();
	});

	it('reset asks first, and then everything is as it was', async () => {
		const phone = new PhoneState();
		phone.connect('SPITI-WIFI');
		phone.fontSize = 'large';
		phone.darkMode = true;
		phone.alerts.messages = false;
		const { screen } = open('xiaomi', phone);
		await screen.getByRole('button', { name: 'Πρόσθετες ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Επαναφορά ρυθμίσεων' }).click();
		await screen.getByRole('button', { name: 'Επαναφορά τώρα' }).click();
		expect(phone.fontSize).toBe('large');
		await screen.getByRole('button', { name: 'Άκυρο' }).click();
		expect(phone.fontSize).toBe('large');
		await screen.getByRole('button', { name: 'Επαναφορά τώρα' }).click();
		await screen.getByRole('button', { name: 'Ναι, επαναφορά' }).click();
		const fresh = new PhoneState();
		for (const key of ['fontSize', 'darkMode', 'connectedSsid', 'brightness'] as const)
			expect(phone[key]).toBe(fresh[key]);
		expect(phone.alerts.messages).toBe(true);
	});

	it('fits a narrow phone with the largest letters: nothing sideways, targets ≥ 44px', async () => {
		for (const variant of VARIANTS) {
			const phone = new PhoneState();
			phone.fontSize = 'large';
			phone.boldText = true;
			const { screen, target } = open(variant, phone, '324px');
			const check = (where: string) => {
				for (const el of target.querySelectorAll<HTMLElement>('*'))
					if (getComputedStyle(el).overflowY === 'auto')
						expect(el.scrollWidth, `${variant} ${where}`).toBeLessThanOrEqual(el.clientWidth);
				for (const b of target.querySelectorAll('button')) {
					const r = b.getBoundingClientRect();
					expect(r.height, `${variant} ${where}: ${b.textContent}`).toBeGreaterThanOrEqual(44);
					expect(r.right).toBeLessThanOrEqual(target.getBoundingClientRect().right + 1);
				}
			};
			check('root');
			for (const id of rows().map((r) => r.dataset.settingsRow!)) {
				target.querySelector<HTMLElement>(`[data-settings-row="${id}"]`)!.click();
				await vi.waitFor(() => expect(target.querySelector('[data-settings-page]')).not.toBeNull());
				check(id);
				target.querySelector<HTMLElement>('[data-phone-back]')!.click();
				await vi.waitFor(() => expect(target.querySelector('[data-settings-page]')).toBeNull());
			}
			screen.unmount();
		}
	});
});

describe('settings reach the rest of the phone', () => {
	it('larger letters are larger in Messages too; easy mode enlarges the home screen', async () => {
		const lesson = buildMobileTrackLessons('samsung').find((l) => l.lessonKey === 'connect-wifi');
		const screen = render(MobileSimLesson, {
			lesson,
			onComplete: vi.fn(),
			onBack: vi.fn()
		} as never);
		const columns = () =>
			getComputedStyle(frame().querySelector('[data-home-grid]')!).gridTemplateColumns.split(' ')
				.length;
		expect(columns()).toBe(4);
		await screen.getByRole('button', { name: 'Άνοιγμα Ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Εύκολη λειτουργία' }).click();
		await screen.getByRole('switch', { name: 'Εύκολη λειτουργία' }).click();
		await screen.getByRole('button', { name: 'Αρχική οθόνη', exact: true }).click();
		expect(columns()).toBe(3);
		expect(Number(getComputedStyle(frame()).getPropertyValue('--phone-text'))).toBeGreaterThan(1);
	});

	it('the gear in quick settings opens the real Settings, without lesson events', async () => {
		const phone = new PhoneState();
		const onToggle = vi.fn();
		const screen = render(QuickSettingsPanel, {
			variant: 'samsung',
			phone,
			onToggle,
			onClose: vi.fn()
		});
		await screen.getByRole('button', { name: 'Όλες οι ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Μέγεθος γραμμάτων' }).click();
		await screen.getByRole('button', { name: 'Μεγάλα' }).click();
		expect(phone.fontSize).toBe('large');
		expect(onToggle).not.toHaveBeenCalled();
	});

	it('tile names stay inside their tiles on a narrow phone', () => {
		for (const variant of VARIANTS) {
			const target = document.createElement('div');
			target.style.cssText = 'position:relative;width:308px;height:700px';
			document.body.appendChild(target);
			const screen = render(QuickSettingsPanel, {
				target,
				props: { variant, onToggle: vi.fn(), onClose: vi.fn() }
			} as never);
			// An inline label has no box of its own (clientWidth 0); its tile is checked.
			for (const tile of target.querySelectorAll<HTMLElement>('[role="switch"]'))
				for (const el of [tile, ...tile.querySelectorAll('span')])
					if (el.clientWidth)
						expect(el.scrollWidth, `${variant} ${tile.ariaLabel}`).toBeLessThanOrEqual(
							el.clientWidth
						);
			screen.unmount();
		}
	});
});
