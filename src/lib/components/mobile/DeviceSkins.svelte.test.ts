import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
// Real layout: the tests below measure where things are.
import '../../../routes/layout.css';
import MobileFrame from './MobileFrame.svelte';
import MobileHomeScreen from './MobileHomeScreen.svelte';
import MobileSimLesson from '$lib/components/lessons/interactive/MobileSimLesson.svelte';
import { buildMobileTrackLessons, mobileGuideConfig } from '$lib/db/seeds/mobile-track';
import { PhoneState } from './phoneState.svelte';
import type { MobileVariant } from '$lib/lessons/mobileSim';

// What makes each phone recognisable, and the promise that the skin never
// changes what a lesson asks for or how it is scored.

const VARIANTS: MobileVariant[] = ['ios', 'samsung', 'xiaomi', 'android'];
const content = createRawSnippet(() => ({ render: () => `<p>οθόνη</p>` }));

const mount = (variant: MobileVariant, lessonKey: string) => {
	const lesson = buildMobileTrackLessons(variant).find((l) => l.lessonKey === lessonKey);
	const onComplete = vi.fn();
	const onEvent = vi.fn();
	const screen = render(MobileSimLesson, {
		lesson,
		onComplete,
		onEvent,
		onBack: vi.fn()
	} as never);
	return { screen, onComplete, onEvent };
};

const colorOf = (testId: string) =>
	getComputedStyle(document.querySelector(`[data-testid="${testId}"]`)!).color;

describe('device chrome', () => {
	it('Samsung and Xiaomi have recents, home and back buttons; iPhone has the line', async () => {
		for (const variant of ['samsung', 'xiaomi'] as const) {
			const screen = render(MobileFrame, {
				children: content,
				variant,
				onHome: vi.fn(),
				onRecents: vi.fn()
			});
			const names = [...document.querySelectorAll('[data-testid="mobile-nav-buttons"] button')].map(
				(b) => b.getAttribute('aria-label')
			);
			expect(names).toEqual(['Πρόσφατες εφαρμογές', 'Αρχική οθόνη', 'Πίσω']);
			screen.unmount();
		}
		const ios = render(MobileFrame, { children: content, variant: 'ios', onHome: vi.fn() });
		await expect.element(ios.getByRole('button', { name: 'Αρχική οθόνη' })).toBeInTheDocument();
		await expect.element(ios.getByTestId('mobile-nav-buttons')).not.toBeInTheDocument();
	});

	it('keeps the side buttons on the side each phone has them', () => {
		const side = (variant: MobileVariant, id: string) => {
			const screen = render(MobileFrame, { children: content, variant, showSystemButtons: true });
			const frame = document.querySelector('[data-testid="mobile-frame"]')!.getBoundingClientRect();
			const key = document.querySelector(`[data-testid="bezel-${id}"]`)!.getBoundingClientRect();
			screen.unmount();
			return key.left < frame.left + frame.width / 2 ? 'left' : 'right';
		};
		expect(side('ios', 'volume-up')).toBe('left');
		expect(side('ios', 'power')).toBe('right');
		for (const v of ['samsung', 'xiaomi'] as const) {
			expect(side(v, 'volume-down')).toBe('right');
			expect(side(v, 'power')).toBe('right');
		}
	});

	it('turns the status icons white on the wallpaper and dark inside a light app', async () => {
		for (const variant of VARIANTS) {
			const { screen } = mount(variant, 'connect-wifi');
			expect(colorOf('mobile-statusbar')).toBe('rgb(255, 255, 255)');
			await screen.getByRole('button', { name: 'Άνοιγμα Ρυθμίσεις' }).click();
			await expect.element(screen.getByTestId('mobile-settings-app')).toBeInTheDocument();
			expect(colorOf('mobile-statusbar')).toBe('rgb(16, 19, 24)');
			screen.unmount();
		}
	});

	it('warms the screen when the night light is on', async () => {
		const phone = new PhoneState();
		render(MobileFrame, { children: content, phone });
		expect(document.querySelector('[data-night-light]')).toBeNull();
		phone.nightMode = true;
		await vi.waitFor(() => expect(document.querySelector('[data-night-light]')).not.toBeNull());
	});
});

