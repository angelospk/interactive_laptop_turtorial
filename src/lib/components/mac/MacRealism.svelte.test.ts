import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import MacSimLesson from '$lib/components/lessons/interactive/MacSimLesson.svelte';
import { macLessons } from '$lib/db/seeds/mac-lessons';
import CalculatorMacApp from './apps/CalculatorMacApp.svelte';
import MacMenuBar from './MacMenuBar.svelte';
import { MacState } from './macState.svelte';

/** The seeded lesson itself, so the desktop is the one a learner gets. */
function open(id: string) {
	const onComplete = vi.fn();
	const lesson = macLessons.find((l) => l.id === id) as never;
	return { onComplete, screen: render(MacSimLesson, { lesson, onComplete, onBack: vi.fn() }) };
}

describe('minimized window', () => {
	it('waits in the Dock and comes back with what was written', async () => {
		const { screen, onComplete } = open('mac-quit');
		await screen.getByRole('button', { name: 'Σημειώσεις (ανοιχτό)' }).click();
		await screen.getByLabelText('Κείμενο σημείωσης').fill('Γάλα και ψωμί');
		await screen.getByRole('button', { name: 'Ελαχιστοποίηση παραθύρου' }).click();
		expect(screen.container.querySelector('[data-mac-window]')).toBeNull();
		const thumb = screen.getByRole('button', { name: 'Επαναφορά παραθύρου: Σημειώσεις' });
		await thumb.click();
		await expect.element(screen.getByLabelText('Κείμενο σημείωσης')).toHaveValue('Γάλα και ψωμί');
		await expect.element(thumb).not.toBeInTheDocument();
		expect(onComplete).not.toHaveBeenCalled();
	});
});

describe('Finder outside the Finder lesson', () => {
	it('has the usual folders, and browsing them is never a mistake', async () => {
		const { screen } = open('mac-text-size');
		await screen.getByRole('button', { name: 'Finder (ανοιχτό)' }).click();
		const before = screen.container.querySelector('[role="status"]')?.textContent;
		await screen.getByRole('button', { name: 'Έγγραφα' }).click();
		await expect.element(screen.getByText('Λογαριασμός ΔΕΗ.pdf')).toBeInTheDocument();
		expect(screen.container.querySelector('[role="status"]')?.textContent).toBe(before);
	});
});

describe('Spotlight', () => {
	it('Enter opens the top result', async () => {
		const { screen, onComplete } = open('mac-spotlight');
		await screen.getByRole('button', { name: 'Spotlight αναζήτηση' }).click();
		await screen.getByLabelText('Πεδίο αναζήτησης Spotlight').click();
		await userEvent.keyboard('{Enter}');
		await expect.element(screen.getByTestId('mac-calculator')).toBeInTheDocument();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), { timeout: 2000 });
	});

	it('Enter does nothing for an empty search', async () => {
		const { screen, onComplete } = open('mac-text-size');
		await screen.getByRole('button', { name: 'Spotlight αναζήτηση' }).click();
		await screen.getByLabelText('Πεδίο αναζήτησης Spotlight').click();
		await userEvent.keyboard('{Enter}');
		await expect.element(screen.getByRole('dialog', { name: 'Spotlight' })).toBeInTheDocument();
		expect(onComplete).not.toHaveBeenCalled();
	});
});

describe('menu bar', () => {
	it('a click outside closes the open menu', async () => {
		const screen = render(MacMenuBar, {
			activeLabel: 'Finder',
			onQuit: vi.fn(),
			onSpotlight: vi.fn(),
			machine: new MacState()
		});
		await screen.getByRole('button', { name: 'Μενού Apple' }).click();
		await expect.element(screen.getByRole('menu')).toBeInTheDocument();
		document.body.click();
		await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
	});
});

describe('Calculator', () => {
	const cases: [keys: string[], shown: string][] = [
		[['1', '2', '+', '3', '='], '15'],
		[['2', '+', '3', '×', '4', '='], '20'],
		[['0', ',', '1', '+', '0', ',', '2', '='], '0,3'],
		[['8', '÷', '0', '='], 'Σφάλμα'],
		[['8', '÷', '0', '=', '7'], '7'],
		[['9', '+', '−', '4', '='], '5'],
		[['5', '0', '%'], '0,5'],
		[['7', '±'], '-7'],
		[['7', '+', '2', 'C', '4'], '4']
	];
	for (const [keys, shown] of cases) {
		it(`${keys.join(' ')} → ${shown}`, async () => {
			const screen = render(CalculatorMacApp);
			for (const key of keys)
				(screen.container.querySelector(`[data-key="${key}"]`) as HTMLElement).click();
			await expect.element(screen.getByTestId('mac-calculator-display')).toHaveTextContent(shown);
			expect(screen.getByTestId('mac-calculator-display').element().textContent?.trim()).toBe(
				shown
			);
		});
	}
});
