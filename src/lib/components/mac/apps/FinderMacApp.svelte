<script lang="ts">
	import { untrack } from 'svelte';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import List from '@lucide/svelte/icons/list';
	import Search from '@lucide/svelte/icons/search';
	import FileText from '@lucide/svelte/icons/file-text';
	import CircleArrowDown from '@lucide/svelte/icons/circle-arrow-down';
	import Image from '@lucide/svelte/icons/image';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Folder from '@lucide/svelte/icons/folder';
	import Cloud from '@lucide/svelte/icons/cloud';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import type { MacSimFolder, MacSimFolderItem } from '$lib/lessons/macSim';
	import { MacState, finderPlace, type MacFile } from '../macState.svelte';
	import { publishMacApp } from '../macShell.svelte';
	import MacFileIcon from '../MacFileIcon.svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Finder: toolbar (back/forward, view switcher, search), the «Αγαπημένα»
	 * sidebar with the lesson's folders, a list or icon view of the folder's
	 * contents with Name / Date modified / Size columns, and the path bar at the
	 * bottom. Opening a folder from the sidebar or the «Μετάβαση» menu emits
	 * `mac-folder-opened{folderId}` — the mac equivalent of navigating in File
	 * Explorer. The menus make folders, move files to the Trash and undo; all of
	 * it lives in the host-owned machine state, so it survives switching to
	 * another app and back.
	 */
	let {
		coachFolder,
		folders = [],
		machine: hostMachine,
		onEvent
	} = $props<{
		coachFolder?: string;
		folders?: MacSimFolder[];
		machine?: MacState;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
	}>();

	// Without a host state (older callers/tests) keep everything locally.
	const localMachine = new MacState();
	const machine: MacState = $derived(hostMachine ?? localMachine);
	const openFolderId = $derived(machine.finderFolderId);
	const view = $derived(machine.finderView);

	const openFolder = $derived(folders.find((f: MacSimFolder) => f.id === openFolderId) ?? null);

	type Place = { id: string | null; sub: string | null };
	// Back/forward history (id null = the start page). Seeded once from whatever
	// folder was open when the window (re)appeared.
	let history = $state.raw<Place[]>([
		untrack(() => ({ id: machine.finderFolderId, sub: machine.finderSubfolder }))
	]);
	let cursor = $state(0);
	const canBack = $derived(cursor > 0);
	const canForward = $derived(cursor < history.length - 1);

	let query = $state('');
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

	/** Sidebar glyph per well-known folder name, one colour as in Finder. */
	function sidebarIcon(name: string): typeof Folder {
		const n = fold(name);
		if (n.includes('εγγραφα') || n.includes('documents')) return FileText;
		if (n.includes('ληψεις') || n.includes('downloads')) return CircleArrowDown;
		if (n.includes('εικονες') || n.includes('φωτογραφ') || n.includes('pictures')) return Image;
		if (n.includes('επιφανεια') || n.includes('desktop')) return Monitor;
		return Folder;
	}

	/** Default contents per well-known folder name, so a folder is never a blank pane. */
	function defaultItems(name: string): MacSimFolderItem[] {
		const n = fold(name);
		if (n.includes('εγγραφα') || n.includes('documents'))
			return [
				{
					name: localize('Συνταγή Κέικ.pages', 'Cake Recipe.pages'),
					kind: 'document',
					modified: localize('Χθες, 18:40', 'Yesterday, 18:40'),
					size: '24 KB'
				},
				{
					name: localize('Λογαριασμός ΔΕΗ.pdf', 'Electricity Bill.pdf'),
					kind: 'pdf',
					modified: localize('28 Σεπ 2026', 'Sep 28, 2026'),
					size: '310 KB'
				},
				{
					name: localize('Έξοδα 2026.numbers', 'Expenses 2026.numbers'),
					kind: 'sheet',
					modified: localize('15 Σεπ 2026', 'Sep 15, 2026'),
					size: '58 KB'
				},
				{
					name: localize('Φάκελος φωτογραφιών', 'Photo folder'),
					kind: 'folder',
					modified: localize('2 Σεπ 2026', 'Sep 2, 2026')
				}
			];
		if (n.includes('ληψεις') || n.includes('downloads'))
			return [
				{
					name: localize('Βεβαίωση gov.gr.pdf', 'gov.gr Certificate.pdf'),
					kind: 'pdf',
					modified: localize('Σήμερα, 09:12', 'Today, 09:12'),
					size: '142 KB'
				},
				{
					name: localize('Οδηγίες εκτυπωτή.pdf', 'Printer Guide.pdf'),
					kind: 'pdf',
					modified: localize('20 Σεπ 2026', 'Sep 20, 2026'),
					size: localize('1,2 MB', '1.2 MB')
				},
				{
					name: localize('Αρχείο.zip', 'Archive.zip'),
					kind: 'archive',
					modified: localize('11 Σεπ 2026', 'Sep 11, 2026'),
					size: localize('4,8 MB', '4.8 MB')
				}
			];
		if (
			n.includes('εικονες') ||
			n.includes('φωτογραφ') ||
			n.includes('photo') ||
			n.includes('pictures')
		)
			return [
				{
					name: localize('Διακοπές.jpg', 'Vacation.jpg'),
					kind: 'image',
					modified: localize('12 Αυγ 2026', 'Aug 12, 2026'),
					size: localize('2,1 MB', '2.1 MB')
				},
				{
					name: localize('Εγγόνια.jpg', 'Grandchildren.jpg'),
					kind: 'image',
					modified: localize('3 Αυγ 2026', 'Aug 3, 2026'),
					size: localize('1,7 MB', '1.7 MB')
				}
			];
		if (n.includes('επιφανεια') || n.includes('desktop'))
			return [
				{
					name: localize('Σημείωμα.txt', 'Note.txt'),
					kind: 'document',
					modified: localize('Σήμερα, 08:05', 'Today, 08:05'),
					size: '1 KB'
				},
				{
					name: localize('Στιγμιότυπο 2026-10-01.png', 'Screenshot 2026-10-01.png'),
					kind: 'image',
					modified: localize('1 Οκτ 2026', 'Oct 1, 2026'),
					size: '640 KB'
				}
			];
		return [
			{
				name: localize('Έγγραφο.txt', 'Document.txt'),
				kind: 'document',
				modified: localize('Χθες, 12:00', 'Yesterday, 12:00'),
				size: '2 KB'
			},
			{
				name: localize('Φωτογραφία.jpg', 'Photo.jpg'),
				kind: 'image',
				modified: localize('10 Σεπ 2026', 'Sep 10, 2026'),
				size: localize('1,3 MB', '1.3 MB')
			}
		];
	}

	const place = $derived(openFolder ? finderPlace(openFolder.id, machine.finderSubfolder) : '');
	const createdHere = $derived(
		machine.createdFiles.filter((f) => f.place === place).map((f) => f.item)
	);
	const baseItems = $derived.by((): MacSimFolderItem[] => {
		if (!openFolder) return [];
		const sub = machine.finderSubfolder;
		if (!sub) return openFolder.items ?? defaultItems(openFolder.name);
		// A folder the learner made is empty; the sample photo folder has photos.
		return fold(sub).includes('φωτογραφ') || fold(sub).includes('photo') ? defaultItems(sub) : [];
	});
	const items = $derived.by((): MacSimFolderItem[] => {
		if (!openFolder) return [];
		const gone = (i: MacSimFolderItem) =>
			machine.trash.some((f) => f.place === place && f.item.name === i.name);
		const all = [...baseItems, ...createdHere].filter((i) => !gone(i));
		const q = fold(query.trim());
		return q ? all.filter((i) => fold(i.name).includes(q)) : all;
	});

	const KIND_LABEL: Record<MacSimFolderItem['kind'], string> = {
		folder: localize('Φάκελος', 'Folder'),
		document: localize('Έγγραφο', 'Document'),
		image: localize('Εικόνα', 'Image'),
		pdf: localize('Έγγραφο PDF', 'PDF Document'),
		sheet: localize('Υπολογιστικό φύλλο', 'Spreadsheet'),
		archive: localize('Συμπιεσμένο αρχείο', 'Archive')
	};

	let selected = $state<string | null>(null);
	const selectedItem = $derived(items.find((i) => i.name === selected) ?? null);
	let itemNotice = $state('');
	/** What «Άνοιγμα» or «Πληροφορίες» shows over the folder. */
	let sheet = $state.raw<{ item: MacSimFolderItem; kind: 'open' | 'info' } | null>(null);

	function go(to: Place, emit: boolean) {
		machine.finderFolderId = to.id;
		machine.finderSubfolder = to.sub;
		selected = null;
		query = '';
		itemNotice = '';
		sheet = null;
		if (emit && to.id) onEvent('mac-folder-opened', { folderId: to.id });
	}

	function visit(to: Place, emit: boolean) {
		history = [...history.slice(0, cursor + 1), to];
		cursor = history.length - 1;
		go(to, emit);
	}
	const open = (id: string) => visit({ id, sub: null }, true);

	function back() {
		if (!canBack) return;
		cursor -= 1;
		go(history[cursor], false);
	}
	function forward() {
		if (!canForward) return;
		cursor += 1;
		go(history[cursor], false);
	}

	function openItem(item: MacSimFolderItem) {
		itemNotice = '';
		if (item.kind !== 'folder') {
			selected = item.name;
			sheet = { item, kind: 'open' };
		} else if (machine.finderSubfolder) {
			selected = item.name;
			itemNotice = localize(
				'Στην άσκηση δεν ανοίγει φάκελος πιο μέσα. Πάτησε το βέλος «Πίσω» για να γυρίσεις.',
				'The exercise does not open folders any deeper. Press the “Back” arrow to return.'
			);
		} else {
			visit({ id: machine.finderFolderId, sub: item.name }, false);
		}
	}

	/** The last change, so Edit → Undo can take it back. */
	let undo = $state.raw<{ label: string; run: () => void } | null>(null);

	function newFolder() {
		if (!openFolder) return;
		const base = localize('Νέος φάκελος', 'New folder');
		// Also unlike a trashed one, so putting that back never meets its double.
		const taken = [...baseItems, ...createdHere].map((i) => i.name);
		let name = base;
		for (let n = 2; taken.includes(name); n += 1) name = `${base} ${n}`;
		const file: MacFile = {
			place,
			item: { name, kind: 'folder', modified: localize('Μόλις τώρα', 'Just now') }
		};
		machine.createdFiles = [...machine.createdFiles, file];
		query = '';
		selected = name;
		itemNotice = localize(`Έφτιαξες τον «${name}».`, `You made “${name}”.`);
		undo = {
			label: localize('Αναίρεση: νέος φάκελος', 'Undo New Folder'),
			run: () => {
				machine.createdFiles = machine.createdFiles.filter((f) => f !== file);
				machine.putBack(file);
				// Standing inside the folder that just went away would show a place that is not there.
				if (finderPlace(machine.finderFolderId ?? '', null) === file.place) {
					history = [{ id: machine.finderFolderId, sub: null }];
					cursor = 0;
					go(history[0], false);
				}
				itemNotice = localize('Ο νέος φάκελος αφαιρέθηκε.', 'The new folder was removed.');
			}
		};
	}

	function trashSelected() {
		if (!selectedItem) return;
		const file: MacFile = { place, item: selectedItem };
		machine.moveToTrash(file);
		selected = null;
		sheet = null;
		itemNotice = localize(
			`«${file.item.name}»: πήγε στον Κάδο. Για να το φέρεις πίσω: Επεξεργασία › Αναίρεση, ή ο Κάδος στο Dock.`,
			`“${file.item.name}” is in the Trash. To bring it back: Edit › Undo, or the Trash in the Dock.`
		);
		undo = {
			label: localize('Αναίρεση: μετακίνηση στον Κάδο', 'Undo Move to Trash'),
			run: () => {
				machine.putBack(file);
				itemNotice = localize(
					`«${file.item.name}»: γύρισε στη θέση του.`,
					`“${file.item.name}” is back.`
				);
			}
		};
	}

	function info() {
		if (selectedItem) sheet = { item: selectedItem, kind: 'info' };
	}

	publishMacApp({
		get menus() {
			const none = !selectedItem;
			return [
				{
					id: 'file',
					label: localize('Αρχείο', 'File'),
					note: !openFolder
						? localize('Άνοιξε πρώτα έναν φάκελο από αριστερά.', 'First open a folder on the left.')
						: none
							? localize(
									'Για τις γκρι εντολές, διάλεξε πρώτα ένα αρχείο.',
									'For the grey commands, first select a file.'
								)
							: undefined,
					items: [
						{
							label: localize('Νέος φάκελος', 'New Folder'),
							shortcut: '⇧⌘N',
							disabled: !openFolder,
							run: newFolder
						},
						{
							label: localize('Άνοιγμα', 'Open'),
							shortcut: '⌘O',
							disabled: none,
							run: () => selectedItem && openItem(selectedItem)
						},
						{
							label: localize('Πληροφορίες', 'Get Info'),
							shortcut: '⌘I',
							disabled: none,
							run: info
						},
						{
							label: localize('Μετακίνηση στον Κάδο', 'Move to Trash'),
							shortcut: '⌘⌫',
							disabled: none,
							run: trashSelected
						}
					]
				},
				{
					id: 'edit',
					label: localize('Επεξεργασία', 'Edit'),
					items: [
						{
							label: undo?.label ?? localize('Αναίρεση', 'Undo'),
							shortcut: '⌘Z',
							disabled: !undo,
							run: () => {
								const last = undo;
								undo = null;
								last?.run();
							}
						}
					],
					note: undo
						? undefined
						: localize('Δεν υπάρχει αλλαγή για αναίρεση.', 'There is no change to undo.')
				},
				{
					id: 'view',
					label: localize('Προβολή', 'View'),
					items: [
						{
							label: localize('Ως εικονίδια', 'as Icons'),
							shortcut: '⌘1',
							checked: view === 'icons',
							run: () => (machine.finderView = 'icons')
						},
						{
							label: localize('Ως λίστα', 'as List'),
							shortcut: '⌘2',
							checked: view === 'list',
							run: () => (machine.finderView = 'list')
						},
						{
							label: localize('Γραμμή διαδρομής', 'Path Bar'),
							checked: machine.finderPathBar,
							separated: true,
							run: () => (machine.finderPathBar = !machine.finderPathBar)
						}
					]
				},
				{
					id: 'go',
					label: localize('Μετάβαση', 'Go'),
					items: [
						{
							label: localize('Πίσω', 'Back'),
							shortcut: '⌘[',
							disabled: !canBack,
							run: back
						},
						{
							label: localize('Μπροστά', 'Forward'),
							shortcut: '⌘]',
							disabled: !canForward,
							run: forward
						},
						...folders.map((f: MacSimFolder, i: number) => ({
							label: f.name,
							separated: i === 0,
							run: () => open(f.id)
						}))
					]
				}
			];
		},
		get help() {
			return localize(
				'Στο Finder βρίσκεις τα αρχεία σου. Πάτησε έναν φάκελο αριστερά. Ένα κλικ διαλέγει ένα αρχείο, δύο κλικ το ανοίγουν.',
				'Finder is where your files are. Click a folder on the left. One click selects a file, two clicks open it.'
			);
		}
	});

	const toolBtn =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-neutral-700 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0a60ff] disabled:opacity-30 disabled:hover:bg-transparent';
	const textBtn =
		'min-h-11 rounded-[8px] bg-white px-3 font-medium text-neutral-900 ring-1 ring-black/25 ring-inset hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none';