describe('home screen', () => {
	it('app icons never overlap when the phone is drawn very narrow', async () => {
		for (const variant of VARIANTS) {
			const target = document.createElement('div');
			target.style.width = '250px';
			document.body.appendChild(target);
			const lesson = buildMobileTrackLessons(variant)[0];
			const screen = render(MobileSimLesson, {
				target,
				props: { lesson, onComplete: vi.fn(), onBack: vi.fn() }
			} as never);
			await vi.waitFor(() => {
				const icons = [...target.querySelectorAll('[data-app-icon]')].map((el) =>
					el.getBoundingClientRect()
				);
				expect(icons.length).toBeGreaterThan(3);
				for (const [i, a] of icons.entries())
					for (const b of icons.slice(i + 1))
						expect(
							a.right <= b.left + 1 ||
								b.right <= a.left + 1 ||
								a.bottom <= b.top + 1 ||
								b.bottom <= a.top + 1
						).toBe(true);
			});
			screen.unmount();
		}
	});

	it('shows every app on every phone, with the same names the lessons use', async () => {
		for (const variant of VARIANTS) {
			const { apps, dockAppIds } = mobileGuideConfig(variant);
			const screen = render(MobileHomeScreen, { variant, apps, dockAppIds, onOpenApp: vi.fn() });
			for (const app of apps) {
				await expect
					.element(screen.getByRole('button', { name: `Άνοιγμα ${app.label}`, exact: true }))
					.toBeInTheDocument();
			}
			screen.unmount();
		}
	});

	it('the widget clock and the status bar tell the same time', () => {
		for (const variant of ['samsung', 'xiaomi', 'android'] as const) {
			const { screen } = mount(variant, 'connect-wifi');
			const bar = document.querySelector('[data-testid="mobile-statusbar"] span')!.textContent;
			expect(bar).toMatch(/^\d\d:\d\d$/);
			expect(document.querySelector('[data-testid="mobile-widgets"]')!.textContent).toContain(bar);
			screen.unmount();
		}
	});
});

describe('Samsung and Xiaomi navigation buttons', () => {
	it('back leaves a settings page first and the app second', async () => {
		const { screen, onEvent } = mount('samsung', 'connect-wifi');
		const back = screen.getByRole('button', { name: 'Πίσω', exact: true });
		await screen.getByRole('button', { name: 'Άνοιγμα Ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Μέγεθος γραμμάτων' }).click();
		await expect.element(screen.getByRole('button', { name: 'Μεγάλα' })).toBeInTheDocument();
		await back.click();
		await expect
			.element(screen.getByRole('searchbox', { name: 'Αναζήτηση ρυθμίσεων' }))
			.toBeInTheDocument();
		await back.click();
		await expect.element(screen.getByTestId('mobile-homescreen')).toBeInTheDocument();
		expect(onEvent).toHaveBeenCalledWith('mobile-home', {});
	});

	it('recents list and close the opened apps without touching the score', async () => {
		const { screen, onComplete, onEvent } = mount('xiaomi', 'connect-wifi');
		await screen.getByRole('button', { name: 'Άνοιγμα Ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Πρόσφατες εφαρμογές' }).click();
		await screen.getByRole('button', { name: 'Κλείσιμο Ρυθμίσεις' }).click();
		await expect.element(screen.getByText('Καμία πρόσφατη εφαρμογή.')).toBeInTheDocument();
		await screen.getByRole('button', { name: 'Αρχική οθόνη' }).click();
		expect(onEvent.mock.calls.map(([a]) => a)).toEqual(['mobile-app-opened', 'mobile-home']);

		await screen.getByRole('button', { name: 'Άνοιγμα Ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Wi-Fi' }).click();
		await screen.getByRole('button', { name: 'Σύνδεση στο δίκτυο SPITI-WIFI' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
	});
});

describe('the same lessons complete on every phone', () => {
	it('torch from the pull-down panel', async () => {
		for (const variant of VARIANTS) {
			const { screen, onComplete, onEvent } = mount(variant, 'quick-torch');
			await screen.getByTestId('mobile-statusbar').click();
			await screen.getByRole('switch', { name: 'Φακός' }).click();
			expect(onEvent).toHaveBeenCalledWith('mobile-quick-toggle', { tile: 'torch', on: true });
			await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
			screen.unmount();
		}
	});

	it('force-close from recents; tapping the frozen app only explains', async () => {
		for (const variant of VARIANTS) {
			const { screen, onComplete } = mount(variant, 'force-close');
			await screen.getByRole('button', { name: 'Πρόσφατες εφαρμογές' }).click();
			await screen.getByRole('button', { name: 'Επιστροφή στην εφαρμογή Κάμερα' }).click();
			await expect.element(screen.getByText(/Αυτή η εφαρμογή κόλλησε/)).toBeInTheDocument();
			await screen.getByRole('button', { name: 'Κλείσιμο Κάμερα' }).click();
			await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
			screen.unmount();
		}
	});

	it('calling a contact', async () => {
		for (const variant of VARIANTS) {
			const { screen, onComplete } = mount(variant, 'call-contact');
			await screen.getByRole('button', { name: 'Άνοιγμα Τηλέφωνο' }).click();
			await screen.getByRole('button', { name: 'Επαφές' }).click();
			await screen.getByRole('button', { name: 'Κλήση Ελένη (κόρη)', exact: true }).click();
			await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
			screen.unmount();
		}
	});
});

describe('photo gallery', () => {
	it('opens a picture and comes back, without lesson events', async () => {
		const { screen, onEvent } = mount('ios', 'connect-wifi');
		await screen.getByRole('button', { name: 'Άνοιγμα Φωτογραφίες' }).click();
		await screen.getByRole('button', { name: 'Βουνό' }).click();
		await screen.getByRole('button', { name: 'Πίσω στις φωτογραφίες' }).click();
		await expect.element(screen.getByRole('button', { name: 'Νησί' })).toBeInTheDocument();
		expect(onEvent).toHaveBeenCalledTimes(1);
	});
});
