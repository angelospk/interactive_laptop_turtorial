<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import type { Lesson } from '$lib/db/schema';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardDescription } from '$lib/components/ui/card';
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
		Scissors
	} from '@lucide/svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import { localize } from '$lib/i18n/ui';

	let { lesson, onComplete, onBack } = $props<{
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	const config = untrack(() => lesson.config) as {
		action?: string;
		targetName?: string;
		targetFile?: string;
		oldName?: string;
		newName?: string;
		targetFolder?: string;
	} | null;
	const action = config?.action || 'navigate';

	type ItemType = 'folder' | 'image' | 'text';
	type FileSystemItem = {
		id: string;
		name: string;
		type: ItemType;
		parentId: string | null;
	};

	const initialItems: FileSystemItem[] = [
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
	let items = $state(initialItems);

	let currentFolderId = $state<string>('root');
	let clipboard = $state<{ id: string; action: 'copy' | 'cut' } | null>(null);
	let selectedItemId = $state<string | null>(null);
	let isRenaming = $state(false);
	let isCreatingFolder = $state(false);
	let newItemName = $state('');
	let completed = $state(false);

	let currentItems = $derived(items.filter((i) => i.parentId === currentFolderId));
	let currentPath = $derived(getPath(currentFolderId));

	const folderName = config?.targetName || localize('Εργασία', 'Work');
	const newName = config?.newName || localize('νέο όνομα', 'new name');
	const targetName =
		action === 'rename'
			? config?.oldName
			: config?.targetFile ||
				(action === 'delete' ? localize('Διακοπές.jpg', 'Holidays.jpg') : undefined);
	const destination = $derived(
		items.find(
			(i) =>
				i.type === 'folder' &&
				(config?.targetFolder ? i.name === config.targetFolder : i.id === '1')
		)
	);
	const copying = action === 'copy' || action === 'copy-files';
	// Keep the same target when the learner tries a different name first.
	const sourceId = initialItems.find((i) =>
		targetName ? i.name === targetName : i.type !== 'folder'
	)?.id;
	const source = $derived(items.find((i) => i.id === sourceId));
	const selected = $derived(source && source.id === selectedItemId);
	const ready = $derived(
		source &&
			clipboard?.id === source.id &&
			(copying ? clipboard.action === 'copy' : action === 'cut' && clipboard.action === 'cut')
	);
	let dragging = $state(false);
	const step = $derived.by(() => {
		if (completed) return;
		if (isCreatingFolder)
			return action !== 'create-folder'
				? 'cancel'
				: newItemName === folderName
					? 'create'
					: 'folder-name';
		if (isRenaming)
			return action !== 'rename' || !selected
				? 'cancel'
				: newItemName === newName
					? 'save'
					: 'new-name';
		if (action === 'create-folder') return 'new-folder';
		if (action === 'navigate') return currentFolderId === 'root' ? 'documents' : 'up';
		if (ready) {
			if ((copying && !config?.targetFolder) || currentFolderId === destination?.id) return 'paste';
			return currentFolderId === 'root' ? 'destination' : 'up';
		}
		if (currentFolderId !== source?.parentId) return currentFolderId === 'root' ? 'parent' : 'up';
		if (action === 'drag-drop') return dragging || selected ? 'drop' : 'drag';
		return selected ? (copying ? 'copy' : action) : 'select';
	});
	const folderId = $derived(
		step === 'documents'
			? '1'
			: step === 'destination' || step === 'drop'
				? destination?.id
				: step === 'parent'
					? source?.parentId
					: undefined
	);

	function itemCoach(item: FileSystemItem) {
		if (item.id === folderId)
			return step === 'drop'
				? localize(`Αφήστε το αρχείο στα «${item.name}».`, `Drop the file in "${item.name}".`)
				: localize(`Ανοίξτε «${item.name}» με διπλό κλικ.`, `Double-click "${item.name}".`);
		if (item.id !== source?.id) return;
		if (step === 'select') return localize(`Επιλέξτε «${item.name}».`, `Select "${item.name}".`);
		if (step === 'drag')
			return localize(
				`Σύρετε το αρχείο στα «${destination?.name}».`,
				`Drag the file into "${destination?.name}".`
			);
	}

	function selectItem(item: FileSystemItem) {
		if (step === 'drop' && item.id === destination?.id && source) {
			source.parentId = item.id;
			checkCompletion();
			return;
		}
		selectedItemId = item.id;
		if (action === 'select' && item.type !== 'folder' && (!targetName || item.name === targetName))
			checkCompletion();
	}

	function getPath(folderId: string): { id: string; name: string }[] {
		if (folderId === 'root') return [{ id: 'root', name: localize('Υπολογιστής', 'Computer') }];
		const folder = items.find((i) => i.id === folderId);
		if (!folder) return [{ id: 'root', name: localize('Υπολογιστής', 'Computer') }];
		if (folder.parentId === 'root') {
			return [
				{ id: 'root', name: localize('Υπολογιστής', 'Computer') },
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

		if (action === 'navigate' && folderId === '1') {
			checkCompletion();
		}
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
			items.push({
				id: crypto.randomUUID(),
				name: newItemName,
				type: 'folder',
				parentId: currentFolderId
			});
			toast.success(
				localize(`Ο φάκελος '${newItemName}' δημιουργήθηκε!`, `Folder '${newItemName}' created!`)
			);

			if (action === 'create-folder' && newItemName === folderName) {
				checkCompletion();
			}

			isCreatingFolder = false;
			newItemName = '';
		}
	}

	function deleteItem() {
		if (!selectedItemId) return;
		const item = items.find((i) => i.id === selectedItemId);
		if (item) {
			items = items.filter((i) => i.id !== selectedItemId && i.parentId !== selectedItemId);
			toast.info(localize(`Το '${item.name}' διαγράφηκε.`, `'${item.name}' was deleted.`));

			if (action === 'delete' && (!targetName || item.name === targetName)) {
				checkCompletion();
			}

			selectedItemId = null;
		}
	}

	function renameItem() {
		if (!selectedItemId || !newItemName.trim()) return;
		const item = items.find((i) => i.id === selectedItemId);
		if (item) {
			item.name = newItemName;
			toast.success(localize('Μετονομασία επιτυχής!', 'Renamed successfully!'));

			if (action === 'rename' && (!targetName || item.id === sourceId) && newItemName === newName) {
				checkCompletion();
			}

			isRenaming = false;
			newItemName = '';
		}
	}

	function copyItem(cut = false) {
		if (!selectedItemId) return;
		clipboard = { id: selectedItemId, action: cut ? 'cut' : 'copy' };
		toast.info(
			cut
				? localize('Αποκοπή αρχείου.', 'File cut.')
				: localize('Αντιγραφή αρχείου.', 'File copied.')
		);
	}

	function pasteItem() {
		if (!clipboard) return;
		const clip = clipboard;
		const item = items.find((i) => i.id === clip.id);
		if (item) {
			if (clip.action === 'cut') {
				item.parentId = currentFolderId;
				toast.success(localize('Μετακίνηση ολοκληρώθηκε!', 'Move complete!'));

				if (action === 'cut' && (!targetName || item.name === targetName)) {
					const targetFolder = destination;
					if (targetFolder && currentFolderId === targetFolder.id) {
						checkCompletion();
					}
				}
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
				toast.success(localize('Επικόλληση ολοκληρώθηκε!', 'Pasted successfully!'));

				if (
					copying &&
					(!targetName || item.id === sourceId) &&
					(!config?.targetFolder || currentFolderId === destination?.id)
				) {
					checkCompletion();
				}
			}

			if (clipboard.action === 'cut') clipboard = null;
		}
	}

	function handleDragStart(e: DragEvent, id: string) {
		dragging = id === sourceId;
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

				if (
					action === 'drag-drop' &&
					item.type !== 'folder' &&
					targetFolderId !== 'root' &&
					(!config?.targetFolder || targetFolderId === destination?.id) &&
					(!targetName || item.id === sourceId)
				) {
					checkCompletion();
				}
			}
		}
	}

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(completeTimer));

	function checkCompletion() {
		if (!completed) {
			completed = true;
			toast.success(
				localize('Μπράβο! Ολοκλήρωσες τη δραστηριότητα!', 'Well done! You completed the activity!')
			);
			clearTimeout(completeTimer);
			completeTimer = setTimeout(() => {
				onComplete(100);
			}, 1000);
		}
	}

	// Get instruction text
	const instructions = {
		navigate: localize(
			'Κάντε διπλό κλικ στον φάκελο «Έγγραφα» για να μπείτε μέσα.',
			'Double-click the "Documents" folder to open it.'
		),
		'create-folder': localize(
			`Δημιουργήστε έναν νέο φάκελο με όνομα «${config?.targetName || 'Εργασία'}».`,
			`Create a new folder named "${config?.targetName || 'Work'}".`
		),
		select: localize('Κάντε κλικ σε ένα αρχείο για να το επιλέξετε.', 'Click a file to select it.'),
		copy: localize(
			'Επιλέξτε ένα αρχείο. Πατήστε «Αντιγραφή» και μετά «Επικόλληση».',
			'Select a file. Press Copy, then Paste.'
		),
		cut: localize(
			`Μεταφέρετε (Αποκοπή & Επικόλληση) το «${config?.targetFile || 'αρχείο'}» στον φάκελο «${config?.targetFolder || 'Έγγραφα'}».`,
			`Move (Cut & Paste) "${config?.targetFile || 'file'}" to the "${config?.targetFolder || 'Documents'}" folder.`
		),
		rename: localize(
			`Μετονομάστε το «${config?.oldName || 'στοιχείο'}» σε «${config?.newName || 'νέο όνομα'}».`,
			`Rename "${config?.oldName || 'item'}" to "${config?.newName || 'new name'}".`
		),
		delete: localize(
			`Διαγράψτε το αρχείο «${config?.targetFile || 'Διακοπές.jpg'}».`,
			`Delete the file "${config?.targetFile || 'Holidays.jpg'}".`
		),
		'drag-drop': localize('Σύρετε ένα αρχείο μέσα σε έναν φάκελο.', 'Drag a file into a folder.')
	};