</script>

<div class="@container h-full text-[14px]">
	<div class="flex min-h-full flex-col @lg:h-full @lg:min-h-64 @lg:flex-row">
		<!-- Sidebar; in a narrow window its folders sit in a row on top -->
		<nav
			class="shrink-0 border-b border-black/10 bg-[#ebebee] p-2 @lg:w-44 @lg:space-y-3 @lg:overflow-y-auto @lg:border-r @lg:border-b-0 @lg:pt-0"
			aria-label={localize('Πλαϊνή στήλη Finder', 'Finder sidebar')}
		>
			<div class="flex flex-wrap gap-1 @lg:block">
				<p class="hidden px-2 py-1 text-[13px] font-semibold text-neutral-600 @lg:block">
					{localize('Αγαπημένα', 'Favorites')}
				</p>
				{#each folders as folder (folder.id)}
					{@const Icon = sidebarIcon(folder.name)}
					<button
						type="button"
						data-guide={`finder-${folder.id}`}
						class={cn(
							'flex min-h-11 items-center gap-2 rounded-[6px] px-2 py-1.5 text-left hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none @lg:w-full',
							openFolderId === folder.id && 'bg-black/10 font-medium hover:bg-black/10'
						)}
						aria-current={openFolderId === folder.id ? 'true' : undefined}
						data-coach={!sheet && coachFolder === folder.id
							? localize(`Ανοίξτε «${folder.name}».`, `Open ${folder.name}.`)
							: undefined}
						onclick={() => open(folder.id)}
					>
						<Icon class="h-4 w-4 shrink-0 text-[#0a60ff]" aria-hidden="true" />
						<span class="truncate">{folder.name}</span>
					</button>
				{/each}
			</div>
			{#each [{ heading: 'iCloud', label: 'iCloud Drive', Icon: Cloud, text: localize('iCloud Drive: αρχεία που κρατάει η Apple στο διαδίκτυο, για να τα βλέπεις από κάθε συσκευή σου. Στην άσκηση δεν υπάρχουν τέτοια.', 'iCloud Drive: files Apple keeps online, so you can see them on all your devices. The exercise has none.') }, { heading: localize('Θέσεις', 'Locations'), label: 'Macintosh HD', Icon: HardDrive, text: localize('Macintosh HD: ο δίσκος του υπολογιστή. Τα δικά σου αρχεία είναι στα «Αγαπημένα», δεν χρειάζεται να μπεις εδώ.', 'Macintosh HD: the disk of the computer. Your own files are under “Favorites”; you do not need to go in here.') }] as spot (spot.label)}
				<div class="hidden @lg:block">
					<p class="px-2 py-1 text-[13px] font-semibold text-neutral-600">{spot.heading}</p>
					<button
						type="button"
						class="flex min-h-11 w-full items-center gap-2 rounded-[6px] px-2 text-left text-neutral-700 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
						onclick={() => (itemNotice = spot.text)}
					>
						<spot.Icon class="h-4 w-4 shrink-0" aria-hidden="true" />
						{spot.label}
					</button>
				</div>
			{/each}
		</nav>

		<div class="relative flex min-w-0 flex-1 flex-col @lg:min-h-0">
			<!-- Toolbar -->
			<div
				class="flex shrink-0 flex-wrap items-center gap-1 border-b border-black/10 bg-[#f6f6f6] px-2 pb-1.5"
			>
				<button
					type="button"
					class={toolBtn}
					onclick={back}
					disabled={!canBack}
					aria-label={localize('Πίσω', 'Back')}><ChevronLeft class="h-4 w-4" /></button
				>
				<button
					type="button"
					class={toolBtn}
					onclick={forward}
					disabled={!canForward}
					aria-label={localize('Μπροστά', 'Forward')}><ChevronRight class="h-4 w-4" /></button
				>
				<span class="ml-1 min-w-0 truncate font-semibold text-neutral-800"
					>{machine.finderSubfolder ?? openFolder?.name ?? ''}</span
				>
				<div
					class="ml-auto flex items-center rounded-md bg-black/5 p-0.5"
					role="group"
					aria-label={localize('Προβολή', 'View')}
				>
					<button
						type="button"
						class={cn(toolBtn, 'h-10', view === 'icons' && 'bg-white shadow-sm')}
						aria-pressed={view === 'icons'}
						aria-label={localize('Προβολή ως εικονίδια', 'View as icons')}
						onclick={() => (machine.finderView = 'icons')}><LayoutGrid class="h-4 w-4" /></button
					>
					<button
						type="button"
						class={cn(toolBtn, 'h-10', view === 'list' && 'bg-white shadow-sm')}
						aria-pressed={view === 'list'}
						aria-label={localize('Προβολή ως λίστα', 'View as list')}
						onclick={() => (machine.finderView = 'list')}><List class="h-4 w-4" /></button
					>
				</div>
				<label
					class="ml-1 flex h-11 w-36 grow items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 focus-within:ring-2 focus-within:ring-[#0a60ff] @2xl:grow-0"
				>
					<Search class="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
					<input
						type="search"
						bind:value={query}
						placeholder={localize('Αναζήτηση', 'Search')}
						aria-label={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
						disabled={!openFolder}
						class="w-full min-w-0 border-0 bg-transparent p-0 text-[14px] outline-none placeholder:text-neutral-600 focus:ring-0 disabled:cursor-not-allowed"
					/>
				</label>
			</div>

			<!-- Content pane -->
			<div class="min-h-40 flex-1 bg-white @lg:min-h-0 @lg:overflow-auto">
				{#if !openFolder}
					<div
						class="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-neutral-600"
					>
						<MacFileIcon kind="folder" class="h-16 w-16" />
						<p>
							{localize(
								'Διάλεξε έναν φάκελο από τα «Αγαπημένα» στα αριστερά.',
								'Choose a folder from “Favorites” on the left.'
							)}
						</p>
					</div>
				{:else if items.length === 0}
					<p class="p-6 text-center text-neutral-600">
						{query.trim()
							? localize(
									`Τίποτα για «${query.trim()}» σε αυτόν τον φάκελο.`,
									`Nothing for “${query.trim()}” in this folder.`
								)
							: localize('Ο φάκελος είναι άδειος.', 'The folder is empty.')}
					</p>
				{:else if view === 'list'}
					<table class="w-full border-collapse text-left">
						<thead class="sticky top-0 bg-white text-[13px] text-neutral-600">
							<tr class="border-b border-black/10">
								<th class="px-3 py-1.5 font-medium">{localize('Όνομα', 'Name')}</th>
								<th class="hidden px-3 py-1.5 font-medium @2xl:table-cell"
									>{localize('Ημερομηνία τροποποίησης', 'Date modified')}</th
								>
								<th class="px-3 py-1.5 font-medium">{localize('Μέγεθος', 'Size')}</th>
							</tr>
						</thead>
						<tbody>
							{#each items as item, i (item.name)}
								<tr
									class={cn(
										'cursor-default',
										selected === item.name
											? 'bg-[#0a60ff] text-white'
											: i % 2
												? 'bg-neutral-50'
												: 'bg-white'
									)}
								>
									<td class="px-3">
										<button
											type="button"
											class="flex min-h-11 w-full items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
											aria-pressed={selected === item.name}
											onclick={() => (selected = item.name)}
											ondblclick={() => openItem(item)}
											aria-label={`${item.name}, ${KIND_LABEL[item.kind]}`}
										>
											<MacFileIcon kind={item.kind} class="h-5 w-5 shrink-0" /><span
												class="break-words">{item.name}</span
											>
										</button>
									</td>
									<td
										class="hidden px-3 py-1 @2xl:table-cell {selected === item.name
											? 'text-white/80'
											: 'text-neutral-600'}">{item.modified ?? '--'}</td
									>
									<td
										class="px-3 py-1 tabular-nums {selected === item.name
											? 'text-white/80'
											: 'text-neutral-600'}"
										>{item.kind === 'folder' ? '--' : (item.size ?? '--')}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				{:else}
					<div class="grid grid-cols-2 gap-3 p-4 @md:grid-cols-3 @2xl:grid-cols-4">
						{#each items as item (item.name)}
							<button
								type="button"
								class={cn(
									'flex flex-col items-center gap-1 rounded-lg p-2 text-center focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
									selected === item.name ? 'bg-black/10' : 'hover:bg-black/5'
								)}
								aria-pressed={selected === item.name}
								onclick={() => (selected = item.name)}
								ondblclick={() => openItem(item)}
								aria-label={`${item.name}, ${KIND_LABEL[item.kind]}`}
							>
								<MacFileIcon kind={item.kind} class="h-16 w-16" />
								<span class="line-clamp-2 text-[13px] break-words text-neutral-700"
									>{item.name}</span
								>
							</button>
						{/each}
					</div>
				{/if}
			</div>

			{#if selectedItem && !sheet}
				<!-- The same commands as in the menu «Αρχείο», next to the file they act on -->
				<div
					class="flex shrink-0 flex-wrap items-center gap-2 border-t border-black/10 bg-[#f6f6f6] px-3 py-1.5"
				>
					<button type="button" class={textBtn} onclick={() => openItem(selectedItem)}
						>{localize('Άνοιγμα', 'Open')}</button
					>
					<button type="button" class={textBtn} onclick={info}
						>{localize('Πληροφορίες', 'Info')}</button
					>
					<button type="button" class={textBtn} onclick={trashSelected}
						>{localize('Στον Κάδο', 'To Trash')}</button
					>
				</div>
			{/if}
			{#if itemNotice}
				<p
					class="shrink-0 border-t border-black/10 bg-sky-50 px-3 py-2 text-[14px] text-sky-950"
					role="status"
					aria-live="polite"
				>
					{itemNotice}
				</p>
			{/if}
			{#if machine.finderPathBar}
				<div
					class="flex shrink-0 flex-wrap items-center gap-1 border-t border-black/10 bg-[#f6f6f6] px-3 py-1 text-[13px] text-neutral-600"
					data-testid="mac-path-bar"
				>
					<span class="hidden items-center gap-1 @2xl:flex">
						<HardDrive class="h-3 w-3" aria-hidden="true" />Macintosh HD
						<span aria-hidden="true">›</span>{localize('Χρήστες', 'Users')}
						<span aria-hidden="true">›</span>
					</span>
					<span>{localize('Μαθητής', 'Student')}</span>
					{#each [openFolder?.name, machine.finderSubfolder].filter(Boolean) as part (part)}
						<span aria-hidden="true">›</span><span class="font-medium text-neutral-800">{part}</span
						>
					{/each}
					{#if openFolder}
						<span class="ml-auto tabular-nums"
							>{items.length}
							{localize(
								items.length === 1 ? 'στοιχείο' : 'στοιχεία',
								items.length === 1 ? 'item' : 'items'
							)}</span
						>
					{/if}
				</div>
			{/if}

			{#if sheet}
				{@const { item, kind } = sheet}
				<div
					class="absolute inset-0 flex flex-col items-center gap-2 overflow-y-auto bg-white p-4 text-center"
					role="group"
					aria-label={item.name}
					data-testid="mac-file-sheet"
				>
					<MacFileIcon kind={item.kind} class="h-20 w-20 shrink-0" />
					<p class="text-base font-semibold break-words">{item.name}</p>
					{#if kind === 'open'}
						<p class="max-w-sm text-[15px] leading-relaxed">
							{localize(
								'Το αρχείο άνοιξε. Σε πραγματικό Mac, εδώ θα έβλεπες το περιεχόμενό του.',
								'The file is open. On a real Mac, you would see its contents here.'
							)}
						</p>
					{:else}
						<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-left text-[15px]">
							{#each [[localize('Είδος', 'Kind'), KIND_LABEL[item.kind]], [localize('Μέγεθος', 'Size'), item.size ?? '--'], [localize('Τροποποίηση', 'Modified'), item.modified ?? '--'], [localize('Θέση', 'Where'), machine.finderSubfolder ?? openFolder?.name ?? '--']] as [term, value] (term)}
								<dt class="text-neutral-600">{term}</dt>
								<dd>{value}</dd>
							{/each}
						</dl>
					{/if}
					<button
						type="button"
						class={cn(textBtn, 'mt-2 shrink-0 px-6')}
						data-coach={coachFolder
							? localize('Κλείστε την προεπισκόπηση.', 'Close the preview.')
							: undefined}
						onclick={() => (sheet = null)}
						{@attach (node) => node.focus()}>{localize('Κλείσιμο αρχείου', 'Close file')}</button
					>
				</div>
			{/if}
		</div>
	</div>
</div>
