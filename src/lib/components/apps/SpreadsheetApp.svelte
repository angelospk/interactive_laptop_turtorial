<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Bold,
		Italic,
		Underline,
		AlignLeft,
		AlignCenter,
		AlignRight,
		ChevronDown,
		Save,
		Sigma
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { localize } from '$lib/i18n/ui';

	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const feedback = getPracticeFeedback();
	let {
		active = true,
		initialData = {},
		config = {},
		onAction
	} = $props<{
		active?: boolean;
		initialData?: Record<string, string>;
		config?: {
			goal?: string;
			targetFormula?: string;
			targetCell?: string;
			targetValue?: string;
			practiceCells?: Record<string, string>;
			targetRange?: string;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const goal = $derived(active ? config.goal : undefined);

	type Align = 'left' | 'center' | 'right';
	type CellStyle = {
		bold: boolean;
		italic: boolean;
		underline: boolean;
		align: Align;
	};

	let cells = $state<Record<string, string>>({ ...initialData });
	let formulas = $state<Record<string, string>>({});
	let cellStyles = $state<Record<string, CellStyle>>({});
	let selectedCell = $state<string | null>(null);
	/** Other corner of a Shift+click selection; null while one cell is selected. */
	let rangeEnd = $state<string | null>(null);
	let formulaBar = $state('');
	let saved = $state(false);
	let showFunctions = $state(false);
	/** Status bar message: what just happened or what to do next. */
	let notice = $state('');

	// Grid configuration
	const rows = 20;
	const colLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

	const FUNCTIONS = [
		{ name: 'SUM', label: localize('Άθροισμα', 'Sum') },
		{ name: 'AVERAGE', label: localize('Μέσος όρος', 'Average') },
		{ name: 'MAX', label: localize('Μεγαλύτερος αριθμός', 'Largest number') },
		{ name: 'MIN', label: localize('Μικρότερος αριθμός', 'Smallest number') }
	];

	// Column widths (resizable)
	let colWidths = $state<Record<string, number>>(
		Object.fromEntries(colLabels.map((l) => [l, 120]))
	);

	const colOf = (id: string) => id.charAt(0);
	const rowOf = (id: string) => parseInt(id.slice(1));

	let selectedIds = $derived(
		selectedCell ? cellsBetween(selectedCell, rangeEnd ?? selectedCell) : []
	);
	let currentStyle = $derived(selectedCell ? styleOf(selectedCell) : null);
	const headSelected = $derived(selectedIds.includes('A1') && selectedIds.includes('B1'));
	const cellGoal = $derived.by(() => {
		if (goal === 'format-cell') return headSelected || selectedCell === 'A1' ? undefined : 'A1';
		if (goal === 'enter-formula') return config.targetCell;
		if (goal === 'update-cell') {
			const pending = Object.entries(config.practiceCells ?? {}).find(
				([id, value]) => cells[id]?.trim() !== value
			);
			return pending?.[0] ?? config.targetCell;
		}
	});
	const valueGoal = $derived(
		goal === 'enter-formula'
			? `=${config.targetFormula}(${config.targetRange})`
			: (cellGoal && config.practiceCells?.[cellGoal]) || config.targetValue
	);
	const waitForEnter = $derived(
		goal === 'enter-formula' && cleanFormula(formulaBar) === cleanFormula(valueGoal ?? '')
	);
	function cellCue(id: string) {
		if (id !== cellGoal || showFunctions) return undefined;
		if (id !== selectedCell) return localize(`Πατήστε στο κελί ${id}.`, `Select cell ${id}.`);
		return waitForEnter
			? localize('Πατήστε Enter για το αποτέλεσμα.', 'Press Enter for the result.')
			: localize(`Στο ${id} γράψτε «${valueGoal}».`, `In ${id}, type “${valueGoal}”.`);
	}
	function selectHeading() {
		selectCell('A1');
		rangeEnd = 'B1';
		feedback.progress();
	}

	/** Like Excel, numbers sit on the right until the learner picks an alignment. */
	function styleOf(id: string): CellStyle {
		return (
			cellStyles[id] ?? {
				bold: false,
				italic: false,
				underline: false,
				align: isNumber(cells[id]) ? 'right' : 'left'
			}
		);
	}

	// --- Column resize ---
	let activeCleanup: (() => void) | null = null;
	onDestroy(() => activeCleanup?.());

	function startResize(col: string, e: MouseEvent) {
		e.preventDefault();
		activeCleanup?.();
		const startX = e.clientX;
		const startW = colWidths[col];

		function onMove(e: MouseEvent) {
			colWidths[col] = Math.max(60, startW + e.clientX - startX);
		}
		function onUp() {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			activeCleanup = null;
		}
		activeCleanup = onUp;
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	// --- Numbers, as they are written in the learner's language ---
	const decimalComma = localize('el', 'en') === 'el';

	function parseNumber(text: string): number {
		const plain = decimalComma
			? text.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
			: text.replace(/,/g, '');
		return parseFloat(plain);
	}

	function formatNumber(n: number): string {
		const text = String(Number(n.toFixed(2)));
		return decimalComma ? text.replace('.', ',') : text;
	}

	function isNumber(text: string | undefined): boolean {
		return !!text && /^-?[\d.,]+\s*[€%]?$/.test(text.trim());
	}

	// --- Formula calculation ---
	function cellsBetween(from: string, to: string): string[] {
		const [c1, c2] = [colOf(from), colOf(to)].map((c) => c.charCodeAt(0)).sort((a, b) => a - b);
		const [r1, r2] = [rowOf(from), rowOf(to)].sort((a, b) => a - b);
		const result: string[] = [];
		for (let c = c1; c <= c2; c++) {
			for (let r = r1; r <= r2; r++) result.push(`${String.fromCharCode(c)}${r}`);
		}
		return result;
	}

	/** «B2:B6», «B2;B4» → the cells, or null when it is not a list of cells in this sheet. */
	function parseCells(text: string): string[] | null {
		const result: string[] = [];
		for (const part of text.split(/[;,]/)) {
			const ids = part.split(':');
			const valid = ids.every(
				(id) => /^[A-H]\d{1,2}$/.test(id) && rowOf(id) >= 1 && rowOf(id) <= rows
			);
			if (!valid || ids.length > 2) return null;
			result.push(...cellsBetween(ids[0], ids[1] ?? ids[0]));
		}
		return result;
	}

	// Α, Β, Ε, Η on a Greek keyboard look exactly like A, B, E, H.
	const GREEK_TO_LATIN: Record<string, string> = {
		Α: 'A',
		Β: 'B',
		Ε: 'E',
		Η: 'H',
		Ι: 'I',
		Μ: 'M',
		Ν: 'N',
		Χ: 'X'
	};

	function cleanFormula(formula: string): string {
		return formula
			.toUpperCase()
			.replace(/\s/g, '')
			.slice(1)
			.replace(/[ΑΒΕΗΙΜΝΧ]/g, (c) => GREEK_TO_LATIN[c]);
	}

	function parseFormula(formula: string) {
		// Excel closes the last bracket by itself.
		const match = cleanFormula(formula).match(/^(SUM|AVERAGE|MAX|MIN)\(([^()]+)\)?$/);
		if (!match) return null;
		const ids = parseCells(match[2]);
		return ids ? { operation: match[1], ids } : null;
	}
	type Formula = NonNullable<ReturnType<typeof parseFormula>>;

	// An input may itself be a formula whose range leads back to the edited cell.
	function includesSelf(cellId: string, inputs: string[]) {
		const seen: Record<string, boolean> = {};
		function dependsOnCell(id: string): boolean {
			if (id === cellId) return true;
			if (seen[id] || !formulas[id]) return false;
			seen[id] = true;
			return parseFormula(formulas[id])?.ids.some(dependsOnCell) ?? false;
		}
		return inputs.some(dependsOnCell);
	}

	function calcFormula({ operation, ids }: Formula) {
		const nums = ids.map((id) => parseNumber(cells[id] || '')).filter((n) => !isNaN(n));
		const sum = nums.reduce((a, b) => a + b, 0);
		if (operation === 'SUM') return formatNumber(sum);
		if (!nums.length) return '0';
		if (operation === 'AVERAGE') return formatNumber(sum / nums.length);
		return formatNumber(operation === 'MAX' ? Math.max(...nums) : Math.min(...nums));
	}

	// --- Cell actions ---
	function selectCell(cellId: string) {
		if (selectedCell && selectedCell !== cellId) commitFormula(selectedCell);
		if (cellId === cellGoal) feedback.progress();
		selectedCell = cellId;
		rangeEnd = null;
		showFunctions = false;
		formulaBar = formulas[cellId] || cells[cellId] || '';
		onAction('select-cell', { cellId });
	}

	function clickCell(cellId: string, e: MouseEvent) {
		if (e.shiftKey && selectedCell) {
			rangeEnd = cellId;
			return;
		}
		if (cellId !== selectedCell || rangeEnd) selectCell(cellId);
	}

	function updateCell(value: string) {
		if (!selectedCell) return;
		formulaBar = value;
		cells[selectedCell] = value;
		delete formulas[selectedCell];
		saved = false;
		notice = '';
		// An unfinished expression is text, not the new value of a referenced cell.
		if (!value.startsWith('=')) recalculate();
		if (goal === 'update-cell' && config.practiceCells) {
			if (config.practiceCells[selectedCell] === value.trim()) feedback.progress();
			const allDone = Object.entries(config.practiceCells).every(
				([id, wanted]) => cells[id]?.trim() === wanted
			);
			if (!allDone) return;
			onAction('update-cell', { cellId: config.targetCell, value: config.targetValue });
		} else onAction('update-cell', { cellId: selectedCell, value });
	}

	function recalculate() {
		// Formulas can refer to a total entered later. Visit its inputs first.
		const visited: Record<string, boolean> = {};
		function calculate(id: string) {
			const formula = formulas[id];
			if (!formula || visited[id]) return;
			visited[id] = true;
			const parsed = parseFormula(formula);
			if (!parsed) return;
			for (const ref of parsed.ids) calculate(ref);
			cells[id] = calcFormula(parsed);
		}
		for (const id of Object.keys(formulas)) calculate(id);
	}

	/** Calculates a typed formula. False when it is not finished yet. */
	function commitFormula(cellId: string): boolean {
		const formula = cells[cellId];
		if (!formula?.startsWith('=')) return true;
		const parsed = parseFormula(formula);
		if (!parsed) {
			if (goal === 'enter-formula') feedback.miss();
			notice = localize(
				`Ο τύπος στο ${cellId} δεν είναι πλήρης. Παράδειγμα: =SUM(B2:B6)`,
				`The formula in ${cellId} is not complete. Example: =SUM(B2:B6)`
			);
			return false;
		}
		if (includesSelf(cellId, parsed.ids)) {
			if (goal === 'enter-formula') feedback.miss();
			notice = localize(
				`Ο τύπος περιλαμβάνει το ίδιο το κελί ${cellId}. Διαλέξτε μόνο τα κελιά με τις τιμές.`,
				`The formula includes its own cell ${cellId}. Select only the cells with the values.`
			);
			return false;
		}
		const result = calcFormula(parsed);
		formulas[cellId] = formula;
		cells[cellId] = result;
		recalculate();
		notice = localize(`Αποτέλεσμα στο ${cellId}: ${result}`, `Result in ${cellId}: ${result}`);

		const formulaText = cleanFormula(formula).replace(/\)$/, '');
		if (
			config.targetFormula &&
			(!config.targetCell || config.targetCell === cellId) &&
			formulaText.startsWith(config.targetFormula + '(') &&
			(!config.targetRange || formulaText === config.targetFormula + '(' + config.targetRange)
		) {
			toast.success(
				localize(`Σωστός τύπος! Αποτέλεσμα: ${result}`, `Correct formula! Result: ${result}`)
			);
			onAction('formula-success', { formula });
		} else if (goal === 'enter-formula') {
			feedback.miss();
			notice = localize(
				`Δοκιμάστε ${valueGoal} στο ${config.targetCell}.`,
				`Try ${valueGoal} in ${config.targetCell}.`
			);
		}
		return true;
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (!selectedCell) return;
		const col = colLabels.indexOf(colOf(selectedCell));
		const row = rowOf(selectedCell);
		if (e.key === 'Enter') {
			// An unfinished formula keeps the cursor, so it can be corrected.
			if (!commitFormula(selectedCell)) return;
			if (row < rows) selectCell(`${colLabels[col]}${row + 1}`);
		} else if (e.key === 'ArrowDown' && row < rows) {
			e.preventDefault();
			selectCell(`${colLabels[col]}${row + 1}`);
		} else if (e.key === 'ArrowUp' && row > 1) {
			e.preventDefault();
			selectCell(`${colLabels[col]}${row - 1}`);
		} else if (e.key === 'Tab' && !e.shiftKey && col < colLabels.length - 1) {
			// The last column lets Tab leave the sheet.
			e.preventDefault();
			selectCell(`${colLabels[col + 1]}${row}`);
		}
	}

	function applyStyle(change: Partial<CellStyle>) {
		if (!selectedCell) {
			notice = localize('Επιλέξτε πρώτα ένα κελί.', 'Select a cell first.');
			return;
		}
		for (const id of selectedIds) cellStyles[id] = { ...styleOf(id), ...change };
		saved = false;
		if (goal === 'format-cell' && (!headSelected || !change.bold)) {
			feedback.miss();
			notice = localize(
				'Επιλέξτε A1 και B1 μαζί και πατήστε Έντονα.',
				'Select both A1 and B1 and press Bold.'
			);
			return;
		}
		onAction('format-cell', { cellId: selectedCell, style: cellStyles[selectedCell] });
	}

	let cellInput = $state<HTMLInputElement>();

	function insertFunction(name: string) {
		showFunctions = false;
		if (!selectedCell) {
			notice = localize('Επιλέξτε πρώτα ένα κελί.', 'Select a cell first.');
			return;
		}
		updateCell(`=${name}(`);
		notice = localize(
			'Γράψτε τα κελιά, π.χ. B2:B6) και πατήστε Enter.',
			'Type the cells, e.g. B2:B6) and press Enter.'
		);
		cellInput?.focus();
	}

	function save() {
		saved = true;
		notice = localize('Το αρχείο αποθηκεύτηκε.', 'The file was saved.');
	}

	// A toolbar click must not take the cursor out of the cell.
	const keepFocus = (e: MouseEvent) => e.preventDefault();

	const tool =
		'flex h-11 min-w-11 shrink-0 items-center justify-center rounded-sm px-2 text-slate-800 hover:bg-[#d5e8dc] focus-visible:ring-2 focus-visible:ring-[#217346] focus-visible:outline-none';
	const toolOn = 'bg-[#c3dfce] text-[#0f5c31]';
	const alignClass: Record<Align, string> = {
		left: 'text-left',
		center: 'text-center',
		right: 'text-right'
	};
	const textClass = (style: CellStyle) => [
		'block h-full min-h-11 w-full px-2 text-base',
		style.bold && 'font-bold',
		style.italic && 'italic',
		style.underline && 'underline',
		alignClass[style.align]
	];
</script>

{#snippet toggle(
	Icon: typeof Bold,
	label: string,
	on: boolean,
	change: Partial<CellStyle>,
	guide?: string
)}
	<button
		type="button"
		class={[tool, on && toolOn]}
		title={label}
		aria-label={label}
		aria-pressed={on}
		data-guide={guide}
		data-coach={guide === 'excel-bold' && goal === 'format-cell' && headSelected && !showFunctions
			? localize('Πατήστε το B για έντονα γράμματα.', 'Press B for bold.')
			: undefined}
		onmousedown={keepFocus}
		onclick={() => applyStyle(change)}
	>
		<Icon class="h-5 w-5" />
	</button>
{/snippet}

<div class="flex h-full flex-col overflow-hidden bg-white text-slate-900">
	<div class="flex shrink-0 items-center gap-2 bg-[#217346] pr-3 text-white">
		<button
			type="button"
			class="flex h-11 w-11 shrink-0 items-center justify-center hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset"
			title={localize('Αποθήκευση', 'Save')}
			aria-label={localize('Αποθήκευση', 'Save')}
			onclick={save}
		>
			<Save class="h-5 w-5" />
		</button>
		<span class="min-w-0 truncate text-sm">
			{localize('Βιβλίο1 - Excel', 'Book1 - Excel')}{saved
				? localize(' · Αποθηκεύτηκε', ' · Saved')
				: ''}
		</span>
	</div>

	<!-- Ribbon -->
	<div
		class="relative z-30 flex shrink-0 flex-wrap items-center gap-x-1 border-b border-slate-300 bg-[#f3f2f1] px-2 py-1"
	>
		{@render toggle(
			Bold,
			localize('Έντονα', 'Bold'),
			!!currentStyle?.bold,
			{ bold: !currentStyle?.bold },
			'excel-bold'
		)}
		{@render toggle(Italic, localize('Πλάγια', 'Italic'), !!currentStyle?.italic, {
			italic: !currentStyle?.italic
		})}
		{@render toggle(Underline, localize('Υπογράμμιση', 'Underline'), !!currentStyle?.underline, {
			underline: !currentStyle?.underline
		})}
		<div class="mx-1 h-7 w-px bg-slate-300"></div>
		{@render toggle(
			AlignLeft,
			localize('Στοίχιση αριστερά', 'Align left'),
			currentStyle?.align === 'left',
			{ align: 'left' }
		)}
		{@render toggle(
			AlignCenter,
			localize('Στοίχιση στο κέντρο', 'Center'),
			currentStyle?.align === 'center',
			{ align: 'center' }
		)}
		{@render toggle(
			AlignRight,
			localize('Στοίχιση δεξιά', 'Align right'),
			currentStyle?.align === 'right',
			{ align: 'right' }
		)}
		<div class="mx-1 h-7 w-px bg-slate-300"></div>
		<div class="relative">
			<button
				type="button"
				class={[tool, 'gap-1.5 text-base', showFunctions && toolOn]}
				data-guide="excel-functions"
				data-coach={showFunctions && goal
					? localize('Κλείστε τη λίστα για να συνεχίσετε.', 'Close this list to continue.')
					: undefined}
				aria-expanded={showFunctions}
				onmousedown={keepFocus}
				onclick={() => (showFunctions = !showFunctions)}
				onkeydown={(e) => e.key === 'Escape' && (showFunctions = false)}
			>
				<Sigma class="h-5 w-5" />
				{localize('Συναρτήσεις', 'Functions')}
				<ChevronDown class="h-4 w-4" />
			</button>
			{#if showFunctions}
				<div
					class="absolute top-full right-0 w-64 max-w-[80vw] rounded-sm border border-slate-300 bg-white py-1 shadow-lg"
				>
					{#each FUNCTIONS as fn (fn.name)}
						<button
							type="button"
							class="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-base hover:bg-[#e2f0e7] focus-visible:bg-[#e2f0e7] focus-visible:outline-none"
							onmousedown={keepFocus}
							onclick={() => insertFunction(fn.name)}
							onkeydown={(e) => e.key === 'Escape' && (showFunctions = false)}
						>
							{fn.label}
							<span class="font-mono text-sm text-slate-600">{fn.name}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>

	<!-- Formula Bar -->
	{#if goal === 'format-cell'}
		<div class="shrink-0 bg-emerald-50 px-3 py-1 text-base text-emerald-950">
			<button
				class="min-h-12 rounded-lg border border-emerald-700 bg-white px-3"
				type="button"
				data-coach={selectedCell === 'A1' && !showFunctions && !headSelected
					? localize(
							'Πατήστε «Επιλογή A1 και B1». Μπορείτε επίσης να κρατήσετε το Shift και να πατήσετε B1.',
							'Press Select A1 and B1. You can also hold Shift and select B1.'
						)
					: undefined}
				onclick={selectHeading}>{localize('Επιλογή A1 και B1', 'Select A1 and B1')}</button
			>
		</div>
	{/if}
	<div data-guide="excel-formula-bar" class="flex shrink-0 items-stretch border-b border-slate-300">
		<div
			class="flex min-w-14 items-center justify-center border-r border-slate-300 px-2 text-base font-semibold"
			data-testid="name-box"
		>
			{selectedCell ?? ''}
		</div>
		<span class="flex items-center px-3 font-serif text-lg text-slate-600 italic" aria-hidden="true"
			>fx</span
		>
		<input
			type="text"
			class="h-11 min-w-0 flex-1 border-none bg-transparent px-2 text-base outline-none focus:ring-2 focus:ring-[#217346] focus:ring-inset"
			aria-label={localize('Γραμμή τύπων', 'Formula bar')}
			placeholder={selectedCell ? '' : localize('Επιλέξτε ένα κελί', 'Select a cell')}
			value={formulaBar}
			oninput={(e) => updateCell(e.currentTarget.value)}
			onkeydown={(e) => {
				if (e.key === 'Enter') handleKeyDown(e);
			}}
			disabled={!selectedCell}
		/>
	</div>

	<!-- Grid -->
	<div class="min-h-0 flex-1 overflow-auto select-none">
		<table
			data-guide="excel-grid"
			class="border-separate border-spacing-0"
			style="table-layout: fixed; width: max-content;"
		>
			<thead>
				<tr>
					<th class="sticky top-0 left-0 z-20 w-11 border-r border-b border-slate-300 bg-[#e9ecef]"
					></th>
					{#each colLabels as label (label)}
						<th
							class={[
								'sticky top-0 z-10 h-8 border-r border-b border-slate-300 px-2 text-sm font-normal',
								selectedIds.some((id) => colOf(id) === label)
									? 'bg-[#c3dfce] font-semibold text-[#0f5c31]'
									: 'bg-[#f3f2f1] text-slate-700'
							]}
							scope="col"
							style="width: {colWidths[label]}px;"
						>
							{label}
							<!-- Resize handle -->
							<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
							<!-- svelte-ignore a11y_no_static_element_interactions -->
							<div
								class="absolute top-0 right-0 h-full w-2 cursor-col-resize hover:bg-[#217346]/40"
								onmousedown={(e) => startResize(label, e)}
							></div>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each { length: rows }, r (r)}
					{@const rowNum = r + 1}
					<tr>
						<th
							scope="row"
							class={[
								'sticky left-0 z-10 border-r border-b border-slate-300 text-center text-sm font-normal',
								selectedIds.some((id) => rowOf(id) === rowNum)
									? 'bg-[#c3dfce] font-semibold text-[#0f5c31]'
									: 'bg-[#f3f2f1] text-slate-700'
							]}>{rowNum}</th
						>
						{#each colLabels as col (col)}
							{@const cellId = `${col}${rowNum}`}
							{@const style = styleOf(cellId)}
							<td
								class={[
									'h-11 overflow-hidden border-r border-b border-slate-300 p-0',
									selectedCell === cellId
										? 'outline-2 -outline-offset-2 outline-[#217346] outline-solid'
										: selectedIds.includes(cellId) && 'bg-[#dcefe3]'
								]}
								style="width: {colWidths[col]}px; max-width: {colWidths[col]}px;"
							>
								{#if selectedCell === cellId}
									<input
										bind:this={cellInput}
										data-coach={cellCue(cellId)}
										data-coach-action="type"
										data-coach-clip={waitForEnter ? 'common.coach.enter' : undefined}
										{@attach (node) => node.focus()}
										type="text"
										class={[textClass(style), 'border-0 bg-transparent outline-none focus:ring-0']}
										aria-label={localize(`Κελί ${cellId}`, `Cell ${cellId}`)}
										value={formulas[cellId] || cells[cellId] || ''}
										oninput={(e) => updateCell(e.currentTarget.value)}
										onclick={(e) => clickCell(cellId, e)}
										onkeydown={handleKeyDown}
									/>
								{:else}
									<button
										type="button"
										data-coach={cellCue(cellId)}
										tabindex={!selectedCell && cellId === 'A1' ? 0 : -1}
										class={[textClass(style), 'truncate outline-none focus-visible:bg-[#dcefe3]']}
										aria-label={localize(
											`Κελί ${cellId}${cells[cellId] ? `: ${cells[cellId]}` : ''}`,
											`Cell ${cellId}${cells[cellId] ? `: ${cells[cellId]}` : ''}`
										)}
										onclick={(e) => clickCell(cellId, e)}>{cells[cellId] || ''}</button
									>
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<!-- Sheet name and status -->
	<div
		class="flex shrink-0 flex-wrap items-center gap-x-4 border-t border-slate-300 bg-[#f3f2f1] px-3 text-sm text-slate-700"
	>
		<span class="border-b-2 border-[#217346] bg-white px-3 py-1 font-semibold text-[#0f5c31]"
			>{localize('Φύλλο1', 'Sheet1')}</span
		>
		<span class="py-1" role="status">{notice || localize('Έτοιμο', 'Ready')}</span>
	</div>
</div>
