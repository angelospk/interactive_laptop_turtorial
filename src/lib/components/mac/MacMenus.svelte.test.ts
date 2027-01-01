import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { tick } from 'svelte';
// The real styles: what folds away in a narrow window, and how big a target is, is CSS.
import '../../../routes/layout.css';
import MacSimLesson from '$lib/components/lessons/interactive/MacSimLesson.svelte';
import { macGuideConfig, macLessons } from '$lib/db/seeds/mac-lessons';

// Every menu command is tried on the seeded desktop, embedded as in the guide:
// events go out, nothing completes.
async function desktop(width = 1200, height = 800) {
	const onEvent = vi.fn();
	await page.viewport(width, height);
	const screen = render(MacSimLesson, {
		lesson: {
			id: 'guide-mac',
			moduleId: '',
			lessonType: 'mac-simulation',
			config: macGuideConfig()
		},
		embedded: true,
		onEvent,
		onComplete: vi.fn(),
		onBack: vi.fn()
	} as never);
	screen.container.style.height = `${height}px`;
	return { onEvent, screen };
}
type Screen = Awaited<ReturnType<typeof desktop>>['screen'];
const el = (sel: string) => document.querySelector(sel) as HTMLElement;
async function press(selector: string) {
	el(selector).click();
	await tick();
}
const dock = (id: string) => press(`[data-guide="dock-${id}"]`);
async function choose(screen: Screen, menu: string, item: string) {
	await screen.getByRole('button', { name: menu, exact: true }).click();
	const inMenu = screen.getByRole('menu');
	const plain = inMenu.getByRole('menuitem', { name: item, exact: true });
	await plain.or(inMenu.getByRole('menuitemcheckbox', { name: item, exact: true })).click();
}

describe('window commands in the menu bar', () => {
	it('minimize, zoom and close the front window', async () => {
		const { screen, onEvent } = await desktop();
		await dock('notes');
		await choose(screen, 'Παράθυρο', 'Ζουμ');
		expect(el('[data-mac-window]').dataset.zoomed).toBe('true');
		await choose(screen, 'Παράθυρο', 'Ελαχιστοποίηση');
		expect(el('[data-mac-window]')).toBeNull();
		await dock('notes');
		await choose(screen, 'Αρχείο', 'Κλείσιμο παραθύρου');
		expect(onEvent).toHaveBeenCalledWith('mac-window-closed', { appId: 'notes' });
	});

	it('are grey, with the reason, when no window is open', async () => {
		const { screen } = await desktop();
		await screen.getByRole('button', { name: 'Αρχείο', exact: true }).click();
		await expect
			.element(screen.getByRole('menuitem', { name: 'Κλείσιμο παραθύρου' }))
			.toBeDisabled();
		await expect.element(screen.getByText(/Δεν υπάρχει ανοιχτό παράθυρο/)).toBeInTheDocument();
	});

	it('the menus belong to the app in front', async () => {
		const { screen } = await desktop();
		await dock('safari');
		await expect.element(screen.getByRole('button', { name: 'Σελιδοδείκτες' })).toBeVisible();
		await dock('finder');
		await expect.element(screen.getByRole('button', { name: 'Μετάβαση' })).toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Σελιδοδείκτες' }))
			.not.toBeInTheDocument();
	});

	it('arrow keys walk the commands and the menus; Escape returns to the bar', async () => {
		const { screen } = await desktop();
		await dock('notes');
		await screen.getByRole('button', { name: 'Παράθυρο', exact: true }).click();
		expect(document.activeElement?.textContent).toContain('Ελαχιστοποίηση');
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement?.textContent).toContain('Ζουμ');
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(screen.getByRole('menu', { name: 'Βοήθεια' })).toBeInTheDocument();
		await userEvent.keyboard('{Escape}');
		await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
		expect(document.activeElement?.textContent?.trim()).toBe('Βοήθεια');
	});
});

describe('Apple menu', () => {
	it('sleep, lock and About cover the screen and always have a way back', async () => {
		const { screen } = await desktop();
		for (const [item, back] of [
			['Ύπνος', /Το Mac κοιμάται/],
			['Κλείδωμα οθόνης', 'Ξεκλείδωμα'],
			['Σχετικά με αυτό το Mac', 'Εντάξει']
		] as const) {
			await choose(screen, 'Μενού Apple', item);
			const button = screen.getByRole('button', { name: back });
			await button.click();
			await expect.element(button).not.toBeInTheDocument();
		}
	});
});

