<script lang="ts">
	import Folder from '@lucide/svelte/icons/folder';
	import { localize } from '$lib/i18n/ui';
	import { MacState } from '../macState.svelte';
	import { publishMacApp } from '../macShell.svelte';
	import { zoomMenuItems } from './zoomMenu';

	/**
	 * Notes: folders, the list, and the page. The text lives in the machine state,
	 * so a note survives minimizing the window or switching to another app. The
	 * Edit menu really cuts, copies, pastes and undoes, with a clipboard that
	 * belongs to the exercise.
	 */
	let { onEvent, machine = new MacState() } = $props<{
		onEvent?: (action: string, data: Record<string, unknown>) => void;
		machine?: MacState;
	}>();

	// Notes has no title field: the first line of the text is the title.
	const lines = $derived(
		machine.noteText
			.split('\n')
			.map((l: string) => l.trim())
			.filter(Boolean)
	);

	let page: HTMLTextAreaElement;
	let hasSelection = $state(false);
	let history = $state.raw<string[]>([]);
	let lastTyped = 0;

	function save() {
		onEvent?.('mac-note-saved', { text: machine.noteText });
	}
	function remember() {
		if (history.at(-1) !== machine.noteText) history = [...history.slice(-49), machine.noteText];
	}
	/** One undo step per burst of typing, not one per letter. */
	function beforeInput() {
		if (Date.now() - lastTyped > 1000) remember();
		lastTyped = Date.now();
	}
	function setText(text: string, caret: number) {
		machine.noteText = text;
		lastTyped = 0;
		page.value = text;
		select(caret, caret);
	}
	function select(from: number, to: number) {
		page.focus();
		page.setSelectionRange(from, to);
		readSelection();
	}
	function readSelection() {
		hasSelection = page.selectionStart !== page.selectionEnd;
	}
	/** A text area keeps its selection while the menu has the focus. */
	function replaceSelection(text: string) {
		const { selectionStart: from, selectionEnd: to } = page;
		remember();
		setText(
			machine.noteText.slice(0, from) + text + machine.noteText.slice(to),
			from + text.length
		);
	}
	function copy() {
		machine.clipboard = machine.noteText.slice(page.selectionStart, page.selectionEnd);
	}
	function undo() {
		const previous = history.at(-1);
		if (previous === undefined) return;
		history = history.slice(0, -1);
		setText(previous, previous.length);
	}

	publishMacApp({
		get menus() {
			return [
				{
					id: 'edit',
					label: localize('Επεξεργασία', 'Edit'),
					note: hasSelection
						? undefined
						: localize(
								'Για αποκοπή και αντιγραφή, διάλεξε πρώτα κείμενο.',
								'To cut or copy, first select some text.'
							),
					items: [
						{
							label: localize('Αναίρεση', 'Undo'),
							shortcut: '⌘Z',
							disabled: history.length === 0,
							run: undo
						},
						{
							label: localize('Αποκοπή', 'Cut'),
							shortcut: '⌘X',
							separated: true,
							disabled: !hasSelection,
							run: () => {
								copy();
								replaceSelection('');
							}
						},
						{
							label: localize('Αντιγραφή', 'Copy'),
							shortcut: '⌘C',
							disabled: !hasSelection,
							run: () => {
								copy();
								page.focus();
							}
						},
						{
							label: localize('Επικόλληση', 'Paste'),
							shortcut: '⌘V',
							disabled: !machine.clipboard,
							run: () => replaceSelection(machine.clipboard)
						},
						{
							label: localize('Επιλογή όλων', 'Select All'),
							shortcut: '⌘A',
							disabled: !machine.noteText,
							run: () => select(0, machine.noteText.length)
						}
					]
				},
				{
					id: 'view',
					label: localize('Προβολή', 'View'),
					items: zoomMenuItems(machine.noteZoom, (z) => (machine.noteZoom = z))
				}
			];
		},
		get help() {
			return localize(
				'Πάτησε στη λευκή σελίδα και γράψε. Η πρώτη γραμμή γίνεται ο τίτλος. Η σημείωση κρατιέται μόνη της.',
				'Click the white page and write. The first line becomes the title. The note is kept automatically.'
			);
		}
	});
</script>

<div class="@container h-full text-[14px] text-[#1d1d1f]" data-testid="mac-notes">
	<div class="flex h-full min-h-40">
		<div class="hidden w-44 shrink-0 border-r border-black/10 bg-[#ebebee] p-2 @lg:block">
			<p class="px-2 py-1 text-[13px] font-semibold text-neutral-600">
				{localize('Στο Mac μου', 'On My Mac')}
			</p>
			<p class="flex min-h-9 items-center gap-2 rounded-[6px] bg-black/10 px-2 font-medium">
				<Folder class="h-4 w-4 shrink-0 text-[#8a6400]" aria-hidden="true" />
				<span class="truncate">{localize('Σημειώσεις', 'Notes')}</span>
				<span class="ml-auto text-neutral-600">1</span>
			</p>
		</div>
		<div class="hidden w-52 shrink-0 border-r border-black/10 bg-white p-2 @3xl:block">
			<p class="px-2 py-1 text-[13px] font-semibold text-neutral-600">
				{localize('Σήμερα', 'Today')}
			</p>
			<div class="rounded-[8px] bg-[#ffe08a] px-3 py-2">
				<p class="truncate font-semibold">{lines[0] ?? localize('Νέα σημείωση', 'New note')}</p>
				<p class="truncate text-neutral-700">
					{lines[1] ?? localize('Χωρίς άλλο κείμενο', 'No additional text')}
				</p>
			</div>
		</div>
		<textarea
			bind:this={page}
			bind:value={machine.noteText}
			onbeforeinput={beforeInput}
			onselect={readSelection}
			onkeyup={readSelection}
			onpointerup={readSelection}
			onblur={() => {
				readSelection();
				save();
			}}
			aria-label={localize('Κείμενο σημείωσης', 'Note text')}
			placeholder={localize('Γράψε τη σημείωσή σου…', 'Write your note…')}
			class="min-w-0 flex-1 resize-none border-0 bg-white p-4 text-lg leading-relaxed caret-[#8a6400] outline-none select-text placeholder:text-neutral-600 focus:ring-0 @lg:p-6"
			style:font-size={`${1.125 * machine.noteZoom}rem`}
		></textarea>
	</div>
</div>