</script>

<LessonTemplate {lesson} {onBack}>
	<Card>
		<CardHeader>
			<CardDescription>
				{copying ? instructions.copy : instructions[action as keyof typeof instructions]}
			</CardDescription>
		</CardHeader>
		<CardContent>
			<!-- File Explorer UI -->
			<div
				class="flex h-[500px] flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xl"
			>
				<!-- Address Bar -->
				<div class="flex items-center gap-2 border-b bg-slate-100 p-2">
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11"
						onclick={goUp}
						disabled={currentFolderId === 'root'}
						aria-label={localize('Πάνω φάκελος', 'Parent folder')}
						data-coach={step === 'up'
							? localize('Γυρίστε έναν φάκελο πίσω.', 'Go up one folder.')
							: undefined}
					>
						<ArrowLeft class="h-5 w-5" />
					</Button>
					<div
						class="flex min-w-0 flex-1 flex-wrap items-center gap-1 rounded border bg-white px-2 py-1 text-sm"
					>
						<Home class="h-4 w-4 text-slate-500" />
						{#each currentPath as part, i (i)}
							{#if i > 0}
								<span class="text-slate-400">/</span>
							{/if}
							<button
								class="min-h-11 break-all hover:text-blue-600 hover:underline"
								onclick={() => navigate(part.id)}
							>
								{part.name}
							</button>
						{/each}
					</div>
				</div>

				<!-- Toolbar -->
				<div class="flex flex-wrap gap-2 border-b bg-slate-50 p-2">
					<Button
						variant="outline"
						class="min-h-11"
						size="sm"
						onclick={() => {
							isCreatingFolder = true;
							newItemName = '';
						}}
						data-coach={step === 'new-folder'
							? localize('Πατήστε «Νέος Φάκελος».', 'Press New Folder.')
							: undefined}
					>
						<Folder class="mr-2 h-4 w-4" />
						{localize('Νέος Φάκελος', 'New Folder')}
					</Button>
					<div class="h-8 w-px bg-slate-300"></div>
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11"
						title={localize('Αποκοπή', 'Cut')}
						onclick={() => copyItem(true)}
						disabled={!selectedItemId}
						aria-label={localize('Αποκοπή', 'Cut')}
						data-coach={step === 'cut' ? localize('Πατήστε «Αποκοπή».', 'Press Cut.') : undefined}
					>
						<Scissors class="h-4 w-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11"
						title={localize('Αντιγραφή', 'Copy')}
						onclick={() => copyItem(false)}
						disabled={!selectedItemId}
						aria-label={localize('Αντιγραφή', 'Copy')}
						data-coach={step === 'copy'
							? localize('Πατήστε «Αντιγραφή».', 'Press Copy.')
							: undefined}
					>
						<Copy class="h-4 w-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11"
						title={localize('Επικόλληση', 'Paste')}
						onclick={pasteItem}
						disabled={!clipboard}
						aria-label={localize('Επικόλληση', 'Paste')}
						data-coach={step === 'paste'
							? localize('Πατήστε «Επικόλληση».', 'Press Paste.')
							: undefined}
					>
						<ClipboardPaste class="h-4 w-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11"
						title={localize('Μετονομασία', 'Rename')}
						onclick={() => {
							if (selectedItemId) {
								isRenaming = true;
								const i = items.find((x) => x.id === selectedItemId);
								if (i) newItemName = i.name;
							}
						}}
						disabled={!selectedItemId}
						aria-label={localize('Μετονομασία', 'Rename')}
						data-coach={step === 'rename'
							? localize('Πατήστε «Μετονομασία».', 'Press Rename.')
							: undefined}
					>
						<Edit class="h-4 w-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						class="h-11 w-11 text-red-600 hover:text-red-700"
						title={localize('Διαγραφή', 'Delete')}
						onclick={deleteItem}
						disabled={!selectedItemId}
						aria-label={localize('Διαγραφή', 'Delete')}
						data-coach={step === 'delete'
							? localize('Πατήστε «Διαγραφή».', 'Press Delete.')
							: undefined}
					>
						<Trash2 class="h-4 w-4" />
					</Button>
				</div>

				<!-- Content Area -->
				<ContextMenu.Root>
					<ContextMenu.Trigger class="min-h-0 flex-1 overflow-auto p-4">
						<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div
							class="grid min-h-full grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] content-start gap-4"
							ondragover={(e) => e.preventDefault()}
							ondrop={(e) => handleDrop(e, currentFolderId)}
						>
							{#each currentItems as item (item.id)}
								<ContextMenu.Root>
									<ContextMenu.Trigger>
										<div
											class="group flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-transparent p-4 transition-all hover:border-blue-200 hover:bg-blue-50"
											class:bg-blue-100={selectedItemId === item.id}
											class:border-blue-300={selectedItemId === item.id}
											role="button"
											tabindex="0"
											data-coach={itemCoach(item)}
											aria-pressed={selectedItemId === item.id}
											data-coach-action={item.id === folderId
												? step === 'drop'
													? 'drop'
													: 'doublePress'
												: step === 'drag' && item.id === source?.id
													? 'drag'
													: undefined}
											onkeydown={(e) => {
												if (e.key !== 'Enter' && e.key !== ' ') return;
												e.preventDefault();
												selectItem(item);
												if (!completed && e.key === 'Enter' && item.type === 'folder')
													navigate(item.id);
											}}
											onclick={(e) => {
												e.stopPropagation();
												selectItem(item);
											}}
											ondblclick={() => {
												if (item.type === 'folder') navigate(item.id);
											}}
											draggable="true"
											ondragend={() => (dragging = false)}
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
												<Folder class="h-12 w-12 fill-yellow-500 text-yellow-500" />
											{:else if item.type === 'image'}
												<ImageIcon class="h-12 w-12 text-purple-500" />
											{:else}
												<FileText class="h-12 w-12 text-blue-500" />
											{/if}
											<span
												class="text-center text-base leading-tight break-all text-slate-700 group-hover:text-blue-700"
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
									<p>{localize('Ο φάκελος είναι άδειος', 'The folder is empty')}</p>
								</div>
							{/if}
						</div>
					</ContextMenu.Trigger>
					<ContextMenu.Content>
						<ContextMenu.Item
							onclick={() => {
								isCreatingFolder = true;
								newItemName = '';
							}}
						>
							<Folder class="mr-2 h-4 w-4" />
							{localize('Νέος Φάκελος', 'New Folder')}
						</ContextMenu.Item>
						<ContextMenu.Item onclick={pasteItem} disabled={!clipboard}>
							<ClipboardPaste class="mr-2 h-4 w-4" />
							{localize('Επικόλληση', 'Paste')}
						</ContextMenu.Item>
					</ContextMenu.Content>
				</ContextMenu.Root>
			</div>
		</CardContent>
	</Card>

	<!-- Dialogs -->
	<Dialog.Root bind:open={isCreatingFolder}>
		<Dialog.Content portalProps={{ disabled: true }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Δημιουργία Φακέλου', 'Create Folder')}</Dialog.Title>
			</Dialog.Header>
			<Input
				class="min-h-11"
				bind:value={newItemName}
				placeholder={localize('Όνομα φακέλου...', 'Folder name...')}
				aria-label={localize('Όνομα νέου φακέλου', 'New folder name')}
				data-coach={step === 'folder-name'
					? localize(`Γράψτε «${folderName}».`, `Type "${folderName}".`)
					: undefined}
				data-coach-action={action === 'create-folder' ? 'type' : undefined}
				onkeydown={(e) => e.key === 'Enter' && createFolder()}
			/>
			<Dialog.Footer>
				<Button
					class="min-h-11"
					data-coach={step === 'cancel' ? localize('Πατήστε «Άκυρο».', 'Press Cancel.') : undefined}
					variant="outline"
					onclick={() => (isCreatingFolder = false)}>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button
					class="min-h-11"
					onclick={createFolder}
					data-coach={step === 'create'
						? localize('Δημιουργήστε τον φάκελο.', 'Create the folder.')
						: undefined}>{localize('Δημιουργία', 'Create')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={isRenaming}>
		<Dialog.Content portalProps={{ disabled: true }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Μετονομασία', 'Rename')}</Dialog.Title>
			</Dialog.Header>
			<Input
				class="min-h-11"
				bind:value={newItemName}
				placeholder={localize('Νέο όνομα...', 'New name...')}
				aria-label={localize('Νέο όνομα', 'New name')}
				data-coach={step === 'new-name'
					? localize(`Γράψτε «${newName}».`, `Type "${newName}".`)
					: undefined}
				data-coach-action={action === 'rename' ? 'type' : undefined}
				onkeydown={(e) => e.key === 'Enter' && renameItem()}
			/>
			<Dialog.Footer>
				<Button
					class="min-h-11"
					data-coach={step === 'cancel' ? localize('Πατήστε «Άκυρο».', 'Press Cancel.') : undefined}
					variant="outline"
					onclick={() => (isRenaming = false)}>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button
					class="min-h-11"
					onclick={renameItem}
					data-coach={step === 'save'
						? localize('Αποθηκεύστε το νέο όνομα.', 'Save the new name.')
						: undefined}>{localize('Αποθήκευση', 'Save')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</LessonTemplate>
