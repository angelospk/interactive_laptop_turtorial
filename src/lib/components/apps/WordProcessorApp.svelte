<script lang="ts">
	import {
		Bold,
		Italic,
		Underline,
		AlignLeft,
		AlignCenter,
		AlignRight,
		Calendar,
		Minus,
		Printer,
		Redo2,
		Save,
		List,
		Undo2
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { localize } from '$lib/i18n/ui';

	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const feedback = getPracticeFeedback();
	let {
		active = true,
		initialText = '',
		config = {},
		onAction
	} = $props<{
		active?: boolean;
		initialText?: string;
		config?: {
			goal?: string;
			initialText?: string;
			targetText?: string;
			targetSelection?: string;
			targetSize?: string;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const goal = $derived(active ? config.goal : undefined);

	let content = $state(initialText || config.initialText || '');

	const escapeHtml = (s: string) =>
		s.replace(
			/[&<>"']/g,
			(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
		);

	/**
	 * Seed text is rendered into a contenteditable, so it must be HTML. Escape
	 * every character first: the previous guard (`!content.includes('<')`) both
	 * leaked raw markup for everything else and silently blanked the document
	 * whenever the learner typed a `<` (bd-k50).
	 */
	const renderParagraphs = (text: string) =>
		text
			.split('\n')
			.map((line: string) => `<p>${line ? escapeHtml(line) : '<br>'}</p>`)
			.join('');

	type Ribbon = 'file' | 'home' | 'insert';
	const RIBBONS: { id: Ribbon; label: string }[] = [
		{ id: 'file', label: localize('Αρχείο', 'File') },
		{ id: 'home', label: localize('Κεντρική', 'Home') },
		{ id: 'insert', label: localize('Εισαγωγή', 'Insert') }
	];
	let ribbon = $state<Ribbon>('home');

	let editor = $state<HTMLElement>();
	/** What the size list shows, and the size of text without one of its own. */
	let fontSize = $state('14');
	let pageSize = $state('14');
	let fontFamily = $state('Calibri');
	let isBulletActive = $state(false);
	let isBoldActive = $state(false);
	let isItalicActive = $state(false);
	let isUnderlineActive = $state(false);
	let currentAlign = $state<'left' | 'center' | 'right'>('left');
	let saveState = $state<'new' | 'saved' | 'changed'>('new');
	let notice = $state('');

	function countWords(text: string): number {
		return text.trim() ? text.trim().split(/\s+/).length : 0;
	}

	let wordCount = $state(countWords(initialText || config.initialText || ''));

	const fontSizes = ['10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36'];
	const fontFamilies = ['Calibri', 'Arial', 'Times New Roman', 'Verdana'];
	/** Points on paper, in rem, so the page follows the site's larger text setting. */
	const points = (size: string) => `${Number(size) / 12}rem`;

	/** The cursor's place in the text, kept while a ribbon list has the focus. */
	let lastRange: Range | null = null;
	const tools: Record<string, string> = {
		'format-text-bold': 'word-bold',
		'format-text-italic': 'word-italic',
		'format-text-underline': 'word-underline',
		'format-text-align': 'word-align-center',
		'format-font-size': 'word-font-size',
		'insert-bullet-list': 'word-bullets'
	};
	const toolGoal = $derived(goal ? tools[goal] : undefined);
	const selectionGoal = $derived(toolGoal ? config.targetSelection : undefined);
	let selectedText = $state('');
	const needsSelection = $derived(!!selectionGoal && !selectedText.includes(selectionGoal));
	const command = $derived(!needsSelection && ribbon === 'home' ? toolGoal : undefined);

	// A large, explicit alternative to dragging across a small word. Only selects:
	// the learner still chooses the actual formatting command in the ribbon.
	function selectExample() {
		if (!editor || !selectionGoal) return;
		const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
		const nodes: Text[] = [];
		let text = '';
		while (walker.nextNode()) {
			const node = walker.currentNode as Text;
			nodes.push(node);
			text += node.data;
		}
		const start = text.indexOf(selectionGoal);
		if (start < 0) {
			notice = localize(
				'Το κείμενο άλλαξε. Γράψτε ξανά το παράδειγμα ή πατήστε Αναίρεση.',
				'The text has changed. Retype the example or use Undo.'
			);
			return;
		}
		const end = start + selectionGoal.length;
		const range = new Range();
		let offset = 0;
		for (const node of nodes) {
			if (start >= offset && start < offset + node.length) range.setStart(node, start - offset);
			if (end > offset && end <= offset + node.length) {
				range.setEnd(node, end - offset);
				break;
			}
			offset += node.length;
		}
		editor.focus();
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		readFormatting();
		notice = localize(
			'Το κείμενο επιλέχθηκε. Τώρα διαλέξτε τη μορφοποίηση.',
			'Text selected. Choose the formatting next.'
		);
	}
	function canFormat() {
		if (!needsSelection) return true;
		notice = localize(`Επιλέξτε πρώτα «${selectionGoal}».`, `First select “${selectionGoal}”.`);
		feedback.miss();
		return false;
	}

	function focusEditor() {
		if (!editor) return;
		const selection = window.getSelection();
		const inside = selection?.anchorNode && editor.contains(selection.anchorNode);
		editor.focus();
		if (!inside && lastRange && editor.contains(lastRange.commonAncestorContainer)) {
			selection?.removeAllRanges();
			selection?.addRange(lastRange);
		}
	}

	function execCmd(command: string, value?: string) {
		// The command works on the cursor, so the cursor goes in the text first.
		focusEditor();
		document.execCommand(command, false, value);
		readFormatting();
	}

	/** The lit buttons show the formatting at the cursor, as in the real program. */
	function readFormatting() {
		const selection = window.getSelection();
		if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) return;
		const previous = needsSelection;
		selectedText = selection.toString().trim();
		if (previous && !needsSelection) feedback.progress();
		if (selection.rangeCount) lastRange = selection.getRangeAt(0).cloneRange();
		isBoldActive = document.queryCommandState('bold');
		isItalicActive = document.queryCommandState('italic');
		isUnderlineActive = document.queryCommandState('underline');
		isBulletActive = document.queryCommandState('insertUnorderedList');
		currentAlign = document.queryCommandState('justifyCenter')
			? 'center'
			: document.queryCommandState('justifyRight')
				? 'right'
				: 'left';
	}

	function handleBold() {
		if (!canFormat()) return;
		execCmd('bold');
		onAction('format-bold', {});
	}

	function handleItalic() {
		if (!canFormat()) return;
		execCmd('italic');
		onAction('format-italic', {});
	}

	function handleUnderline() {
		if (!canFormat()) return;
		execCmd('underline');
		onAction('format-underline', {});
	}

	function handleAlign(align: 'left' | 'center' | 'right') {
		if (!canFormat()) return;
		const cmd =
			align === 'left' ? 'justifyLeft' : align === 'center' ? 'justifyCenter' : 'justifyRight';
		execCmd(cmd);
		onAction('format-align', { align });
	}

	function handleFontSize(size: string) {
		if (!canFormat()) return;
		if (!editor) return;
		focusEditor();
		const sel = window.getSelection();
		if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
			// execCommand fontSize uses 1-7 scale; we use CSS instead
			document.execCommand('fontSize', false, '7');
			editor.querySelectorAll<HTMLElement>('font[size="7"]').forEach((el) => {
				el.removeAttribute('size');
				el.style.fontSize = points(size);
			});
		} else {
			pageSize = size;
		}
		fontSize = size;
		markChanged();
		onAction('format-font-size', { size });
	}

	function handleBulletList() {
		execCmd('insertUnorderedList');
		onAction('insert-bullet-list', {});
	}

	function handleSave() {
		saveState = 'saved';
		notice = '';
		toast.success(localize('Το έγγραφο αποθηκεύτηκε!', 'The document was saved!'));
		onAction('save-document', {});
	}

	function markChanged() {
		saveState = 'changed';
		notice = '';
	}

	function handleInput(e: Event) {
		const text = (e.currentTarget as HTMLElement).innerText || '';
		wordCount = countWords(text);
		markChanged();
		onAction('update-text', { text });
	}

	function insertDate() {
		const today = new Date().toLocaleDateString(localize('el-GR', 'en-US'), {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
		execCmd('insertText', today);
	}

	// Prevent toolbar clicks from stealing the editor's text selection
	function keepSelection(e: MouseEvent) {
		e.preventDefault();
	}

	// 44px: the lessons ask for exactly these buttons, and Word's real 28px ones
	// are too small a target for the learners this is for.
	const ribbonBtn =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-slate-700 transition-colors hover:bg-[#d0d0ce] focus-visible:ring-2 focus-visible:ring-[#2B579A] focus-visible:outline-none';
	const ribbonBtnActive = 'bg-[#cce4f7] text-[#2B579A] hover:bg-[#b8d9f2]';
	const ribbonTextBtn =
		'flex min-h-11 items-center gap-2 rounded-sm px-3 text-base text-slate-800 hover:bg-[#d0d0ce] focus-visible:ring-2 focus-visible:ring-[#2B579A] focus-visible:outline-none';
	const titleBtn =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-white hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset';
	const ribbonSelect =
		'h-11 rounded-sm border border-[#c8c6c4] bg-white py-0 pr-8 pl-2 text-base focus-visible:ring-2 focus-visible:ring-[#2B579A]';
</script>

<svelte:document onselectionchange={readFormatting} />

{#snippet tool(
	Icon: typeof Bold,
	label: string,
	on: boolean,
	onclick: () => void,
	guide: string | undefined
)}
	<button
		type="button"
		class={[ribbonBtn, on && ribbonBtnActive]}
		onmousedown={keepSelection}
		{onclick}
		title={label}
		data-guide={guide}
		data-coach={guide && command === guide
			? localize(`Πατήστε «${label}».`, `Press “${label}”.`)
			: undefined}
		aria-label={label}
		aria-pressed={on}
	>
		<Icon class="h-5 w-5" />
	</button>
{/snippet}

<div class="@container flex h-full flex-col overflow-auto bg-white">
	<!-- Title bar with the Quick Access buttons -->
	<div class="flex shrink-0 items-center bg-[#2B579A] px-1 select-none">
		<button
			type="button"
			class={titleBtn}
			onclick={handleSave}
			title={localize('Αποθήκευση', 'Save')}
			data-guide="word-save"
			data-coach={goal === 'save-document'
				? localize('Πατήστε τη δισκέτα για αποθήκευση.', 'Use the disk icon to save.')
				: undefined}
			aria-label={localize('Αποθήκευση', 'Save')}
		>
			<Save class="h-5 w-5" />
		</button>
		<button
			type="button"
			class={titleBtn}
			onmousedown={keepSelection}
			onclick={() => execCmd('undo')}
			title={localize('Αναίρεση', 'Undo')}
			aria-label={localize('Αναίρεση', 'Undo')}
		>
			<Undo2 class="h-5 w-5" />
		</button>
		<button
			type="button"
			class={titleBtn}
			onmousedown={keepSelection}
			onclick={() => execCmd('redo')}
			title={localize('Επανάληψη', 'Redo')}
			aria-label={localize('Επανάληψη', 'Redo')}
		>
			<Redo2 class="h-5 w-5" />
		</button>
		<span class="min-w-0 flex-1 truncate px-2 text-sm text-white @2xl:text-center"
			>{localize('Έγγραφο1 - Word', 'Document1 - Word')}</span
		>
	</div>

	<div class="flex shrink-0 items-end overflow-x-auto bg-[#2B579A] px-1 select-none">
		{#each RIBBONS as tab (tab.id)}
			<button
				type="button"
				class={[
					'min-h-11 rounded-t-sm px-4 text-base focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
					ribbon === tab.id
						? 'bg-[#f3f2f1] font-medium text-[#2B579A] focus-visible:ring-[#2B579A]'
						: 'text-white hover:bg-white/15 focus-visible:ring-white'
				]}
				aria-pressed={ribbon === tab.id}
				data-coach={toolGoal && !needsSelection && ribbon !== 'home' && tab.id === 'home'
					? localize('Πατήστε «Κεντρική».', 'Press Home.')
					: undefined}
				onmousedown={keepSelection}
				onclick={() => (ribbon = tab.id)}>{tab.label}</button
			>
		{/each}
	</div>

	<!-- Ribbon -->
	<div
		class="flex min-h-14 shrink-0 flex-wrap items-center gap-x-1 border-b border-[#d0d0ce] bg-[#f3f2f1] px-2 py-1"
	>
		{#if ribbon === 'home'}
			<!-- Group: Γραμματοσειρά -->
			<div class="flex flex-col">
				<div class="flex flex-wrap items-center gap-1">
					<select
						class={[ribbonSelect, 'w-36']}
						bind:value={fontFamily}
						onchange={markChanged}
						title={localize('Γραμματοσειρά', 'Font')}
						aria-label={localize('Γραμματοσειρά', 'Font')}
					>
						{#each fontFamilies as family (family)}
							<option value={family} style:font-family={family}>{family}</option>
						{/each}
					</select>
					<select
						class={[ribbonSelect, 'w-20']}
						value={fontSize}
						onchange={(e) => handleFontSize(e.currentTarget.value)}
						title={localize('Μέγεθος γραμματοσειράς', 'Font size')}
						data-guide="word-font-size"
						data-coach={command === 'word-font-size'
							? localize(
									`Επιλέξτε μέγεθος ${config.targetSize}.`,
									`Select size ${config.targetSize}.`
								)
							: undefined}
						aria-label={localize('Μέγεθος γραμματοσειράς', 'Font size')}
					>
						{#each fontSizes as size (size)}
							<option value={size}>{size}</option>
						{/each}
					</select>
					{@render tool(
						Bold,
						localize('Έντονα (Bold)', 'Bold'),
						isBoldActive,
						handleBold,
						'word-bold'
					)}
					{@render tool(
						Italic,
						localize('Πλάγια (Italic)', 'Italic'),
						isItalicActive,
						handleItalic,
						'word-italic'
					)}
					{@render tool(
						Underline,
						localize('Υπογράμμιση (Underline)', 'Underline'),
						isUnderlineActive,
						handleUnderline,
						'word-underline'
					)}
				</div>
				<div class="hidden text-center text-xs text-slate-600 select-none @3xl:block">
					{localize('Γραμματοσειρά', 'Font')}
				</div>
			</div>

			<div class="mx-1 hidden w-px self-stretch bg-[#d0d0ce] @3xl:block"></div>

			<!-- Group: Παράγραφος -->
			<div class="flex flex-col">
				<div class="flex items-center gap-1">
					{@render tool(
						AlignLeft,
						localize('Αριστερά', 'Align left'),
						currentAlign === 'left',
						() => handleAlign('left'),
						undefined
					)}
					{@render tool(
						AlignCenter,
						localize('Κέντρο', 'Center'),
						currentAlign === 'center',
						() => handleAlign('center'),
						'word-align-center'
					)}
					{@render tool(
						AlignRight,
						localize('Δεξιά', 'Align right'),
						currentAlign === 'right',
						() => handleAlign('right'),
						undefined
					)}
					{@render tool(
						List,
						localize('Λίστα με κουκίδες', 'Bulleted list'),
						isBulletActive,
						handleBulletList,
						'word-bullets'
					)}
				</div>
				<div class="hidden text-center text-xs text-slate-600 select-none @3xl:block">
					{localize('Παράγραφος', 'Paragraph')}
				</div>
			</div>
		{:else if ribbon === 'insert'}
			<button type="button" class={ribbonTextBtn} onmousedown={keepSelection} onclick={insertDate}>
				<Calendar class="h-5 w-5 text-[#2B579A]" />
				{localize('Σημερινή ημερομηνία', "Today's date")}
			</button>
			<button
				type="button"
				class={ribbonTextBtn}
				onmousedown={keepSelection}
				onclick={() => execCmd('insertHorizontalRule')}
			>
				<Minus class="h-5 w-5 text-[#2B579A]" />
				{localize('Οριζόντια γραμμή', 'Horizontal line')}
			</button>
		{:else}
			<button type="button" class={ribbonTextBtn} onclick={handleSave}>
				<Save class="h-5 w-5 text-[#2B579A]" />
				{localize('Αποθήκευση εγγράφου', 'Save document')}
			</button>
			<button
				type="button"
				class={ribbonTextBtn}
				onclick={() =>
					(notice = localize(
						'Στην εξάσκηση δεν υπάρχει εκτυπωτής. Στον υπολογιστή σας θα άνοιγε το παράθυρο εκτύπωσης.',
						'There is no printer in this practice. On your computer, the print window would open.'
					))}
			>
				<Printer class="h-5 w-5 text-[#2B579A]" />
				{localize('Εκτύπωση', 'Print')}
			</button>
		{/if}
	</div>

	<!-- Editor area -->
	{#if selectionGoal}
		<div
			class="flex shrink-0 flex-wrap items-center gap-x-3 border-b border-blue-200 bg-blue-50 px-3 py-1 text-base text-blue-950"
		>
			<button
				type="button"
				class="min-h-12 rounded-lg border border-blue-400 bg-white px-3 text-left font-semibold hover:bg-blue-100 focus-visible:outline-2"
				data-coach={needsSelection
					? localize(
							`Επιλέξτε «${selectionGoal}» με σύρσιμο ή πατήστε εδώ.`,
							`Drag to select “${selectionGoal}” or press here.`
						)
					: undefined}
				onmousedown={keepSelection}
				onclick={selectExample}
				>{localize(`Επιλογή «${selectionGoal}»`, `Select “${selectionGoal}”`)}</button
			>
			<span
				>{needsSelection
					? localize(
							'Μπορείτε και να σύρετε πάνω στο κείμενο.',
							'You can also drag across the text.'
						)
					: localize('Το κείμενο επιλέχθηκε.', 'Text selected.')}</span
			>
		</div>
	{/if}
	<div
		class="flex min-h-40 flex-1 items-start justify-center overflow-auto bg-[#e1e1e1] p-3 @2xl:px-6 @2xl:py-6"
	>
		<div
			bind:this={editor}
			class="word-page min-h-[37rem] w-full max-w-2xl bg-white px-6 py-8 leading-normal break-words text-slate-950 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-[#2B579A]/50 @2xl:px-16 @2xl:py-14"
			style:font-size={points(pageSize)}
			style:font-family="'{fontFamily}', Carlito, Arial, sans-serif"
			contenteditable="true"
			data-word-editor
			data-guide="word-editor"
			data-coach={goal === 'update-text'
				? localize(
						`Στο λευκό χαρτί γράψτε «${config.targetText}».`,
						`Type “${config.targetText}” on the white page.`
					)
				: undefined}
			data-coach-action="type"
			oninput={handleInput}
			role="textbox"
			tabindex="0"
			aria-multiline="true"
			aria-label={localize('Επεξεργαστής κειμένου', 'Word processor')}
		>
			{#if content}
				<!-- eslint-disable-next-line svelte/no-at-html-tags -- renderParagraphs escapes all user text via escapeHtml first -->
				{@html renderParagraphs(content)}
			{/if}
		</div>
	</div>

	<!-- Status bar -->
	<div
		class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 border-t border-[#d0d0ce] bg-[#f3f2f1] px-3 py-1 text-sm text-slate-700 select-none"
	>
		<span>{localize(`Λέξεις: ${wordCount}`, `Words: ${wordCount}`)}</span>
		<span role="status">
			{#if notice}
				{notice}
			{:else if saveState === 'saved'}
				{localize('Αποθηκεύτηκε', 'Saved')}
			{:else if saveState === 'changed'}
				{localize('Υπάρχουν αλλαγές που δεν αποθηκεύτηκαν', 'Some changes are not saved')}
			{/if}
		</span>
	</div>
</div>

<style>
	/* The reset removes bullets; the document must show the list the learner makes. */
	.word-page :global(ul) {
		list-style: disc;
		padding-left: 2rem;
	}
	.word-page :global(hr) {
		margin: 0.75rem 0;
		border-top: 1px solid #64748b;
	}
</style>
