<script lang="ts">
	import { uuid } from '$lib/uuid';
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
		Home,
		Scissors,
		Search,
		ChevronRight,
		Monitor,
		Download
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';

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
		{ id: '1', name: 'Έγγραφα', type: 'folder', parentId: 'root' },
		{ id: '2', name: 'Εικόνες', type: 'folder', parentId: 'root' },
		{ id: '3', name: 'Λίστα Ψώνια.txt', type: 'text', parentId: 'root' },
		{ id: '4', name: 'Διακοπές.jpg', type: 'image', parentId: 'root' },
		{ id: '5', name: 'Συνταγή Κέικ.txt', type: 'text', parentId: '1' },
		{ id: '6', name: 'Γάτα.jpg', type: 'image', parentId: '2' }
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
		{ name: 'Επιφάνεια εργασίας', icon: Monitor, color: 'text-sky-600' },
		{ name: 'Λήψεις', icon: Download, color: 'text-emerald-600' },
		{ name: 'Έγγραφα', icon: FileText, color: 'text-blue-500' },
		{ name: 'Εικόνες', icon: ImageIcon, color: 'text-purple-500' }
	];
	function openQuickAccess(name: string) {
		const folder = items.find((i) => i.type === 'folder' && i.name === name);
		if (folder) {
			paneNotice = '';
			navigate(folder.id);
		} else {
			paneNotice = `Ο φάκελος «${name}» είναι άδειος σε αυτή την άσκηση.`;
		}
	}
	let currentPath = $derived(getPath(currentFolderId));

	function getPath(folderId: string): { id: string; name: string }[] {
		if (folderId === 'root') return [{ id: 'root', name: 'Υπολογιστής' }];
		const folder = items.find((i) => i.id === folderId);
		if (!folder) return [{ id: 'root', name: 'Υπολογιστής' }];
		if (folder.parentId === 'root') {
			return [
				{ id: 'root', name: 'Υπολογιστής' },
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
				id: uuid(),
				name: newItemName,
				type: 'folder' as const,
				parentId: currentFolderId
			};
			items.push(newFolder);

			// Close dialog first
			isCreatingFolder = false;

			toast.success(`Ο φάκελος '${newItemName}' δημιουργήθηκε!`);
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
			toast.info(`Το '${item.name}' διαγράφηκε.`);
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

			toast.success('Μετονομασία επιτυχής!');
			onAction('rename', { oldName, newName: newItemName });
			newItemName = '';
		}
	}

	function copyItem(cut = false) {
		if (!selectedItemId) return;
		clipboard = { id: selectedItemId, action: cut ? 'cut' : 'copy' };
		toast.info(cut ? 'Αποκοπή αρχείου.' : 'Αντιγραφή αρχείου.');
		onAction(cut ? 'cut' : 'copy', { id: selectedItemId });
	}

	function pasteItem() {
		if (!clipboard) return;
		const clip = clipboard;
		const item = items.find((i) => i.id === clip.id);
		if (item) {
			if (clip.action === 'cut') {
				item.parentId = currentFolderId;
				toast.success('Μετακίνηση ολοκληρώθηκε!');
				onAction('paste-cut', { name: item.name, targetFolderId: currentFolderId });
			} else {
				// Only add "Copy" suffix if pasting in the same folder
				let newName = item.name;
				if (item.parentId === currentFolderId) {
					newName = item.name + ' (Αντίγραφο)';
				}

				items.push({
					...item,
					id: uuid(),
					parentId: currentFolderId,
					name: newName
				});
				toast.success('Επικόλληση ολοκληρώθηκε!');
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
				toast.success(`Το '${item.name}' μετακινήθηκε.`);
				onAction('drag-drop', { name: item.name, targetFolderId });
			}
		}
	}
</script>

<svelte:document onfullscreenchange={updatePortalTarget} />

