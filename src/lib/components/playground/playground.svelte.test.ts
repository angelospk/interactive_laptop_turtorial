import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import MousePlayground from './MousePlayground.svelte';
import KeyboardPlayground from './KeyboardPlayground.svelte';
import PlaygroundPage from '../../../routes/playground/+page.svelte';

describe('Playground page', () => {
	it('shows the header, warm intro and switches between the mouse and keyboard tabs', async () => {
		const screen = render(PlaygroundPage);

		await expect
			.element(screen.getByRole('link', { name: /Πίσω στην αρχική/ }))
			.toHaveAttribute('href', '/');
		await expect
			.element(screen.getByText(/Εδώ δεν υπάρχουν λάθη ούτε χρονόμετρο/))
			.toBeInTheDocument();
		await expect.element(screen.getByTestId('tab-mouse')).toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByTestId('station-click')).toBeInTheDocument();

		await userEvent.click(screen.getByTestId('tab-keyboard'));
		await expect
			.element(screen.getByTestId('tab-keyboard'))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByTestId('typing-area')).toBeInTheDocument();
		await expect.element(screen.getByTestId('station-click')).not.toBeInTheDocument();

		// Arrow keys move between tabs as in a standard tab list.
		screen.getByTestId('tab-keyboard').element().focus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(screen.getByTestId('station-click')).toBeInTheDocument();
		await expect.element(screen.getByTestId('tab-mouse')).toHaveAttribute('aria-selected', 'true');
	});
});

