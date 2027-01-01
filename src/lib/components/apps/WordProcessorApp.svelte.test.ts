import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import WordProcessorApp from './WordProcessorApp.svelte';
import '../../../routes/layout.css';

const mount = (initialText = '') => {
	const onAction = vi.fn();
	const screen = render(WordProcessorApp, { config: { initialText }, onAction } as never);
	const page = screen.getByRole('textbox', { name: 'Επεξεργαστής κειμένου' });
	return { screen, onAction, page };
};

describe('WordProcessorApp', () => {
	it('Bold works before the first click in the page, and the button shows the truth', async () => {
		const { screen, onAction, page } = mount();
		const bold = screen.getByRole('button', { name: 'Έντονα (Bold)' });
		await bold.click();
		await expect.element(bold).toHaveAttribute('aria-pressed', 'true');
		await userEvent.keyboard('abc');
		expect(page.element().querySelector('b')?.textContent).toBe('abc');
		expect(onAction).toHaveBeenCalledWith('format-bold', {});
		expect(onAction).toHaveBeenLastCalledWith('update-text', { text: 'abc' });
	});

	it('the size list changes only the selected words', async () => {
		const { screen, onAction, page } = mount('Καλημέρα κόσμε');
		await page.click();
		const text = page.element().querySelector('p')!.firstChild!;
		window.getSelection()!.setBaseAndExtent(text, 0, text, 8);
		await screen.getByRole('combobox', { name: 'Μέγεθος γραμματοσειράς' }).selectOptions('24');
		const big = page.element().querySelector<HTMLElement>('font, span')!;
		expect(big.textContent).toBe('Καλημέρα');
		expect(getComputedStyle(big).fontSize).toBe('32px');
		expect(getComputedStyle(page.element()).fontSize).not.toBe('32px');
		expect(onAction).toHaveBeenCalledWith('format-font-size', { size: '24' });
	});

	it('draws the bullets of a list', async () => {
		const { screen, page } = mount('Γάλα');
		await page.click();
		await screen.getByRole('button', { name: 'Λίστα με κουκίδες' }).click();
		expect(getComputedStyle(page.element().querySelector('ul')!).listStyleType).toBe('disc');
	});

	it('every ribbon tab has controls that answer', async () => {
		const { screen, page } = mount();
		await screen.getByRole('button', { name: 'Εισαγωγή' }).click();
		await screen.getByRole('button', { name: 'Σημερινή ημερομηνία' }).click();
		await expect.element(page).toHaveTextContent(String(new Date().getFullYear()));
		await expect.element(screen.getByRole('status')).toHaveTextContent('δεν αποθηκεύτηκαν');
		await screen.getByRole('button', { name: 'Αρχείο' }).click();
		await screen.getByRole('button', { name: 'Εκτύπωση' }).click();
		await expect.element(screen.getByRole('status')).toHaveTextContent('εκτυπωτής');
		await screen.getByRole('button', { name: 'Αποθήκευση', exact: true }).click();
		await expect.element(screen.getByRole('status')).toHaveTextContent('Αποθηκεύτηκε');
	});
});
