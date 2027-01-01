import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import SpreadsheetApp from './SpreadsheetApp.svelte';
import '../../../routes/layout.css';

const EXPENSES = { B2: '450', B3: '120,50', B4: '45' };

const mount = (props: Record<string, unknown> = {}) => {
	const onAction = vi.fn();
	const screen = render(SpreadsheetApp, { onAction, ...props } as never);
	return { screen, onAction };
};
const named = (onAction: ReturnType<typeof vi.fn>, action: string) =>
	onAction.mock.calls.filter(([name]) => name === action);

/** The lessons say «κλικ στο A1, γράψτε, πατήστε Tab, γράψτε, πατήστε Enter». */
describe('SpreadsheetApp typing', () => {
	it('types straight after one click, and Tab and Enter move to the next cell', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: 'Κελί A1', exact: true }).click();
		await userEvent.keyboard('abc{Tab}12{Enter}7');
		expect(onAction).toHaveBeenCalledWith('update-cell', { cellId: 'A1', value: 'abc' });
		expect(onAction).toHaveBeenCalledWith('update-cell', { cellId: 'B1', value: '12' });
		expect(onAction).toHaveBeenLastCalledWith('update-cell', { cellId: 'B2', value: '7' });
		expect(named(onAction, 'select-cell')).toHaveLength(3);
	});

	it('Shift+click selects a range, and bold applies to all of it', async () => {
		const { screen, onAction } = mount({ initialData: { A1: 'Κατηγορία', B1: 'Ποσό' } });
		await screen.getByRole('button', { name: 'Κελί A1: Κατηγορία' }).click();
		await screen
			.getByRole('button', { name: 'Κελί B1: Ποσό' })
			.click({ modifiers: ['Shift'] } as never);
		await screen.getByRole('button', { name: 'Έντονα' }).click();
		await expect.element(screen.getByRole('button', { name: 'Κελί B1: Ποσό' })).toHaveClass(/bold/);
		await expect
			.element(screen.getByRole('textbox', { name: 'Κελί A1', exact: true }))
			.toHaveClass(/bold/);
		expect(named(onAction, 'format-cell')).toEqual([
			['format-cell', { cellId: 'A1', style: expect.objectContaining({ bold: true }) }]
		]);
	});
});

describe('SpreadsheetApp formulas', () => {
	const enter = async (formula: string, props: Record<string, unknown> = {}) => {
		const ctx = mount({ initialData: { ...EXPENSES }, config: { targetFormula: 'SUM' }, ...props });
		await ctx.screen.getByRole('button', { name: 'Κελί B7' }).click();
		await ctx.screen.getByRole('textbox', { name: 'Κελί B7' }).fill(formula);
		await userEvent.keyboard('{Enter}');
		return ctx;
	};

	it('adds decimals written with a comma', async () => {
		const { screen, onAction } = await enter('=SUM(B2:B4)');
		await expect.element(screen.getByRole('button', { name: 'Κελί B7: 615,5' })).toBeVisible();
		expect(onAction).toHaveBeenCalledWith('formula-success', { formula: '=SUM(B2:B4)' });
	});

	it('accepts the Greek Β that looks the same', async () => {
		const { onAction } = await enter('=sum(Β2:Β4)');
		expect(named(onAction, 'formula-success')).toHaveLength(1);
	});

	it('keeps the cursor on an unfinished formula and says how to finish it', async () => {
		const { screen, onAction } = await enter('=SUM');
		await expect.element(screen.getByRole('status')).toHaveTextContent('=SUM(B2:B6)');
		await expect.element(screen.getByRole('textbox', { name: 'Κελί B7' })).toHaveFocus();
		expect(named(onAction, 'formula-success')).toHaveLength(0);
	});

	it('lets the learner correct a range that includes its own total without scoring it', async () => {
		const { screen, onAction } = await enter('=SUM(B2:B7)');
		expect(named(onAction, 'formula-success')).toHaveLength(0);
		const editor = screen.getByRole('textbox', { name: 'Κελί B7', exact: true });
		await expect.element(editor).toHaveFocus();
		await expect.element(screen.getByRole('status')).toHaveTextContent('το ίδιο το κελί B7');
		await editor.fill('=SUM(B2:B6)');
		await userEvent.keyboard('{Enter}');
		await expect.element(screen.getByRole('button', { name: 'Κελί B7: 615,5' })).toBeVisible();
		expect(named(onAction, 'formula-success')).toHaveLength(1);
	});
	it('catches a circular reference through another formula', async () => {
		const { screen, onAction } = await enter('=SUM(B2:B6)');
		await screen.getByRole('button', { name: 'Κελί B2: 450' }).click();
		await screen.getByRole('textbox', { name: 'Κελί B2', exact: true }).fill('=SUM(Β7)');
		await userEvent.keyboard('{Enter}');
		expect(named(onAction, 'formula-success')).toHaveLength(1);
		await expect.element(screen.getByRole('status')).toHaveTextContent('το ίδιο το κελί B2');
		await expect.element(screen.getByRole('button', { name: 'Κελί B7: 615,5' })).toBeVisible();
	});

	it('the functions menu starts the formula in the selected cell', async () => {
		const { screen, onAction } = mount({
			initialData: { ...EXPENSES },
			config: { targetFormula: 'MAX' }
		});
		await screen.getByRole('button', { name: 'Κελί B7' }).click();
		await screen.getByRole('button', { name: 'Συναρτήσεις' }).click();
		await screen.getByRole('button', { name: /Μεγαλύτερος/ }).click();
		await userEvent.keyboard('B2:B4{Enter}');
		await expect.element(screen.getByRole('button', { name: 'Κελί B7: 450' })).toBeVisible();
		expect(named(onAction, 'formula-success')).toHaveLength(1);
	});

	it('a sum follows its numbers', async () => {
		const { screen } = await enter('=SUM(B2:B4)');
		await screen.getByRole('button', { name: 'Κελί B4: 45' }).click();
		await screen.getByRole('textbox', { name: 'Κελί B4' }).fill('50');
		await expect.element(screen.getByRole('button', { name: 'Κελί B7: 620,5' })).toBeVisible();
	});
});

it('recalculates a dependent total after editing a formula to produce the same result', async () => {
	const { screen } = mount({ initialData: { A1: '2', A2: '3' } });
	async function enter(id: string, value: string) {
		await screen.getByRole('button', { name: new RegExp('^Κελί ' + id + '(:|$)') }).click();
		await screen.getByRole('textbox', { name: 'Κελί ' + id, exact: true }).fill(value);
		await userEvent.keyboard('{Enter}');
	}
	await enter('B1', '=SUM(A1:A2)');
	await enter('C1', '=SUM(B1)');
	await expect.element(screen.getByRole('button', { name: 'Κελί C1: 5' })).toBeVisible();
	await enter('B1', '=MAX(A2)');
	await expect.element(screen.getByRole('button', { name: 'Κελί C1: 3' })).toBeVisible();
	await enter('B1', '=SUM(A2)');
	await expect.element(screen.getByRole('button', { name: 'Κελί C1: 3' })).toBeVisible();
});