<div class="flex h-full flex-col overflow-hidden bg-white">
	<!-- Command Bar (Win11 style) -->
	<div class="flex items-center gap-1 border-b bg-slate-50 px-2 py-1.5">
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
			<Folder class="h-4 w-4 fill-amber-400 text-amber-400" /> Νέος Φάκελος
		</Button>
		<div class="mx-1 h-6 w-px bg-slate-300"></div>
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-md hover:bg-slate-200/70"
			title="Αποκοπή"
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
			title="Αντιγραφή"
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
			title="Επικόλληση"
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
			title="Μετονομασία"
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
			title="Διαγραφή"
			data-guide="explorer-delete"
			class="h-8 w-8 rounded-md text-red-600 hover:bg-slate-200/70 hover:text-red-700"
			onclick={deleteItem}
			disabled={!selectedItemId}
		>
			<Trash2 class="h-4 w-4" />
		</Button>
	</div>

	<!-- Address Bar -->
	<div class="flex items-center gap-1.5 border-b bg-slate-100 px-2 py-1.5">
		<Button
			variant="ghost"
			size="icon"
			class="h-8 w-8 rounded-full hover:bg-slate-200"
			onclick={goUp}
			disabled={currentFolderId === 'root'}
		>
			<ArrowLeft class="h-5 w-5" />
		</Button>
		<div class="flex h-8 flex-1 items-center gap-0.5 rounded-md border bg-white px-2 text-sm">
			<Home class="mr-1 h-4 w-4 shrink-0 text-slate-500" />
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
			class="flex h-8 w-44 shrink-0 items-center gap-1.5 rounded-md border bg-white px-2 focus-within:ring-2 focus-within:ring-blue-500"
		>
			<Search class="h-3.5 w-3.5 shrink-0 text-slate-400" />
			<input
				class="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
				placeholder="Αναζήτηση στον φάκελο"
				aria-label="Αναζήτηση στον φάκελο"
				bind:value={searchQuery}
			/>
		</div>
	</div>

	<!-- Content Area with decorative navigation pane -->
	<div class="flex min-h-0 flex-1">
		<!-- Navigation pane: Quick access, like Windows 11 -->
		<nav
			class="hidden w-40 shrink-0 border-r bg-slate-50/70 px-1.5 py-2 sm:block"
			aria-label="Γρήγορη πρόσβαση"
		>
			<p class="px-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-400">
				Γρήγορη πρόσβαση
			</p>
			<div class="space-y-0.5 text-sm text-slate-700">
				<button
					type="button"
					class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-200/70 {currentFolderId ===
					'root'
						? 'bg-slate-200/70'
						: ''}"
					onclick={() => navigate('root')}
					aria-label="Γρήγορη πρόσβαση: Υπολογιστής"
				>
					<Home class="h-4 w-4 shrink-0 text-slate-500" /> <span class="truncate">Υπολογιστής</span>
				</button>
				{#each QUICK_ACCESS as entry (entry.name)}
					{@const folder = items.find((i) => i.type === 'folder' && i.name === entry.name)}
					<button
						type="button"
						class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-200/70 {folder &&
						folder.id === currentFolderId
							? 'bg-slate-200/70'
							: ''}"
						onclick={() => openQuickAccess(entry.name)}
						aria-label={`Γρήγορη πρόσβαση: ${entry.name}`}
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
					class="grid h-full grid-cols-4 content-start gap-4"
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
									{#if item.type === 'folder'}
										<Folder class="h-12 w-12 fill-amber-400 text-amber-500" />
									{:else if item.type === 'image'}
										<ImageIcon class="h-12 w-12 text-purple-500" />
									{:else}
										<FileText class="h-12 w-12 text-blue-500" />
									{/if}
									<span
										class="line-clamp-2 text-center text-sm leading-tight break-all text-slate-700"
									>
										{item.name}
									</span>
									<span class="text-[10px] leading-none text-slate-400"
										>Τροποποιήθηκε: 5/6/2026</span
									>
								</div>
							</ContextMenu.Trigger>
							<ContextMenu.Content>
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										if (item.type === 'folder') navigate(item.id);
									}}
								>
									<Folder class="mr-2 h-4 w-4" /> Άνοιγμα
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										copyItem(true);
									}}
								>
									<Scissors class="mr-2 h-4 w-4" /> Αποκοπή
								</ContextMenu.Item>
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										copyItem(false);
									}}
								>
									<Copy class="mr-2 h-4 w-4" /> Αντιγραφή
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item
									onclick={() => {
										selectedItemId = item.id;
										isRenaming = true;
										newItemName = item.name;
									}}
								>
									<Edit class="mr-2 h-4 w-4" /> Μετονομασία
								</ContextMenu.Item>
								<ContextMenu.Item
									class="text-red-600"
									onclick={() => {
										selectedItemId = item.id;
										deleteItem();
									}}
								>
									<Trash2 class="mr-2 h-4 w-4" /> Διαγραφή
								</ContextMenu.Item>
							</ContextMenu.Content>
						</ContextMenu.Root>
					{/each}

					<!-- Empty State -->
					{#if currentItems.length === 0}
						<div class="col-span-4 flex flex-col items-center justify-center py-12 text-slate-400">
							<Folder class="mb-4 h-16 w-16 opacity-20" />
							<p>
								{searchQuery.trim()
									? `Δεν βρέθηκε τίποτα για «${searchQuery.trim()}»`
									: 'Ο φάκελος είναι άδειος'}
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
					<Folder class="mr-2 h-4 w-4" /> Νέος Φάκελος
				</ContextMenu.Item>
				<ContextMenu.Item onclick={pasteItem} disabled={!clipboard}>
					<ClipboardPaste class="mr-2 h-4 w-4" /> Επικόλληση
				</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	</div>

	<!-- Status Bar (display only) -->
	<div
		class="flex shrink-0 items-center gap-3 border-t bg-slate-50 px-3 py-1 text-xs text-slate-500"
	>
		<span>{currentItems.length} {currentItems.length === 1 ? 'στοιχείο' : 'στοιχεία'}</span>
		{#if selectedItemId}
			<span class="border-l border-slate-300 pl-3">1 επιλεγμένο στοιχείο</span>
		{/if}
		{#if paneNotice}
			<span class="ml-auto text-slate-600" role="status">{paneNotice}</span>
		{/if}
	</div>

	<!-- Dialogs -->
	<Dialog.Root bind:open={isCreatingFolder}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>Δημιουργία Φακέλου</Dialog.Title>
			</Dialog.Header>
			<Input
				bind:value={newItemName}
				placeholder="Όνομα φακέλου..."
				onkeydown={(e) => e.key === 'Enter' && createFolder()}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (isCreatingFolder = false)}>Άκυρο</Button>
				<Button onclick={createFolder}>Δημιουργία</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={isRenaming}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>Μετονομασία</Dialog.Title>
			</Dialog.Header>
			<Input
				bind:value={newItemName}
				placeholder="Νέο όνομα..."
				onkeydown={(e) => e.key === 'Enter' && renameItem()}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (isRenaming = false)}>Άκυρο</Button>
				<Button onclick={renameItem}>Αποθήκευση</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
