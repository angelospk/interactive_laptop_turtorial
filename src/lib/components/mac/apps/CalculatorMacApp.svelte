<script lang="ts">
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { getMacShell, publishMacApp } from '../macShell.svelte';

	/**
	 * The Mac calculator. Works left to right like the real basic view
	 * (2 + 3 × 4 = 20). The number keys work too, and Edit → Copy carries the
	 * result to Notes. Practice only: it emits no lesson event.
	 */
	const KEYS = [
		['C', '±', '%', '÷'],
		['7', '8', '9', '×'],
		['4', '5', '6', '−'],
		['1', '2', '3', '+'],
		['0', ',', '=']
	];
	const NAMES: Record<string, string> = {
		C: localize('Καθαρισμός', 'Clear'),
		'±': localize('Αλλαγή προσήμου', 'Change sign'),
		'%': localize('Τοις εκατό', 'Percent'),
		'÷': localize('Διά', 'Divide'),
		'×': localize('Επί', 'Multiply'),
		'−': localize('Μείον', 'Minus'),
		'+': localize('Συν', 'Plus'),
		'=': localize('Ίσον', 'Equals'),
		',': localize('Κόμμα', 'Decimal point')
	};
	const OPERATORS = ['÷', '×', '−', '+'];
	const ERROR = localize('Σφάλμα', 'Error');

	let display = $state('0');
	let stored = $state<number | null>(null);
	let operator = $state<string | null>(null);
	/** The next digit starts a new number instead of extending the shown one. */
	let fresh = $state(true);

	const value = () => Number(display.replace(',', '.'));
	const show = (n: number) =>
		Number.isFinite(n) ? String(Number(n.toPrecision(10))).replace('.', ',') : ERROR;

	function clear() {
		display = '0';
		stored = null;
		operator = null;
		fresh = true;
	}

	function calculate() {
		if (operator === null || stored === null) return;
		const b = value();
		const result =
			operator === '+'
				? stored + b
				: operator === '−'
					? stored - b
					: operator === '×'
						? stored * b
						: stored / b;
		display = show(result);
		stored = null;
		operator = null;
	}

	function press(key: string) {
		if (key === 'C' || display === ERROR) clear();
		if (key === 'C') return;
		if (key === '±') {
			display = show(-value());
		} else if (key === '%') {
			display = show(value() / 100);
			fresh = true;
		} else if (key === '=') {
			calculate();
			fresh = true;
		} else if (OPERATORS.includes(key)) {
			// A second operator in a row replaces the first one.
			if (!fresh) calculate();
			if (display === ERROR) return;
			stored = value();
			operator = key;
			fresh = true;
		} else {
			const current = fresh ? '0' : display;
			fresh = false;
			if (key === ',') display = current.includes(',') ? current : `${current},`;
			else if (current.length < 10) display = current === '0' ? key : current + key;
		}
	}

	const TYPED: Record<string, string> = {
		'*': '×',
		'/': '÷',
		'-': '−',
		'.': ',',
		Enter: '=',
		Backspace: 'C'
	};
	function onKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement;
		// Enter on a focused button already presses that button.
		if (target.closest('input, textarea') || (e.key === 'Enter' && target.closest('button')))
			return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const key = TYPED[e.key] ?? e.key;
		if (!KEYS.flat().includes(key)) return;
		e.preventDefault();
		press(key);
	}

	const shell = getMacShell();
	publishMacApp({
		get menus() {
			return [
				{
					id: 'edit',
					label: localize('Επεξεργασία', 'Edit'),
					items: [
						{
							label: localize('Αντιγραφή αποτελέσματος', 'Copy Result'),
							shortcut: '⌘C',
							disabled: display === ERROR || !shell?.machine,
							run: () => {
								if (shell?.machine) shell.machine.clipboard = display;
							}
						},
						{ label: NAMES.C, run: clear }
					]
				}
			];
		},
		get help() {
			return localize(
				'Πάτησε τους αριθμούς, μετά το σύμβολο και στο τέλος το =. Το C σβήνει τα πάντα για να ξεκινήσεις από την αρχή.',
				'Press the numbers, then the sign and finally =. C clears everything so you can start again.'
			);
		}
	});
</script>

<svelte:window onkeydown={onKeydown} />

<div class="flex min-h-full flex-col bg-[#2b2b2e] p-2 text-white" data-testid="mac-calculator">
	<output
		class="flex min-h-14 flex-1 items-end justify-end overflow-hidden px-2 pb-1 text-4xl font-light tabular-nums"
		data-testid="mac-calculator-display"
		aria-label={localize('Αποτέλεσμα', 'Result')}>{display}</output
	>
	<div class="grid grid-cols-4 gap-1.5">
		{#each KEYS.flat() as key (key)}
			<button
				type="button"
				data-key={key}
				aria-label={NAMES[key] ?? key}
				aria-pressed={OPERATORS.includes(key) ? operator === key : undefined}
				class={cn(
					'h-11 rounded-full text-xl font-medium focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:brightness-125',
					key === '0' && 'col-span-2',
					key === '=' || OPERATORS.includes(key)
						? 'bg-[#c96a00]'
						: ['C', '±', '%'].includes(key)
							? 'bg-[#6b6b70]'
							: 'bg-[#4a4a4e]'
				)}
				onclick={() => press(key)}>{key}</button
			>
		{/each}
	</div>
</div>