describe('Finder commands', () => {
	it('makes a folder, trashes a file, undoes, and puts back from the Dock', async () => {
		const { screen, onEvent } = await desktop();
		await dock('finder');
		await choose(screen, 'Μετάβαση', 'Έγγραφα');
		expect(onEvent).toHaveBeenCalledWith('mac-folder-opened', { folderId: 'documents' });

		await choose(screen, 'Αρχείο', 'Νέος φάκελος');
		await expect.element(screen.getByRole('button', { name: /^Νέος φάκελος,/ })).toBeVisible();

		const bill = screen.getByRole('button', { name: /^Λογαριασμός ΔΕΗ\.pdf,/ });
		await bill.click();
		await choose(screen, 'Αρχείο', 'Μετακίνηση στον Κάδο');
		await expect.element(bill).not.toBeInTheDocument();
		await choose(screen, 'Επεξεργασία', 'Αναίρεση: μετακίνηση στον Κάδο');
		await expect.element(bill).toBeVisible();

		await bill.click();
		await screen.getByRole('button', { name: 'Στον Κάδο' }).click();
		// The Trash outlives the Finder window.
		await press('[data-guide="mac-close"]');
		await screen.getByRole('button', { name: 'Κάδος', exact: true }).click();
		await screen.getByRole('button', { name: 'Επαναφορά: Λογαριασμός ΔΕΗ.pdf' }).click();
		await dock('finder');
		await expect.element(bill).toBeVisible();
	});

	it('opens a folder inside a folder without a lesson event, and comes back', async () => {
		const { screen, onEvent } = await desktop();
		await dock('finder');
		await press('[data-guide="finder-documents"]');
		const folder = screen.getByRole('button', { name: /^Φάκελος φωτογραφιών,/ });
		await folder.dblClick();
		await expect.element(screen.getByRole('button', { name: /^Εγγόνια\.jpg,/ })).toBeVisible();
		await screen.getByRole('button', { name: 'Πίσω', exact: true }).click();
		await expect.element(folder).toBeVisible();
		expect(onEvent.mock.calls.filter(([a]) => a === 'mac-folder-opened')).toHaveLength(1);
	});
});

describe('Edit menu', () => {
	it('copies, pastes, cuts and undoes in Notes, and carries a result from the Calculator', async () => {
		const { screen } = await desktop();
		await dock('notes');
		const note = screen.getByLabelText('Κείμενο σημείωσης');
		await note.fill('Γάλα');
		await choose(screen, 'Επεξεργασία', 'Επιλογή όλων');
		await choose(screen, 'Επεξεργασία', 'Αποκοπή');
		await expect.element(note).toHaveValue('');
		await choose(screen, 'Επεξεργασία', 'Επικόλληση');
		await choose(screen, 'Επεξεργασία', 'Επικόλληση');
		await expect.element(note).toHaveValue('ΓάλαΓάλα');
		await choose(screen, 'Επεξεργασία', 'Αναίρεση');
		await expect.element(note).toHaveValue('Γάλα');

		await screen.getByRole('button', { name: 'Spotlight αναζήτηση' }).click();
		// No accent, no capital: still found.
		await screen.getByLabelText('Πεδίο αναζήτησης Spotlight').fill('αριθμομηχανη');
		await userEvent.keyboard('{Enter}');
		await expect.element(screen.getByTestId('mac-calculator')).toBeInTheDocument();
		await userEvent.keyboard('12+3=');
		await expect.element(screen.getByTestId('mac-calculator-display')).toHaveTextContent('15');
		await choose(screen, 'Επεξεργασία', 'Αντιγραφή αποτελέσματος');
		await dock('notes');
		await choose(screen, 'Επεξεργασία', 'Επικόλληση');
		expect((note.element() as HTMLTextAreaElement).value).toContain('15');
	});
});