describe('MousePlayground', () => {
	it('lights up each simple-click button, changes its color and counts clicks', async () => {
		const screen = render(MousePlayground);

		await userEvent.click(screen.getByTestId('simple-click-1'));
		await userEvent.click(screen.getByTestId('simple-click-2'));
		await userEvent.click(screen.getByTestId('simple-click-3'));

		for (const n of [1, 2, 3]) {
			await expect.element(screen.getByTestId(`simple-click-${n}`)).toHaveTextContent('1 κλικ');
		}
		await expect.element(screen.getByTestId('simple-click-1')).toHaveClass(/lit/);
		await expect.element(screen.getByTestId('click-feedback')).toHaveTextContent('Ωραίο κλικ!');
		await expect.element(screen.getByTestId('click-feedback')).toHaveTextContent('Σύνολο: 3 κλικ');

		// A second click on the same button changes it back and increments its counter.
		await userEvent.click(screen.getByTestId('simple-click-1'));
		await expect.element(screen.getByTestId('simple-click-1')).toHaveTextContent('2 κλικ');
		await expect.element(screen.getByTestId('simple-click-1')).not.toHaveClass(/lit/);
		await expect.element(screen.getByTestId('click-feedback')).toHaveTextContent('Σύνολο: 4 κλικ');
	});

	it('opens the folder on double click and gives a gentle hint on a single click', async () => {
		const screen = render(MousePlayground);
		const folder = screen.getByTestId('folder-button');

		await userEvent.click(folder);
		await expect
			.element(screen.getByTestId('folder-feedback'))
			.toHaveTextContent('Κάντε δύο γρήγορα κλικ συνεχόμενα');

		await userEvent.dblClick(folder);
		await expect.element(folder).toHaveAttribute('aria-pressed', 'true');
		await expect
			.element(screen.getByTestId('folder-feedback'))
			.toHaveTextContent('Άνοιξε ο φάκελος');

		await userEvent.click(screen.getByRole('button', { name: /Δοκιμάστε ξανά/ }));
		await expect.element(folder).toHaveAttribute('aria-pressed', 'false');
	});

	it('opens a friendly menu on right click and handles its actions', async () => {
		const screen = render(MousePlayground);
		const card = screen.getByTestId('right-click-card');

		await userEvent.click(card, { button: 'right' });
		await expect.element(screen.getByTestId('context-menu')).toBeInTheDocument();
		for (const name of ['Αντιγραφή', 'Μεγέθυνση', 'Κλείσιμο']) {
			await expect.element(screen.getByRole('menuitem', { name })).toBeInTheDocument();
		}

		await userEvent.click(screen.getByRole('menuitem', { name: 'Μεγέθυνση' }));
		await expect.element(screen.getByTestId('context-menu')).not.toBeInTheDocument();
		await expect.element(screen.getByTestId('right-click-feedback')).toHaveTextContent('μεγάλωσε');

		await userEvent.click(card, { button: 'right' });
		await userEvent.click(screen.getByRole('menuitem', { name: 'Αντιγραφή' }));
		await expect
			.element(screen.getByTestId('right-click-feedback'))
			.toHaveTextContent('Αντιγράψαμε');

		await userEvent.click(card, { button: 'right' });
		await userEvent.click(screen.getByRole('menuitem', { name: 'Κλείσιμο' }));
		await expect.element(screen.getByTestId('context-menu')).not.toBeInTheDocument();
		await expect
			.element(screen.getByTestId('right-click-feedback'))
			.toHaveTextContent('Το μενού έκλεισε');
	});

	it('moves the badge into the basket by click and by drag, and reports scroll progress', async () => {
		const screen = render(MousePlayground);

		// Click-to-move fallback (also the keyboard/touch path).
		await userEvent.click(screen.getByTestId('drag-badge'));
		await expect.element(screen.getByTestId('drag-basket')).toHaveTextContent('Μέσα στο καλάθι');
		await expect.element(screen.getByTestId('drag-feedback')).toHaveTextContent('Μπράβο!');

		// Clicking the badge inside the basket takes it back out.
		await userEvent.click(screen.getByTestId('drag-badge-in-basket'));
		await expect.element(screen.getByTestId('drag-badge')).toBeInTheDocument();

		// Pointer drag into the basket.
		await userEvent.dragAndDrop(
			screen.getByTestId('drag-badge'),
			screen.getByTestId('drag-basket')
		);
		await expect.element(screen.getByTestId('drag-basket')).toHaveTextContent('Μέσα στο καλάθι');

		// Scroll the list box to the end and check the progress indicator.
		const list = screen.getByTestId('scroll-list').element() as HTMLUListElement;
		list.scrollTop = list.scrollHeight;
		list.dispatchEvent(new Event('scroll'));
		await expect
			.element(screen.getByTestId('scroll-status'))
			.toHaveTextContent('Φτάσατε στο τέλος');
		await expect.element(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
	});
});

describe('KeyboardPlayground', () => {
	it('types freely, counts characters and words, and clears the area', async () => {
		const screen = render(KeyboardPlayground);
		const area = screen.getByTestId('typing-area').element() as HTMLTextAreaElement;

		await userEvent.click(area);
		await userEvent.keyboard('Καλημέρα κόσμε');
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('Καλημέρα κόσμε');
		await expect.element(screen.getByTestId('typing-counter')).toHaveTextContent('14');
		await expect.element(screen.getByTestId('typing-counter')).toHaveTextContent('2');
		await expect.element(screen.getByTestId('badge-tonos')).toHaveAttribute('data-pressed', 'true');

		await userEvent.click(screen.getByTestId('clear-typing'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('');
		await expect.element(screen.getByTestId('typing-counter')).toHaveTextContent('0');
		await expect.element(screen.getByTestId('clear-typing')).toBeDisabled();
	});

	it('lets the learner tap the on-screen Greek keyboard, including Shift and tonos', async () => {
		const screen = render(KeyboardPlayground);

		await userEvent.click(screen.getByTestId('key-KeyK'));
		await userEvent.click(screen.getByTestId('key-KeyA'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('κα');

		await userEvent.click(screen.getByTestId('key-ShiftLeft'));
		await userEvent.click(screen.getByTestId('key-KeyL'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('καΛ');

		await userEvent.click(screen.getByTestId('key-Backspace'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('κα');

		await userEvent.click(screen.getByTestId('key-Semicolon'));
		await userEvent.click(screen.getByTestId('key-KeyI'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('καί');

		await userEvent.click(screen.getByTestId('key-Enter'));
		await userEvent.click(screen.getByTestId('key-Space'));
		await userEvent.click(screen.getByTestId('key-KeyM'));
		await expect.element(screen.getByTestId('typing-area')).toHaveValue('καί\n μ');

		await expect.element(screen.getByTestId('badge-enter')).toHaveAttribute('data-used', 'true');
		await expect.element(screen.getByTestId('badge-space')).toHaveAttribute('data-used', 'true');
		await expect
			.element(screen.getByTestId('badge-backspace'))
			.toHaveAttribute('data-used', 'true');
	});

	it('highlights pressed keys and live badges in real time', async () => {
		const screen = render(KeyboardPlayground);
		const fire = (type: 'keydown' | 'keyup', init: KeyboardEventInit) =>
			window.dispatchEvent(new KeyboardEvent(type, { bubbles: true, ...init }));

		fire('keydown', { key: 'Shift', code: 'ShiftLeft' });
		await expect
			.element(screen.getByTestId('key-ShiftLeft'))
			.toHaveAttribute('data-pressed', 'true');
		await expect
			.element(screen.getByTestId('badge-capitals'))
			.toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: 'Shift', code: 'ShiftLeft' });
		await expect
			.element(screen.getByTestId('key-ShiftLeft'))
			.toHaveAttribute('data-pressed', 'false');
		await expect
			.element(screen.getByTestId('badge-capitals'))
			.toHaveAttribute('data-pressed', 'false');
		await expect.element(screen.getByTestId('badge-capitals')).toHaveAttribute('data-used', 'true');

		fire('keydown', { key: 'CapsLock', code: 'CapsLock' });
		fire('keyup', { key: 'CapsLock', code: 'CapsLock' });
		await expect
			.element(screen.getByTestId('key-CapsLock'))
			.toHaveAttribute('data-pressed', 'true');
		await expect
			.element(screen.getByTestId('badge-capitals'))
			.toHaveAttribute('data-pressed', 'true');
		await expect.element(screen.getByTestId('key-KeyA')).toHaveTextContent('Α');
		// Toggle Caps Lock back off.
		fire('keydown', { key: 'CapsLock', code: 'CapsLock' });
		fire('keyup', { key: 'CapsLock', code: 'CapsLock' });
		await expect.element(screen.getByTestId('key-KeyA')).toHaveTextContent('α');

		fire('keydown', { key: ' ', code: 'Space' });
		await expect.element(screen.getByTestId('key-Space')).toHaveAttribute('data-pressed', 'true');
		await expect.element(screen.getByTestId('badge-space')).toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: ' ', code: 'Space' });
		await expect.element(screen.getByTestId('badge-space')).toHaveAttribute('data-used', 'true');

		fire('keydown', { key: 'Backspace', code: 'Backspace' });
		await expect
			.element(screen.getByTestId('key-Backspace'))
			.toHaveAttribute('data-pressed', 'true');
		await expect
			.element(screen.getByTestId('badge-backspace'))
			.toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: 'Backspace', code: 'Backspace' });

		fire('keydown', { key: 'Enter', code: 'Enter' });
		await expect.element(screen.getByTestId('key-Enter')).toHaveAttribute('data-pressed', 'true');
		await expect.element(screen.getByTestId('badge-enter')).toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: 'Enter', code: 'Enter' });

		fire('keydown', { key: ';', code: 'Semicolon' });
		await expect
			.element(screen.getByTestId('key-Semicolon'))
			.toHaveAttribute('data-pressed', 'true');
		await expect.element(screen.getByTestId('badge-tonos')).toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: ';', code: 'Semicolon' });

		// The physical code highlights the matching Greek letter key.
		fire('keydown', { key: 'α', code: 'KeyA' });
		await expect.element(screen.getByTestId('key-KeyA')).toHaveAttribute('data-pressed', 'true');
		fire('keyup', { key: 'α', code: 'KeyA' });
		await expect.element(screen.getByTestId('key-KeyA')).toHaveAttribute('data-pressed', 'false');
	});

	it('encourages the learner when a prompt phrase is typed', async () => {
		const screen = render(KeyboardPlayground);

		await userEvent.click(screen.getByTestId('prompt-chip-0'));
		await expect.element(screen.getByTestId('prompt-feedback')).toHaveTextContent('Καλημέρα!');
		await userEvent.click(screen.getByTestId('typing-area'));
		await userEvent.keyboard('καλημερα');
		await expect
			.element(screen.getByTestId('prompt-feedback'))
			.toHaveTextContent('Μπράβο! Το έγραψες!');

		await userEvent.click(screen.getByTestId('clear-typing'));
		await userEvent.click(screen.getByTestId('prompt-chip-1'));
		await userEvent.click(screen.getByTestId('typing-area'));
		await userEvent.keyboard('Αθήνα Ελλάδα');
		await expect
			.element(screen.getByTestId('prompt-feedback'))
			.toHaveTextContent('Μπράβο! Το έγραψες!');

		await userEvent.click(screen.getByTestId('clear-typing'));
		await userEvent.click(screen.getByTestId('prompt-chip-2'));
		await userEvent.click(screen.getByTestId('typing-area'));
		await userEvent.keyboard('Το όνομά μου είναι Μαρία');
		await expect
			.element(screen.getByTestId('prompt-feedback'))
			.toHaveTextContent('Μπράβο! Το έγραψες!');
	});
});
