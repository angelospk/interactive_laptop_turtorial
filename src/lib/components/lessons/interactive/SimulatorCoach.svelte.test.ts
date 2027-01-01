import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { buildMobileTrackLessons, mobilePhotoLesson } from '$lib/db/seeds/mobile-track';
import { macLessons } from '$lib/db/seeds/mac-lessons';
import type { Lesson } from '$lib/db/schema';
import MobileSimLesson from './MobileSimLesson.svelte';
import MacSimLesson from './MacSimLesson.svelte';

const mobile = [
	...buildMobileTrackLessons('android'),
	...buildMobileTrackLessons('ios'),
	mobilePhotoLesson('android'),
	mobilePhotoLesson('ios')
];
const mac = macLessons.filter((l) => l.lessonType === 'mac-simulation');

async function target() {
	return vi.waitFor(
		() => {
			const markers = document.querySelectorAll<HTMLElement>('[data-coach]');
			expect(markers).toHaveLength(1);
			const el = markers[0];
			expect(el.dataset.coach?.trim()).toBeTruthy();
			expect(el.matches(':disabled') || !!el.closest('[inert]')).toBe(false);
			expect(el.getClientRects().length).toBeGreaterThan(0);
			return el;
		},
		{ timeout: 2500, interval: 20 }
	);
}

for (const lesson of [...mobile, ...mac]) {
	const config = lesson.config as { goal: string; successMessage: string; twofaCode?: string };

	it(`follows the current action to finish ${lesson.id}`, async () => {
		const sim = lesson.lessonType === 'mobile-sim' ? MobileSimLesson : MacSimLesson;
		render(sim, { lesson: lesson as Lesson, onComplete: vi.fn(), onBack: vi.fn() });
		for (let step = 0; step < 15; step++) {
			const el = await target();
			if (el instanceof HTMLInputElement) {
				expect(el.dataset.coachAction).toBe('type');
				el.value = config.twofaCode ?? (config.goal === 'mobile-install-app' ? 'wallet' : 'hello');
				el.dispatchEvent(new Event('input', { bubbles: true }));
			} else el.click();
			await tick();
			if (config.goal === 'mobile-install-app' || config.goal === 'mobile-update-app') {
				if (
					!document.querySelector('[data-coach]') &&
					!document.body.textContent?.includes(config.successMessage)
				) {
					await vi.waitFor(
						() =>
							expect(
								document.body.textContent?.includes(config.successMessage) ||
									!!document.querySelector('[data-coach]')
							).toBe(true),
						{ timeout: 2500 }
					);
				}
			}
			if (document.body.textContent?.includes(config.successMessage)) break;
		}
		expect(document.body.textContent).toContain(config.successMessage);
		expect(document.querySelector('[data-coach]')).toBeNull();
	});
}

it('guides a learner out of Photos and back to the phone for a call', async () => {
	const lesson = mobile.find((l) => l.lessonKey === 'call-number') as Lesson;
	render(MobileSimLesson, { lesson, onComplete: vi.fn(), onBack: vi.fn() });
	document.querySelector<HTMLElement>('[data-guide="app-photos"]')!.click();
	await tick();
	const home = await target();
	expect(home.dataset.guide).toBe('phone-home');
	home.click();
	await tick();
	expect((await target()).dataset.guide).toBe('app-phone');
});

it('recovers when Safari was launched from Spotlight instead of the Dock', async () => {
	const lesson = mac.find((l) => l.lessonKey === 'open-dock') as Lesson;
	render(MacSimLesson, { lesson, onComplete: vi.fn(), onBack: vi.fn() });
	document.querySelector<HTMLElement>('[data-guide="mac-spotlight"]')!.click();
	await tick();
	const search = document.querySelector<HTMLInputElement>('input[autofocus]')!;
	search.value = 'Safari';
	search.dispatchEvent(new Event('input', { bubbles: true }));
	await tick();
	search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
	await tick();
	const minimize = await target();
	expect(minimize.dataset.guide).toBe('mac-minimize');
	minimize.click();
	await tick();
	expect((await target()).dataset.guide).toBe('dock-safari');
});