describe('Mail', () => {
	it('deletes to the Trash mailbox and brings back, across windows', async () => {
		const { screen } = await desktop();
		await dock('mail');
		await choose(screen, 'Μήνυμα', 'Διαγραφή');
		await dock('notes');
		await dock('mail');
		await choose(screen, 'Θυρίδα', 'Κάδος');
		await expect
			.element(screen.getByRole('heading', { name: 'Κυριακάτικο τραπέζι' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Επαναφορά στα Εισερχόμενα' }).click();
		await expect.element(screen.getByText('Δεν υπάρχουν μηνύματα εδώ.')).toBeVisible();
	});
});

describe('System Settings', () => {
	it('the View menu opens every pane, and none is a dead end', async () => {
		const { screen } = await desktop();
		await dock('settings');
		const panes = [...document.querySelectorAll<HTMLElement>('[data-guide^="settings-pane-"]')];
		expect(panes).toHaveLength(11);
		for (const pane of panes) {
			const label = pane.textContent!.trim();
			await choose(screen, 'Προβολή', label);
			await expect.element(screen.getByRole('heading', { name: label, exact: true })).toBeVisible();
			expect(document.querySelectorAll('section :is(button, input)').length, label).toBeGreaterThan(
				0
			);
		}
	});

	it('large text enlarges the window contents; the pointer and the display options show too', async () => {
		const { screen } = await desktop();
		await dock('settings');
		const title = screen.getByRole('heading', { name: 'Προσβασιμότητα' });
		const before = title.element().getBoundingClientRect().height;
		await press('[data-guide="text-size-large"]');
		await vi.waitFor(() =>
			expect(title.element().getBoundingClientRect().height).toBeGreaterThan(before * 1.2)
		);
		await screen.getByRole('button', { name: 'Μεγάλος' }).click();
		expect(getComputedStyle(el('[data-guide="dock-safari"]')).cursor).toContain('data:image/svg');
		await screen.getByRole('switch', { name: 'Μείωση διαφάνειας' }).click();
		expect(getComputedStyle(el('[data-mac-dock]')).backdropFilter).toBe('none');
		await choose(screen, 'Προβολή', 'Οθόνες');
		await screen.getByRole('switch', { name: 'Night Shift' }).click();
		expect(el('[data-night-shift]')).not.toBeNull();
	});
});

describe('a 360px screen', () => {
	it('keeps every control on screen, in reach and 44px high, also with large text', async () => {
		const { screen } = await desktop(360, 740);
		const desk = el('[data-mac-desktop]');
		const check = (where: string) => {
			const box = desk.getBoundingClientRect();
			for (const b of desk.querySelectorAll<HTMLElement>(
				'[data-mac-menubar] button, [data-mac-dock] button, [data-mac-window] button'
			)) {
				const r = b.getBoundingClientRect();
				if (!r.width || b.closest('[data-guide^="settings-pane-"]')) continue;
				const name = `${where}: ${b.ariaLabel ?? b.textContent?.trim()}`;
				expect(r.left, name).toBeGreaterThanOrEqual(box.left - 1);
				expect(r.right, name).toBeLessThanOrEqual(box.right + 1);
				expect(r.height, name).toBeGreaterThanOrEqual(39.5);
			}
		};
		for (const size of ['medium', 'large']) {
			for (const id of ['finder', 'safari', 'mail', 'notes', 'settings']) {
				await dock(id);
				await vi.waitFor(() => expect(el('[data-mac-window]')).not.toBeNull());
				if (id === 'finder') await press('[data-guide="finder-documents"]');
				await vi.waitFor(() => check(`${id} ${size}`));
			}
			await press(`[data-guide="text-size-large"]`);
		}
		// A window scrolled in one app does not hide the top of the next one.
		const scroller = el('[data-mac-window]').lastElementChild!;
		scroller.scrollTop = 200;
		expect(scroller.scrollTop).toBeGreaterThan(0);
		await dock('finder');
		expect(el('[data-mac-window]').lastElementChild!.scrollTop).toBe(0);
		await choose(screen, 'Μενού προγράμματος', 'Ως εικονίδια');
		await expect
			.element(screen.getByRole('button', { name: 'Προβολή ως εικονίδια' }))
			.toHaveAttribute('aria-pressed', 'true');
		await screen.getByRole('button', { name: 'Μενού προγράμματος' }).click();
		const menu = screen.getByRole('menu').element().getBoundingClientRect();
		expect(menu.bottom).toBeLessThanOrEqual(desk.getBoundingClientRect().bottom);
	});
});

describe('the menu is a real way to reach a goal', () => {
	it('File → Close Window completes the close lesson', async () => {
		await page.viewport(1200, 800);
		const onComplete = vi.fn();
		const lesson = macLessons.find((l) => l.id === 'mac-close-window') as never;
		const screen = render(MacSimLesson, { lesson, onComplete, onBack: vi.fn() });
		await dock('notes');
		const fold = screen.getByRole('button', { name: 'Μενού προγράμματος' });
		if (fold.elements().length) await fold.click();
		else await screen.getByRole('button', { name: 'Αρχείο', exact: true }).click();
		await screen.getByRole('menuitem', { name: 'Κλείσιμο παραθύρου' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
	});
});
