<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as ContextMenu from '$lib/components/ui/context-menu';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import {
		Folder,
		FileText,
		Image as ImageIcon,
		Trash2,
		Edit,
		Copy,
		ClipboardPaste,
		ArrowLeft,
		Scissors,
		Search,
		ChevronRight,
		Monitor,
		Download
	} from 'lucide-svelte';
	import AppIcon from '$lib/components/desktop/AppIcon.svelte';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import { localize } from '$lib/i18n/ui';

	let { initialFiles = [], onAction } = $props<{
		initialFiles?: FileSystemItem[];
		config?: Record<string, unknown>;
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();

	type ItemType = 'folder' | 'image' | 'text';
	type FileSystemItem = {
		id: string;
		name: string;
		type: ItemType;
		parentId: string | null;
	};

	// Default items if none provided
	const defaultItems: FileSystemItem[] = [
		{ id: '1', name: localize('Έγγραφα', 'Documents'), type: 'folder', parentId: 'root' },
		{ id: '2', name: localize('Εικόνες', 'Pictures'), type: 'folder', parentId: 'root' },
		{
			id: '3',
			name: localize('Λίστα Ψώνια.txt', 'Shopping List.txt'),
			type: 'text',
			parentId: 'root'
		},
		{ id: '4', name: localize('Διακοπές.jpg', 'Holidays.jpg'), type: 'image', parentId: 'root' },
		{ id: '5', name: localize('Συνταγή Κέικ.txt', 'Cake Recipe.txt'), type: 'text', parentId: '1' },
		{ id: '6', name: localize('Γάτα.jpg', 'Cat.jpg'), type: 'image', parentId: '2' }
	];

	let items = $state<FileSystemItem[]>(initialFiles.length > 0 ? initialFiles : defaultItems);

	let currentFolderId = $state<string>('root');
	let clipboard = $state<{ id: string; action: 'copy' | 'cut' } | null>(null);
	let selectedItemId = $state<string | null>(null);
	let isRenaming = $state(false);
	let isCreatingFolder = $state(false);
	let folderJustCreated = $state(false);
	let newItemName = $state('');

	// Get fullscreen portal target when in fullscreen mode (client-side only)
	let portalTarget = $state<HTMLElement | undefined>(undefined);
	// Update portal target reactively based on fullscreen state
	function updatePortalTarget() {
		const fullscreenEl = document.fullscreenElement;
		if (fullscreenEl) {
			portalTarget = document.getElementById('fullscreen-portal-target') || undefined;
		} else {
			portalTarget = undefined;
		}
	}

	onMount(updatePortalTarget);

	// The search box filters what is on screen (name contains, accent-insensitive),
	// the way the real Explorer narrows the folder you are in.
	let searchQuery = $state('');
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	let currentItems = $derived(
		items.filter(
			(i) =>
				i.parentId === currentFolderId &&
				(!searchQuery.trim() || fold(i.name).includes(fold(searchQuery.trim())))
		)
	);

	// Navigation pane: the usual Quick-access folders. Those that exist in this
	// lesson's file system open; the others explain themselves in the status bar.
	let paneNotice = $state('');
	const QUICK_ACCESS = [
		{
			name: localize('Επιφάνεια εργασίας', 'Desktop'),
			match: ['Επιφάνεια εργασίας', 'Desktop'],
			icon: Monitor,
			color: 'text-sky-600'
		},
		{
			name: localize('Λήψεις', 'Downloads'),
			match: ['Λήψεις', 'Downloads'],
			icon: Download,
			color: 'text-emerald-600'
		},
		{
			name: localize('Έγγραφα', 'Documents'),
			match: ['Έγγραφα', 'Documents'],
			icon: FileText,
			color: 'text-blue-500'
		},
		{
			name: localize('Εικόνες', 'Pictures'),
			match: ['Εικόνες', 'Pictures'],
			icon: ImageIcon,
			color: 'text-purple-500'
		}
	];
	function openQuickAccess(entry: (typeof QUICK_ACCESS)[number]) {
		const folder = items.find((i) => i.type === 'folder' && entry.match.includes(i.name));
		if (folder) {
			paneNotice = '';
			navigate(folder.id);
		} else {
			paneNotice = localize(
				`Ο φάκελος «${entry.name}» είναι άδειος σε αυτή την άσκηση.`,
				`The "${entry.name}" folder is empty in this exercise.`
			);
		}
	}
	let currentPath = $derived(getPath(currentFolderId));

	function getPath(folderId: string): { id: string; name: string }[] {
		const rootName = localize('Υπολογιστής', 'This PC');
		if (folderId === 'root') return [{ id: 'root', name: rootName }];
		const folder = items.find((i) => i.id === folderId);
		if (!folder) return [{ id: 'root', name: rootName }];
		if (folder.parentId === 'root') {
			return [
				{ id: 'root', name: rootName },
				{ id: folder.id, name: folder.name }
			];
		}
		return [
			{ id: 'root', name: '...' },
			{ id: folder.id, name: folder.name }
		];
	}

	function navigate(folderId: string) {
		currentFolderId = folderId;
		selectedItemId = null;
		searchQuery = '';
		onAction('navigate', { folderId });
	}

	function goUp() {
		if (currentFolderId === 'root') return;
		const folder = items.find((i) => i.id === currentFolderId);
		if (folder && folder.parentId) {
			navigate(folder.parentId);
		} else {
			navigate('root');
		}
	}

	function createFolder() {
		if (newItemName.trim()) {
			folderJustCreated = true;
			const newFolder = {
				id: crypto.randomUUID(),
				name: newItemName,
				type: 'folder' as const,
				parentId: currentFolderId
			};
			items.push(newFolder);

			// Close dialog first
			isCreatingFolder = false;

			toast.success(
				localize(
					`Ο φάκελος '${newItemName}' δημιουργήθηκε!`,
					`The folder '${newItemName}' was created!`
				)
			);
			onAction('create-folder', { name: newItemName });
			newItemName = '';
			// Reset guard after reactivity settles
			setTimeout(() => {
				folderJustCreated = false;
			}, 100);
		}
	}

	function deleteItem() {
		if (!selectedItemId) return;
		const item = items.find((i) => i.id === selectedItemId);
		if (item) {
			items = items.filter((i) => i.id !== selectedItemId && i.parentId !== selectedItemId);
			toast.info(localize(`Το '${item.name}' διαγράφηκε.`, `'${item.name}' was deleted.`));
			onAction('delete', { name: item.name });
			selectedItemId = null;
		}
	}

	function renameItem() {
		if (!selectedItemId || !newItemName.trim()) return;
		const item = items.find((i) => i.id === selectedItemId);
		if (item) {
			const oldName = item.name;
			item.name = newItemName;

			// Close dialog first
			isRenaming = false;

			toast.success(localize('Μετονομασία επιτυχής!', 'Renamed successfully!'));
			onAction('rename', { oldName, newName: newItemName });
			newItemName = '';
		}
	}

	function copyItem(cut = false) {
		if (!selectedItemId) return;
		clipboard = { id: selectedItemId, action: cut ? 'cut' : 'copy' };
		toast.info(
			localize(cut ? 'Αποκοπή αρχείου.' : 'Αντιγραφή αρχείου.', cut ? 'File cut.' : 'File copied.')
		);
		onAction(cut ? 'cut' : 'copy', { id: selectedItemId });
	}

	function pasteItem() {
		if (!clipboard) return;
		const clip = clipboard;
		const item = items.find((i) => i.id === clip.id);
		if (item) {
			if (clip.action === 'cut') {
				item.parentId = currentFolderId;
				toast.success(localize('Μετακίνηση ολοκληρώθηκε!', 'Move complete!'));
				onAction('paste-cut', { name: item.name, targetFolderId: currentFolderId });
			} else {
				// Only add "Copy" suffix if pasting in the same folder
				let newName = item.name;
				if (item.parentId === currentFolderId) {
					newName = item.name + localize(' (Αντίγραφο)', ' (Copy)');
				}

				items.push({
					...item,
					id: crypto.randomUUID(),
					parentId: currentFolderId,
					name: newName
				});
				toast.success(localize('Επικόλληση ολοκληρώθηκε!', 'Paste complete!'));
				onAction('paste-copy', { name: item.name });
			}

			if (clipboard.action === 'cut') clipboard = null;
		}
	}

	function handleDragStart(e: DragEvent, id: string) {
		e.dataTransfer?.setData('text/plain', id);
		e.dataTransfer!.effectAllowed = 'move';
	}

	function handleDrop(e: DragEvent, targetFolderId: string) {
		e.preventDefault();
		const draggedId = e.dataTransfer?.getData('text/plain');
		if (draggedId && draggedId !== targetFolderId) {
			const item = items.find((i) => i.id === draggedId);
			if (item) {
				item.parentId = targetFolderId;
				toast.success(localize(`Το '${item.name}' μετακινήθηκε.`, `'${item.name}' was moved.`));
				onAction('drag-drop', { name: item.name, targetFolderId });
			}
		}
	}
</script>

<svelte:document onfullscreenchange={updatePortalTarget} />

<div class="flex h-full flex-col overflow-hidden bg-white">
	<!-- Command Bar (Win11 style) -->
	<div class="flex items-center gap-1 border-b bg-[#f7f9fc] px-2 py-1.5">
		<Button
			data-guide="explorer-new-folder"
			variant="ghost"
			size="sm"
			class="gap-2 rounded-md text-slate-700 hover:bg-slate-200/70"
			onclick={() => {
				if (!folderJustCreated) {
					isCreatingFolder = true;
					newItemName = '';
				}
			}}
		>
			<AppIcon id="folder" class="h-5 w-5" />
			{localize('Νέος Φάκελος', 'New folder')}
		</Button>
		<div class="mx-1 h-6 w-px bg-slate-300"></div>
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-md hover:bg-slate-200/70"
			title={localize('Αποκοπή', 'Cut')}
			data-guide="explorer-cut"
			onclick={() => copyItem(true)}
			disabled={!selectedItemId}
		>
			<Scissors class="h-4 w-4" />
		</Button>
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-md hover:bg-slate-200/70"
			title={localize('Αντιγραφή', 'Copy')}
			data-guide="explorer-copy"
			onclick={() => copyItem(false)}
			disabled={!selectedItemId}
		>
			<Copy class="h-4 w-4" />
		</Button>
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-md hover:bg-slate-200/70"
			title={localize('Επικόλληση', 'Paste')}
			data-guide="explorer-paste"
			onclick={pasteItem}
			disabled={!clipboard}
		>
			<ClipboardPaste class="h-4 w-4" />
		</Button>
		<div class="mx-1 h-6 w-px bg-slate-300"></div>
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-md hover:bg-slate-200/70"
			title={localize('Μετονομασία', 'Rename')}
			data-guide="explorer-rename"
			onclick={() => {
				if (selectedItemId) {
					isRenaming = true;
					const i = items.find((x) => x.id === selectedItemId);
					if (i) newItemName = i.name;
				}
			}}
			disabled={!selectedItemId}
		>
			<Edit class="h-4 w-4" />
		</Button>
		<Button
			variant="ghost"
			size="icon"
			title={localize('Διαγραφή', 'Delete')}
			data-guide="explorer-delete"
			class="h-8 w-8 rounded-md text-red-600 hover:bg-slate-200/70 hover:text-red-700"
			onclick={deleteItem}
			disabled={!selectedItemId}
		>
			<Trash2 class="h-4 w-4" />
		</Button>
	</div>

	<!-- Address Bar -->
	<div class="flex items-center gap-1.5 border-b bg-[#eef3fa] px-2 py-1.5">
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-full hover:bg-slate-200"
			onclick={goUp}
			disabled={currentFolderId === 'root'}
			title={localize('Πίσω', 'Back')}
			aria-label={localize('Πίσω', 'Back')}
		>
			<ArrowLeft class="h-5 w-5" />
		</Button>
		<div class="flex h-8 flex-1 items-center gap-0.5 rounded-md border bg-white px-2 text-sm">
			<AppIcon id="this-pc" class="mr-1 h-4 w-4 shrink-0" />
			{#each currentPath as part, i (i)}
				{#if i > 0}
					<ChevronRight class="h-3.5 w-3.5 shrink-0 text-slate-400" />
				{/if}
				<button
					class="rounded px-1.5 py-0.5 text-slate-700 hover:bg-slate-100"
					onclick={() => navigate(part.id)}
				>
					{part.name}
				</button>
			{/each}
		</div>
		<!-- Search box: filters the current folder -->
		<div
			class="flex h-8 w-56 shrink-0 items-center gap-1.5 rounded-md border bg-white px-2 focus-within:ring-2 focus-within:ring-blue-500"
		>
			<Search class="h-3.5 w-3.5 shrink-0 text-slate-400" />
			<input
				class="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
				placeholder={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
				aria-label={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
				bind:value={searchQuery}
			/>
		</div>
	</div>

	<!-- Content Area with decorative navigation pane -->
	<div class="flex min-h-0 flex-1">
		<!-- Navigation pane: Quick access, like Windows 11 -->
		<nav
			class="hidden w-48 shrink-0 border-r bg-slate-50/70 px-1.5 py-2 sm:block"
			aria-label={localize('Γρήγορη πρόσβαση', 'Quick access')}
		>
			<p class="px-2 pb-1 text-xs font-semibold text-slate-600">
				{localize('Γρήγορη πρόσβαση', 'Quick access')}
			</p>
			<div class="space-y-0.5 text-sm text-slate-700">
				<button
					type="button"
					class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-200/70 {currentFolderId ===
					'root'
						? 'bg-slate-200/70'
						: ''}"
					onclick={() => navigate('root')}
					aria-label={localize('Γρήγορη πρόσβαση: Υπολογιστής', 'Quick access: This PC')}
				>
					<AppIcon id="this-pc" class="h-5 w-5 shrink-0" />
					<span class="truncate">{localize('Υπολογιστής', 'This PC')}</span>
				</button>
				{#each QUICK_ACCESS as entry (entry.name)}
					{@const folder = items.find((i) => i.type === 'folder' && entry.match.includes(i.name))}
					<button
						type="button"
						class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-200/70 {folder &&
						folder.id === currentFolderId
							? 'bg-slate-200/70'
							: ''}"
						onclick={() => openQuickAccess(entry)}
						aria-label={localize(`Γρήγορη πρόσβαση: ${entry.name}`, `Quick access: ${entry.name}`)}
					>
						<entry.icon class="h-4 w-4 shrink-0 {entry.color}" />
						<span class="truncate">{entry.name}</span>
					</button>
				{/each}
			</div>
		</nav>

		<ContextMenu.Root>
			<ContextMenu.Trigger class="flex-1 overflow-y-auto p-4">
				<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					data-guide="explorer-files"
					class="grid min-h-full grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] content-start gap-2"
					ondragover={(e) => e.preventDefault()}
					ondrop={(e) => handleDrop(e, currentFolderId)}
				>
					{#each currentItems as item (item.id)}
						<ContextMenu.Root>
							<ContextMenu.Trigger>
								<div
									class="group flex cursor-pointer flex-col items-center gap-1.5 rounded-md border border-transparent p-3 transition-colors hover:bg-slate-100"
									class:bg-blue-100={selectedItemId === item.id}
									class:border-blue-300={selectedItemId === item.id}
									role="button"
									tabindex="0"
									onkeydown={(e) => {
										if (e.key !== 'Enter' && e.key !== ' ') return;
										e.preventDefault();
										selectedItemId = item.id;
										onAction('select-file', { id: item.id });
										if (e.key === 'Enter' && item.type === 'folder') navigate(item.id);
									}}
									onclick={(e) => {
										e.stopPropagation();
										selectedItemId = item.id;
										onAction('select-file', { id: item.id });
									}}
									ondblclick={() => {
										if (item.type === 'folder') navigate(item.id);
									}}
									draggable="true"
									ondragstart={(e) => handleDragStart(e, item.id)}
									ondragover={(e) => {
										if (item.type === 'folder') e.preventDefault();
									}}
									ondrop={(e) => {
										if (item.type === 'folder') {
											e.stopPropagation();
											handleDrop(e, item.id);
										}
									}}
								>
									<AppIcon
										id={item.type === 'folder' ? 'folder' : `file-${item.type}`}
										class="h-14 w-14"
									/>
									<span
										class="line-clamp-2 text-center text-sm leading-tight break-all text-slate-700"
									>
										{item.name}
									</span>
								</div>
							</ContextMenu.Trigger>
							<ContextMenu.Content>
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										if (item.type === 'folder') navigate(item.id);
									}}
								>
									<Folder class="mr-2 h-4 w-4" />
									{localize('Άνοιγμα', 'Open')}
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										copyItem(true);
									}}
								>
									<Scissors class="mr-2 h-4 w-4" />
									{localize('Αποκοπή', 'Cut')}
								</ContextMenu.Item>
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										copyItem(false);
									}}
								>
									<Copy class="mr-2 h-4 w-4" />
									{localize('Αντιγραφή', 'Copy')}
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										isRenaming = true;
										newItemName = item.name;
									}}
								>
									<Edit class="mr-2 h-4 w-4" />
									{localize('Μετονομασία', 'Rename')}
								</ContextMenu.Item>
								<ContextMenu.Item
									class="text-red-600"
									onclick={() => {
										selectedItemId = item.id;
										deleteItem();
									}}
								>
									<Trash2 class="mr-2 h-4 w-4" />
									{localize('Διαγραφή', 'Delete')}
								</ContextMenu.Item>
							</ContextMenu.Content>
						</ContextMenu.Root>
					{/each}

					<!-- Empty State -->
					{#if currentItems.length === 0}
						<div
							class="col-span-full flex flex-col items-center justify-center py-12 text-slate-400"
						>
							<Folder class="mb-4 h-16 w-16 opacity-20" />
							<p>
								{searchQuery.trim()
									? localize(
											`Δεν βρέθηκε τίποτα για «${searchQuery.trim()}»`,
											`Nothing found for "${searchQuery.trim()}"`
										)
									: localize('Ο φάκελος είναι άδειος', 'This folder is empty')}
							</p>
						</div>
					{/if}
				</div>
			</ContextMenu.Trigger>
			<ContextMenu.Content>
				<ContextMenu.Item
					onclick={() => {
						if (!folderJustCreated) {
							isCreatingFolder = true;
							newItemName = '';
						}
					}}
				>
					<Folder class="mr-2 h-4 w-4" />
					{localize('Νέος Φάκελος', 'New folder')}
				</ContextMenu.Item>
				<ContextMenu.Item onclick={pasteItem} disabled={!clipboard}>
					<ClipboardPaste class="mr-2 h-4 w-4" />
					{localize('Επικόλληση', 'Paste')}
				</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	</div>

	<!-- Status Bar (display only) -->
	<div
		class="flex shrink-0 items-center gap-3 border-t bg-slate-50 px-3 py-1 text-xs text-slate-500"
	>
		<span>
			{localize(
				`${currentItems.length} ${currentItems.length === 1 ? 'στοιχείο' : 'στοιχεία'}`,
				`${currentItems.length} ${currentItems.length === 1 ? 'item' : 'items'}`
			)}
		</span>
		{#if selectedItemId}
			<span class="border-l border-slate-300 pl-3"
				>{localize('1 επιλεγμένο στοιχείο', '1 selected item')}</span
			>
		{/if}
		{#if paneNotice}
			<span class="ml-auto text-slate-600" role="status">{paneNotice}</span>
		{/if}
	</div>

	<!-- Dialogs -->
	<Dialog.Root bind:open={isCreatingFolder}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Δημιουργία Φακέλου', 'Create Folder')}</Dialog.Title>
			</Dialog.Header>
			<Input
				bind:value={newItemName}
				placeholder={localize('Όνομα φακέλου...', 'Folder name...')}
				onkeydown={(e) => e.key === 'Enter' && createFolder()}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (isCreatingFolder = false)}
					>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button onclick={createFolder}>{localize('Δημιουργία', 'Create')}</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={isRenaming}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Μετονομασία', 'Rename')}</Dialog.Title>
			</Dialog.Header>
			<Input
				bind:value={newItemName}
				placeholder={localize('Νέο όνομα...', 'New name...')}
				onkeydown={(e) => e.key === 'Enter' && renameItem()}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (isRenaming = false)}
					>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button onclick={renameItem}>{localize('Αποθήκευση', 'Save')}</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
