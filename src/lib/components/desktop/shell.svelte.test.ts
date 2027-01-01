import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Folder } from 'lucide-svelte';
import { osState } from '$lib/osState.svelte';
import { availableApps } from './desktopAppRegistry';
import Taskbar from './Taskbar.svelte';
import StartMenu from './StartMenu.svelte';
import TaskView from './TaskView.svelte';
// Sizes and clipped words are the point here, so the real styles are needed.
import '../../../routes/layout.css';

const taskbarProps = {
	apps: [{ id: 'explorer', name: 'Εξερεύνηση', icon: Folder }],
	openAppIds: [],
	onAppClick: vi.fn(),
	onStartClick: vi.fn(),
	onOpenSettings: vi.fn()
};

async function screenOf(width: number, height = 640) {
	await page.viewport(Math.max(width + 40, 414), height + 40);
	const target = document.body.appendChild(document.createElement('div'));
	target.style.cssText = `position:relative;width:${width}px;height:${height}px`;
	return target;
}

const controls = (root: Element) =>
	[...root.querySelectorAll<HTMLElement>('button, input')].filter((el) => el.offsetWidth > 0);
const tooSmall = (root: Element) =>
	controls(root)
		.filter((el) => el.offsetWidth < 44 || el.offsetHeight < 44)
		.map((el) => el.getAttribute('aria-label') ?? el.textContent?.trim());

describe('the Windows shell an older beginner reads', () => {
	beforeEach(() => osState.reset());
	afterEach(() => document.documentElement.classList.remove('text-large'));

	it.each([
		[340, false],
		[720, false],
		[340, true]
	])('shows every quick-setting name whole at %i px (large text: %s)', async (width, large) => {
		document.documentElement.classList.toggle('text-large', large);
		const target = await screenOf(width);
		const screen = render(Taskbar, { target, props: taskbarProps });
		await screen.getByRole('button', { name: 'Γρήγορες ρυθμίσεις' }).click();
		const panel = screen.getByTestId('quick-settings').element() as HTMLElement;
		const labels = [...panel.querySelectorAll<HTMLElement>('[data-tile-label]')];
		expect(labels).toHaveLength(6);
		for (const label of labels) {
			expect(label.scrollWidth, label.textContent!).toBeLessThanOrEqual(label.clientWidth + 1);
		}
		// The panel stays on screen; what does not fit scrolls.
		await expect
			.poll(() => panel.getBoundingClientRect().top - target.getBoundingClientRect().top)
			.toBeGreaterThanOrEqual(0);
		if (!large) expect(tooSmall(panel)).toEqual([]);
	});

	it('says which networks are open, and asks no password for them', async () => {
		const screen = render(Taskbar, taskbarProps);
		await screen.getByRole('button', { name: 'Γρήγορες ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Διαθέσιμα δίκτυα Wi-Fi' }).click();
		const row = (name: string) => screen.getByRole('button', { name }).element().textContent;
		expect(row('Σύνδεση στο δίκτυο Home_WiFi')).toContain('με κωδικό');
		expect(row('Σύνδεση στο δίκτυο Public_WiFi_Free')).toContain('Ανοιχτό');
		expect(tooSmall(screen.getByTestId('quick-settings').element())).toEqual([]);
		await screen.getByRole('button', { name: 'Σύνδεση στο δίκτυο Public_WiFi_Free' }).click();
		expect(osState.connectedNetwork).toBe('Public_WiFi_Free');
	});

	it('the accessibility tile opens an explanation, it is not an on/off switch', async () => {
		const screen = render(Taskbar, taskbarProps);
		await screen.getByRole('button', { name: 'Γρήγορες ρυθμίσεις' }).click();
		const tile = screen.getByRole('button', { name: 'Προσβασιμότητα' });
		await expect.element(tile).toHaveAttribute('aria-expanded', 'false');
		await tile.click();
		await expect.element(tile).toHaveAttribute('aria-expanded', 'true');
		await expect.element(screen.getByText(/Μεγεθυντής/)).toBeVisible();
	});

	it('the tray battery shows the real charge', () => {
		osState.batteryPercent = 50;
		const screen = render(Taskbar, taskbarProps);
		const battery = screen.container.querySelector('[data-tray] [data-battery-level="50"]')!;
		const fill = battery.querySelectorAll('rect')[1];
		expect(Number(fill.getAttribute('width'))).toBeCloseTo(6.5);
		osState.batteryPercent = 74;
	});

	it.each([340, 720])('Start shows app names whole, with big targets, at %i px', async (width) => {
		const target = await screenOf(width);
		const screen = render(StartMenu, {
			target,
			props: { isOpen: true, apps: availableApps, onAppClick: vi.fn(), onClose: vi.fn() }
		});
		const menu = screen.getByTestId('start-menu').element();
		for (const app of availableApps) {
			const tile = menu.querySelector<HTMLElement>(`button[aria-label="${app.name}"]`)!;
			expect(tile.scrollWidth, app.name).toBeLessThanOrEqual(tile.clientWidth + 1);
		}
		await screen.getByRole('button', { name: 'Τροφοδοσία' }).click();
		expect(tooSmall(menu)).toEqual([]);
	});

	it('Task View draws each window and always shows how to close it', async () => {
		const target = await screenOf(340);
		const screen = render(TaskView, {
			target,
			props: {
				isOpen: true,
				openApps: ['word', 'excel'].map((id) => ({
					id,
					appId: id,
					minimized: false,
					maximized: true
				})),
				availableApps,
				onClose: vi.fn(),
				onAppClick: vi.fn(),
				onCloseApp: vi.fn()
			}
		});
		const view = screen.getByTestId('task-view').element();
		expect(view.querySelector('[data-window-sketch="word"]')).not.toBeNull();
		expect(view.querySelector('[data-window-sketch="excel"]')).not.toBeNull();
		// A touch screen has no hover: the × must not wait for one.
		const close = screen.getByRole('button', { name: /^Κλείσιμο Word/ }).element();
		expect(getComputedStyle(close).opacity).toBe('1');
		expect(tooSmall(view)).toEqual([]);
	});
});
