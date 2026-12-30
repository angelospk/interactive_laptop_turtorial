<script lang="ts">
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
	import type { MacState } from '../macState.svelte';
	import MacFileIcon from '../MacFileIcon.svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Finder: toolbar (back/forward, view switcher, search), the «Αγαπημένα»
	 * sidebar with the lesson's folders, a list or icon view of the folder's
	 * contents with Name / Date modified / Size columns, and the path bar at the
	 * bottom. Opening a folder from the sidebar emits `mac-folder-opened{folderId}`
	 * — the mac equivalent of navigating in File Explorer. Which folder is open
	 * (and the view) lives in the host-owned machine state, so it survives
	 * switching to another app and back.
	 */
	let {
		folders = [],
		machine,
		onEvent
	} = $props<{
		folders?: MacSimFolder[];
		machine?: MacState;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
	}>();

	// Without a host state (older callers/tests) keep the selection locally.
	let localFolderId = $state<string | null>(null);
	let localView = $state<'list' | 'icons'>('list');
	const openFolderId = $derived(machine ? machine.finderFolderId : localFolderId);
	const view = $derived(machine ? machine.finderView : localView);
	function setFolder(id: string | null) {
		if (machine) machine.finderFolderId = id;
		else localFolderId = id;
	}
	function setView(v: 'list' | 'icons') {
		if (machine) machine.finderView = v;
		else localView = v;
	}

	const openFolder = $derived(folders.find((f: MacSimFolder) => f.id === openFolderId) ?? null);

	// Back/forward history over sidebar picks (null = the start page). Seeded
	// once from whatever folder was open when the window (re)appeared.
	let history = $state<(string | null)[]>([machine ? machine.finderFolderId : null]);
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
	function defaultItems(folder: MacSimFolder): MacSimFolderItem[] {
		const n = fold(folder.name);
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
		if (n.includes('εικονες') || n.includes('φωτογραφ') || n.includes('pictures'))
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

	const items = $derived.by((): MacSimFolderItem[] => {
		if (!openFolder) return [];
		const all: MacSimFolderItem[] = openFolder.items ?? defaultItems(openFolder);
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
	let itemNotice = $state('');

	function go(id: string | null, emit: boolean) {
		setFolder(id);
		selected = null;
		query = '';
		itemNotice = '';
		if (emit && id) onEvent('mac-folder-opened', { folderId: id });
	}

	function open(id: string) {
		history = [...history.slice(0, cursor + 1), id];
		cursor = history.length - 1;
		go(id, true);
	}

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
		selected = item.name;
		itemNotice =
			item.kind === 'folder'
				? localize(
						`«${item.name}»: υποφάκελος. Σε αυτή την άσκηση ανοίγουν μόνο οι φάκελοι της πλαϊνής στήλης.`,
						`“${item.name}”: subfolder. In this exercise only folders in the sidebar open.`
					)
				: localize(
						`«${item.name}» (${KIND_LABEL[item.kind]}): θα άνοιγε στο αντίστοιχο πρόγραμμα. Δεν χρειάζεται στο μάθημα.`,
						`“${item.name}” (${KIND_LABEL[item.kind]}): it would open in the matching app. Not needed in the lesson.`
					);
	}

	const toolBtn =
		'flex h-8 w-8 items-center justify-center rounded-md text-neutral-600 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a60ff] disabled:opacity-30 disabled:hover:bg-transparent';
</script>

<div class="flex h-full min-h-64 flex-col text-[13px]">
	<div class="flex min-h-0 flex-1">
		<!-- Sidebar -->
		<nav
			class="w-44 shrink-0 space-y-3 overflow-y-auto border-r border-black/10 bg-[#ebebee] p-2 pt-0"
			aria-label={localize('Πλαϊνή στήλη Finder', 'Finder sidebar')}
		>
			<div>
				<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">
					{localize('Αγαπημένα', 'Favorites')}
				</p>
				{#each folders as folder (folder.id)}
					{@const Icon = sidebarIcon(folder.name)}
					<button
						type="button"
						data-guide={`finder-${folder.id}`}
						class={cn(
							'flex min-h-9 w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							openFolderId === folder.id && 'bg-black/10 font-medium hover:bg-black/10'
						)}
						aria-current={openFolderId === folder.id ? 'true' : undefined}
						onclick={() => open(folder.id)}
					>
						<Icon class="h-4 w-4 shrink-0 text-[#0a60ff]" aria-hidden="true" />
						<span class="truncate">{folder.name}</span>
					</button>
				{/each}
			</div>
			<div aria-label="iCloud">
				<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">iCloud</p>
				<p
					class="flex items-center gap-2 px-2 py-1.5 text-neutral-500"
					title={localize(
						'Αρχεία στο cloud της Apple — δεν χρειάζονται στο μάθημα',
						'Files in Apple’s cloud — not needed in the lesson'
					)}
				>
					<Cloud class="h-4 w-4" aria-hidden="true" /> iCloud Drive
				</p>
			</div>
			<div aria-label={localize('Θέσεις', 'Locations')}>
				<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">
					{localize('Θέσεις', 'Locations')}
				</p>
				<p
					class="flex items-center gap-2 px-2 py-1.5 text-neutral-500"
					title={localize(
						'Ο δίσκος του υπολογιστή — δεν χρειάζεται στο μάθημα',
						'The computer’s disk — not needed in the lesson'
					)}
				>
					<HardDrive class="h-4 w-4" aria-hidden="true" /> Macintosh HD
				</p>
			</div>
		</nav>

		<div class="flex min-w-0 flex-1 flex-col">
			<!-- Toolbar -->
			<div
				class="flex shrink-0 items-center gap-1 border-b border-black/10 bg-[#f6f6f6] px-2 pb-1.5"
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
				<span class="ml-2 truncate font-semibold text-neutral-700">{openFolder?.name ?? ''}</span>
				<div
					class="ml-auto flex items-center rounded-md bg-black/5 p-0.5"
					role="group"
					aria-label={localize('Προβολή', 'View')}
				>
					<button
						type="button"
						class={cn(toolBtn, 'h-7 w-8', view === 'icons' && 'bg-white shadow-sm')}
						aria-pressed={view === 'icons'}
						aria-label={localize('Προβολή ως εικονίδια', 'View as icons')}
						onclick={() => setView('icons')}><LayoutGrid class="h-4 w-4" /></button
					>
					<button
						type="button"
						class={cn(toolBtn, 'h-7 w-8', view === 'list' && 'bg-white shadow-sm')}
						aria-pressed={view === 'list'}
						aria-label={localize('Προβολή ως λίστα', 'View as list')}
						onclick={() => setView('list')}><List class="h-4 w-4" /></button
					>
				</div>
				<label
					class="ml-1 flex h-8 w-36 items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 focus-within:ring-2 focus-within:ring-[#0a60ff]"
				>
					<Search class="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
					<input
						type="search"
						bind:value={query}
						placeholder={localize('Αναζήτηση', 'Search')}
						aria-label={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
						disabled={!openFolder}
						class="w-full min-w-0 border-0 bg-transparent p-0 text-[13px] outline-none placeholder:text-neutral-500 focus:ring-0 disabled:cursor-not-allowed"
					/>
				</label>
			</div>

			<!-- Content pane -->
			<div class="min-h-0 flex-1 overflow-auto bg-white">
				{#if !openFolder}
					<div
						class="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-neutral-500"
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
					<p class="p-6 text-center text-neutral-500">
						{query.trim()
							? localize(
									`Τίποτα για «${query.trim()}» σε αυτόν τον φάκελο.`,
									`Nothing for “${query.trim()}” in this folder.`
								)
							: localize('Ο φάκελος είναι άδειος.', 'The folder is empty.')}
					</p>
				{:else if view === 'list'}
					<table class="w-full border-collapse text-left">
						<thead class="sticky top-0 bg-white text-[11px] text-neutral-500">
							<tr class="border-b border-black/10">
								<th class="px-3 py-1.5 font-medium">{localize('Όνομα', 'Name')}</th>
								<th class="hidden px-3 py-1.5 font-medium sm:table-cell"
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
									<td class="px-3 py-1">
										<button
											type="button"
											class="flex w-full items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
											onclick={() => (selected = item.name)}
											ondblclick={() => openItem(item)}
											aria-label={`${item.name}, ${KIND_LABEL[item.kind]}`}
										>
											<MacFileIcon kind={item.kind} class="h-5 w-5 shrink-0" /><span
												class="truncate">{item.name}</span
											>
										</button>
									</td>
									<td
										class="hidden px-3 py-1 sm:table-cell {selected === item.name
											? 'text-white/80'
											: 'text-neutral-500'}">{item.modified ?? '--'}</td
									>
									<td
										class="px-3 py-1 tabular-nums {selected === item.name
											? 'text-white/80'
											: 'text-neutral-500'}"
										>{item.kind === 'folder' ? '--' : (item.size ?? '--')}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				{:else}
					<div class="grid grid-cols-3 gap-3 p-4 sm:grid-cols-4">
						{#each items as item (item.name)}
							<button
								type="button"
								class={cn(
									'flex flex-col items-center gap-1 rounded-lg p-2 text-center focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
									selected === item.name ? 'bg-black/10' : 'hover:bg-black/5'
								)}
								onclick={() => (selected = item.name)}
								ondblclick={() => openItem(item)}
								aria-label={`${item.name}, ${KIND_LABEL[item.kind]}`}
							>
								<MacFileIcon kind={item.kind} class="h-16 w-16" />
								<span class="line-clamp-2 text-xs break-all text-neutral-700">{item.name}</span>
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Path bar + notices -->
			<div
				class="flex shrink-0 items-center gap-1 border-t border-black/10 bg-[#f6f6f6] px-3 py-1 text-[11px] text-neutral-500"
			>
				<HardDrive class="h-3 w-3" aria-hidden="true" /><span>Macintosh HD</span>
				<span aria-hidden="true">›</span><span>{localize('Χρήστες', 'Users')}</span>
				<span aria-hidden="true">›</span><span>{localize('Μαθητής', 'Student')}</span>
				{#if openFolder}
					<span aria-hidden="true">›</span><span class="font-medium text-neutral-700"
						>{openFolder.name}</span
					>
					<span class="ml-auto tabular-nums"
						>{items.length}
						{localize(
							items.length === 1 ? 'στοιχείο' : 'στοιχεία',
							items.length === 1 ? 'item' : 'items'
						)}</span
					>
				{/if}
			</div>
			{#if itemNotice}
				<p
					class="shrink-0 border-t border-black/10 bg-sky-50 px-3 py-1.5 text-xs text-sky-900"
					role="status"
					aria-live="polite"
				>
					{itemNotice}
				</p>
			{/if}
		</div>
	</div>
</div>
