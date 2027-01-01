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
		ArrowUp,
		LayoutGrid,
		Rows3,
		Scissors,
		Search,
		ChevronRight,
		Monitor,
		Download
	} from 'lucide-svelte';
	import AppIcon from '$lib/components/desktop/AppIcon.svelte';
	import { toast } from 'svelte-sonner';
	import { onMount, untrack } from 'svelte';
	import { localize } from '$lib/i18n/ui';

	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const feedback = getPracticeFeedback();
	let {
		initialFiles = [],
		config = {},
		active = true,
		onAction
	} = $props<{
		active?: boolean;
		initialFiles?: FileSystemItem[];
		config?: { goal?: string; targetFileId?: string; targetFolderId?: string; newName?: string };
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

	// Only lesson-supplied names may appear in hints. A learner can rename any tile.
	const samples: FileSystemItem[] = untrack(() =>
		initialFiles.length ? initialFiles : defaultItems
	);
	function tileHint(item: FileSystemItem) {
		if (next !== item.id) return;
		const name = samples.find((sample) => sample.id === item.id)?.name;
		if (correctClip) {
			return name && name === item.name
				? localize(
						`Ανοίξτε τον φάκελο «${name}» με διπλό κλικ ή Enter.`,
						`Open “${name}” with a double click or Enter.`
					)
				: localize(
						'Ανοίξτε τον φάκελο με διπλό κλικ ή Enter.',
						'Double-click the folder or press Enter.'
					);
		}
		if (goal === 'drag-drop-file') {
			return localize(
				'Σύρετε τη φωτογραφία στον φάκελο. Εναλλακτικά, πατήστε τη μία φορά.',
				'Drag the photo into the folder or press it once.'
			);
		}
		return name && name === item.name
			? localize(`Επιλέξτε «${name}» με ένα πάτημα.`, `Press “${name}” once.`)
			: localize('Πατήστε μία φορά το αρχείο.', 'Press the file once.');
	}

	let items = $state<FileSystemItem[]>(samples.map((item) => ({ ...item })));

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

	const fileType = (item: FileSystemItem) => {
		if (item.type === 'folder') return localize('Φάκελος αρχείων', 'File folder');
		if (item.type === 'image') return localize('Εικόνα', 'Image');
		return localize('Έγγραφο κειμένου', 'Text document');
	};
	let view = $state<'icons' | 'details'>('icons');
	let selectedItem = $derived(items.find((i) => i.id === selectedItemId));

	// Opening a file shows it, like Notepad and Photos do. Not a lesson event.
	let openFileId = $state<string | null>(null);
	let openFile = $derived(items.find((i) => i.id === openFileId));
	const FILE_TEXT: Record<string, string> = {
		'3': localize('Γάλα\nΨωμί\nΝτομάτες\nΕλαιόλαδο', 'Milk\nBread\nTomatoes\nOlive oil'),
		'5': localize(
			'3 αυγά\n1 φλιτζάνι ζάχαρη\n2 φλιτζάνια αλεύρι\n1 φλιτζάνι γάλα',
			'3 eggs\n1 cup of sugar\n2 cups of flour\n1 cup of milk'
		)
	};

	const goal = $derived(active ? config.goal : undefined);
	const nameMatches = $derived(
		!config.newName || fold(newItemName.trim()) === fold(config.newName)
	);
	const fromFile = $derived(
		items.find((i) => (config.targetFileId ? i.id === config.targetFileId : i.type !== 'folder'))
	);
	const destination = $derived(items.find((i) => i.id === config.targetFolderId));
	const usesClipboard = $derived(goal === 'paste-copy' || goal === 'paste-cut-file');
	const correctClip = $derived(
		usesClipboard &&
			clipboard?.id === fromFile?.id &&
			clipboard?.action === (goal === 'paste-copy' ? 'copy' : 'cut')
	);
	const next = $derived.by((): string | undefined => {
		if (!goal || isCreatingFolder || isRenaming || openFileId) return;
		if (goal === 'create-folder') return 'explorer-new-folder';
		if (
			![
				'select-file',
				'paste-copy',
				'paste-cut-file',
				'rename-file',
				'delete-file',
				'drag-drop-file'
			].includes(goal)
		)
			return;
		if (correctClip && currentFolderId === destination?.id) return 'explorer-paste';
		if (currentFolderId !== 'root') return 'up';
		if (searchQuery.trim()) return 'clear-search';
		if (correctClip) return destination?.id;
		if (goal === 'drag-drop-file' && selectedItemId === fromFile?.id) return 'move-photo';
		if (!selectedItemId || (config.targetFileId && selectedItemId !== config.targetFileId))
			return fromFile?.id;
		if (goal === 'delete-file') return 'explorer-delete';
		if (goal === 'rename-file') return 'explorer-rename';
		if (usesClipboard) return goal === 'paste-copy' ? 'explorer-copy' : 'explorer-cut';
	});
	function chooseFile(item: FileSystemItem) {
		selectedItemId = item.id;
		if (goal && item.id === fromFile?.id) feedback.progress();
		onAction('select-file', { id: item.id });
	}
	function wrongStep(message: string) {
		paneNotice = message;
		if (goal) feedback.miss();
	}
	function movePhoto() {
		if (!fromFile || !destination || fromFile.id !== selectedItemId) return;
		moveInto(fromFile.id, destination.id);
	}

	function openItem(item: FileSystemItem) {
		selectedItemId = item.id;
		if (item.type === 'folder') navigate(item.id);
		else openFileId = item.id;
	}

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
		const path: { id: string; name: string }[] = [];
		let folder = items.find((i) => i.id === folderId);
		while (folder) {
			path.unshift({ id: folder.id, name: folder.name });
			const parentId: string | null = folder.parentId;
			folder = items.find((i) => i.id === parentId);
		}
		return [{ id: 'root', name: rootName }, ...path];
	}

	/** True when `folderId` is the item itself or sits somewhere inside it. */
	const isInside = (folderId: string, itemId: string) =>
		getPath(folderId).some((part) => part.id === itemId);

	/** Folders to go back to, oldest first. */
	let backStack = $state<string[]>([]);

	function navigate(folderId: string) {
		if (folderId !== currentFolderId) backStack.push(currentFolderId);
		showFolder(folderId);
	}

	function goBack() {
		const previous = backStack.pop();
		if (previous === undefined) return;
		// The folder may have been deleted in the meantime.
		showFolder(items.some((i) => i.id === previous) ? previous : 'root');
	}

	function showFolder(folderId: string) {
		currentFolderId = folderId;
		if (correctClip && folderId === destination?.id) feedback.progress();
		paneNotice = '';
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
		if (
			config.targetFileId &&
			(config.goal === 'delete-file'
				? selectedItemId !== config.targetFileId
				: isInside(config.targetFileId, selectedItemId) ||
					(!!config.targetFolderId && isInside(config.targetFolderId, selectedItemId)))
		) {
			wrongStep(
				localize(
					'Το χρειαζόμαστε ακόμη στην άσκηση. Επιλέξτε την ενέργεια του μαθήματος.',
					'This item is needed for the exercise. Try the action in the instructions.'
				)
			);
			return;
		}
		const item = items.find((i) => i.id === selectedItemId);
		if (item) {
			const removed = items.filter((i) => isInside(i.id, item.id));
			items = items.filter((i) => !removed.includes(i));
			if (clipboard && removed.some((i) => i.id === clipboard?.id)) clipboard = null;
			toast.info(localize(`Το '${item.name}' διαγράφηκε.`, `'${item.name}' was deleted.`), {
				duration: 10000,
				action: {
					label: localize('Αναίρεση', 'Undo'),
					onClick: () => {
						const kept = items.map((i) => i.id);
						items = [...items, ...removed.filter((i) => !kept.includes(i.id))];
					}
				}
			});
			onAction('delete', { id: item.id, name: item.name });
			selectedItemId = null;
		}
	}

	function startRename() {
		if (!selectedItem) return;
		if (goal === 'rename-file' && selectedItemId !== config.targetFileId) {
			wrongStep(localize('Επιλέξτε τη Λίστα Ψώνια.txt.', 'Select Shopping List.txt.'));
			return;
		}
		newItemName = selectedItem.name;
		isRenaming = true;
	}

	/** Like Windows, the name is selected without its ending (.txt, .jpg). */
	function selectName(input: HTMLInputElement) {
		const dot = input.value.lastIndexOf('.');
		input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
	}

	function renameItem() {
		if (!selectedItemId || !newItemName.trim()) return;
		if (goal === 'rename-file' && !nameMatches) {
			feedback.miss();
			return;
		}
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
		if (
			usesClipboard &&
			selectedItemId === config.targetFileId &&
			cut === (goal === 'paste-cut-file')
		)
			feedback.progress();
		clipboard = { id: selectedItemId, action: cut ? 'cut' : 'copy' };
		toast.info(
			localize(cut ? 'Αποκοπή αρχείου.' : 'Αντιγραφή αρχείου.', cut ? 'File cut.' : 'File copied.')
		);
		onAction(cut ? 'cut' : 'copy', { id: selectedItemId });
	}

	/** A folder cannot go inside itself: it would disappear from the list. */
	function refuseInsideItself(item: FileSystemItem, folderId: string): boolean {
		if (!isInside(folderId, item.id)) return false;
		toast.info(
			localize(
				`Ο φάκελος '${item.name}' δεν μπορεί να μπει μέσα στον εαυτό του. Διαλέξτε άλλον φάκελο.`,
				`The folder '${item.name}' cannot go inside itself. Choose another folder.`
			)
		);
		return true;
	}

	function pasteItem() {
		if (!clipboard) return;
		if (usesClipboard && (!correctClip || currentFolderId !== config.targetFolderId)) {
			wrongStep(
				localize(
					'Ελέγξτε την επιλογή σας. Η επικόλληση γίνεται μέσα στον φάκελο «Εργασία».',
					'Check your selection. Paste inside the Work folder.'
				)
			);
			return;
		}
		const clip = clipboard;
		const item = items.find((i) => i.id === clip.id);
		if (item) {
			if (refuseInsideItself(item, currentFolderId)) return;
			if (clip.action === 'cut' && item.parentId === currentFolderId) {
				paneNotice = localize(
					'Είναι ήδη εδώ. Ανοίξτε άλλον φάκελο.',
					'The item is already here. Open another folder.'
				);
				return;
			}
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
		if (draggedId) moveInto(draggedId, targetFolderId);
	}
	function moveInto(draggedId: string, targetFolderId: string) {
		if (
			usesClipboard ||
			(goal === 'drag-drop-file' &&
				(draggedId !== config.targetFileId || targetFolderId !== config.targetFolderId))
		) {
			wrongStep(
				localize(
					'Δείτε το αρχείο και τον φάκελο που ζητά η άσκηση.',
					'Check the file and destination in the exercise.'
				)
			);
			return;
		}
		if (draggedId && draggedId !== targetFolderId) {
			const item = items.find((i) => i.id === draggedId);
			// Let go too early: nothing moved, so nothing is reported.
			if (item && item.parentId !== targetFolderId) {
				if (refuseInsideItself(item, targetFolderId)) return;
				item.parentId = targetFolderId;
				toast.success(localize(`Το '${item.name}' μετακινήθηκε.`, `'${item.name}' was moved.`));
				onAction('drag-drop', { name: item.name, targetFolderId });
			}
		}
	}

	let dragOverId = $state<string | null>(null);

	function handleTileKey(e: KeyboardEvent, item: FileSystemItem) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			chooseFile(item);
			if (e.key === 'Enter') openItem(item);
			return;
		}
		if (selectedItemId !== item.id) return;
		const command = e.ctrlKey || e.metaKey ? e.code : e.key;
		if (command === 'Delete') deleteItem();
		else if (command === 'F2') startRename();
		else if (command === 'KeyC') copyItem(false);
		else if (command === 'KeyX') copyItem(true);
		else if (command === 'KeyV') pasteItem();
		else return;
		e.preventDefault();
	}

	const toolButton =
		'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-md px-2.5 text-sm text-slate-800 hover:bg-slate-200/70 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none disabled:text-slate-400 disabled:hover:bg-transparent';
	const menuItem = 'min-h-11 text-base';
</script>

{#snippet command(
	Icon: typeof Copy,
	label: string,
	guide: string,
	onclick: () => void,
	disabled: boolean,
	color = ''
)}
	<button
		type="button"
		class={[toolButton, !disabled && color]}
		title={label}
		aria-label={label}
		data-guide={guide}
		data-coach={next === guide ? localize(`Πατήστε «${label}».`, `Press “${label}”.`) : undefined}
		{onclick}
		{disabled}
	>
		<Icon class="h-5 w-5" />
		<span class="hidden @4xl:inline">{label}</span>
	</button>
{/snippet}

<svelte:document onfullscreenchange={updatePortalTarget} />

<div class="@container flex h-full flex-col overflow-auto bg-white">
	<!-- Command Bar (Win11 style): the names show when the window has room -->
	<div class="flex shrink-0 flex-wrap items-center gap-0.5 border-b bg-[#f7f9fc] px-2 py-1">
		<button
			type="button"
			data-guide="explorer-new-folder"
			data-coach={next === 'explorer-new-folder'
				? localize('Πατήστε «Νέος Φάκελος».', 'Press New folder.')
				: undefined}
			class={toolButton}
			onclick={() => {
				if (!folderJustCreated) {
					isCreatingFolder = true;
					newItemName = '';
				}
			}}
		>
			<AppIcon id="folder" class="h-6 w-6" />
			{localize('Νέος Φάκελος', 'New folder')}
		</button>
		<div class="mx-1 h-7 w-px bg-slate-300"></div>
		{@render command(
			Scissors,
			localize('Αποκοπή', 'Cut'),
			'explorer-cut',
			() => copyItem(true),
			!selectedItemId
		)}
		{@render command(
			Copy,
			localize('Αντιγραφή', 'Copy'),
			'explorer-copy',
			() => copyItem(false),
			!selectedItemId
		)}
		{@render command(
			ClipboardPaste,
			localize('Επικόλληση', 'Paste'),
			'explorer-paste',
			pasteItem,
			!clipboard
		)}
		<div class="mx-1 h-7 w-px bg-slate-300"></div>
		{@render command(
			Edit,
			localize('Μετονομασία', 'Rename'),
			'explorer-rename',
			startRename,
			!selectedItemId
		)}
		{@render command(
			Trash2,
			localize('Διαγραφή', 'Delete'),
			'explorer-delete',
			deleteItem,
			!selectedItemId,
			'text-red-700'
		)}
	</div>

	{#if goal === 'drag-drop-file' && destination && selectedItemId === fromFile?.id}
		<div class="shrink-0 bg-sky-50 px-3 py-1">
			<button
				type="button"
				class="min-h-12 rounded-lg border border-sky-800 bg-white px-3 text-base font-semibold"
				onclick={movePhoto}
				data-coach={next === 'move-photo'
					? localize('Πατήστε εδώ για μετακίνηση χωρίς σύρσιμο.', 'Move without dragging here.')
					: undefined}
				>{localize(`Μετακίνηση σε «${destination.name}»`, `Move to “${destination.name}”`)}</button
			>
		</div>
	{/if}
	<!-- Address Bar -->
	<div class="flex shrink-0 flex-wrap items-center gap-1 border-b bg-[#eef3fa] px-2 py-1">
		<button
			type="button"
			class={toolButton}
			onclick={goBack}
			disabled={backStack.length === 0}
			title={localize('Πίσω', 'Back')}
			aria-label={localize('Πίσω', 'Back')}
		>
			<ArrowLeft class="h-5 w-5" />
		</button>
		<button
			type="button"
			class={toolButton}
			data-coach={next === 'up'
				? localize('Επιστρέψτε έναν φάκελο επάνω.', 'Go up one folder.')
				: undefined}
			onclick={goUp}
			disabled={currentFolderId === 'root'}
			title={localize('Επάνω, στον φάκελο που τον περιέχει', 'Up, to the folder that holds it')}
			aria-label={localize(
				'Επάνω, στον φάκελο που τον περιέχει',
				'Up, to the folder that holds it'
			)}
		>
			<ArrowUp class="h-5 w-5" />
		</button>
		<nav
			class="flex min-h-11 min-w-40 flex-1 flex-wrap items-center rounded-md border border-slate-300 bg-white px-2"
			aria-label={localize('Διαδρομή φακέλου', 'Folder path')}
		>
			<AppIcon id="this-pc" class="mr-1 h-5 w-5 shrink-0" />
			{#each currentPath as part, i (part.id)}
				{#if i > 0}
					<ChevronRight class="h-4 w-4 shrink-0 text-slate-500" />
				{/if}
				<button
					type="button"
					class="min-h-11 min-w-11 rounded px-1.5 text-left text-sm break-words text-slate-800 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none"
					aria-current={part.id === currentFolderId ? 'page' : undefined}
					onclick={() => navigate(part.id)}
				>
					{part.name}
				</button>
			{/each}
		</nav>
		<!-- Search box: filters the current folder -->
		<div
			class="flex min-h-11 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-2 focus-within:ring-2 focus-within:ring-[#0067c0] @2xl:w-60"
		>
			<Search class="h-4 w-4 shrink-0 text-slate-500" />
			<input
				class="h-10 w-full min-w-0 border-0 bg-transparent p-0 text-sm outline-none placeholder:text-slate-500 focus:ring-0"
				placeholder={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
				aria-label={localize('Αναζήτηση στον φάκελο', 'Search in folder')}
				data-coach={next === 'clear-search'
					? localize(
							'Σβήστε την αναζήτηση για να δείτε όλα τα αρχεία.',
							'Clear the search to see every file.'
						)
					: undefined}
				data-coach-action="type"
				bind:value={searchQuery}
			/>
		</div>
	</div>

	<!-- Content Area with decorative navigation pane -->
	<div class="flex min-h-0 flex-1">
		<!-- Navigation pane: Quick access, like Windows 11 -->
		<nav
			class="hidden w-52 shrink-0 overflow-y-auto border-r bg-slate-50/70 px-1.5 py-2 @2xl:block"
			aria-label={localize('Γρήγορη πρόσβαση', 'Quick access')}
		>
			<p class="px-2 pb-1 text-xs font-semibold text-slate-600">
				{localize('Γρήγορη πρόσβαση', 'Quick access')}
			</p>
			<div class="space-y-0.5 text-sm text-slate-700">
				<button
					type="button"
					class="flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-slate-200/70 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none {currentFolderId ===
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
						class="flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-slate-200/70 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none {folder &&
						folder.id === currentFolderId
							? 'bg-slate-200/70'
							: ''}"
						onclick={() => openQuickAccess(entry)}
						aria-label={localize(`Γρήγορη πρόσβαση: ${entry.name}`, `Quick access: ${entry.name}`)}
					>
						<entry.icon class="h-5 w-5 shrink-0 {entry.color}" />
						<span class="truncate">{entry.name}</span>
					</button>
				{/each}
			</div>
		</nav>

		<ContextMenu.Root>
			<ContextMenu.Trigger class="min-w-0 flex-1 overflow-y-auto p-3">
				<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					data-guide="explorer-files"
					class={[
						'grid min-h-full content-start',
						view === 'icons'
							? 'grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2'
							: 'grid-cols-1 gap-0.5'
					]}
					ondragover={(e) => e.preventDefault()}
					ondrop={(e) => handleDrop(e, currentFolderId)}
				>
					{#if view === 'details' && currentItems.length > 0}
						<div
							class="flex h-9 items-center border-b border-slate-200 px-3 text-sm text-slate-600"
							aria-hidden="true"
						>
							<span class="flex-1 pl-11">{localize('Όνομα', 'Name')}</span>
							<span class="w-40">{localize('Τύπος', 'Type')}</span>
						</div>
					{/if}
					{#each currentItems as item (item.id)}
						<ContextMenu.Root>
							<ContextMenu.Trigger>
								<div
									class={[
										'flex min-h-11 cursor-pointer items-center rounded-md border p-2 text-slate-800 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none',
										view === 'icons' ? 'flex-col gap-1.5' : 'gap-3 px-3',
										dragOverId === item.id
											? 'border-[#0067c0] bg-sky-100'
											: selectedItemId === item.id
												? 'border-[#7db9e8] bg-[#cce8ff]'
												: 'border-transparent hover:bg-[#e5f3ff]',
										clipboard?.action === 'cut' && clipboard.id === item.id && 'opacity-50'
									]}
									role="button"
									tabindex="0"
									aria-pressed={selectedItemId === item.id}
									data-coach={tileHint(item)}
									data-coach-action={correctClip
										? 'doublePress'
										: goal === 'drag-drop-file'
											? 'drag'
											: 'press'}
									onkeydown={(e) => handleTileKey(e, item)}
									onclick={(e) => {
										e.stopPropagation();
										chooseFile(item);
									}}
									ondblclick={() => openItem(item)}
									draggable="true"
									ondragstart={(e) => handleDragStart(e, item.id)}
									ondragover={(e) => {
										if (item.type !== 'folder') return;
										e.preventDefault();
										dragOverId = item.id;
									}}
									ondragleave={() => (dragOverId = null)}
									ondrop={(e) => {
										dragOverId = null;
										if (item.type === 'folder') {
											e.stopPropagation();
											handleDrop(e, item.id);
										}
									}}
								>
									<AppIcon
										id={item.type === 'folder' ? 'folder' : `file-${item.type}`}
										class={view === 'icons' ? 'h-14 w-14' : 'h-8 w-8 shrink-0'}
									/>
									<span
										class={[
											'text-sm leading-snug [overflow-wrap:anywhere]',
											view === 'icons' ? 'line-clamp-3 text-center' : 'min-w-0 flex-1'
										]}
									>
										{item.name}
									</span>
									{#if view === 'details'}
										<span class="w-40 shrink-0 text-sm text-slate-600">{fileType(item)}</span>
									{/if}
								</div>
							</ContextMenu.Trigger>
							<ContextMenu.Content>
								<ContextMenu.Item class={menuItem} onclick={() => openItem(item)}>
									<Folder class="mr-2 h-4 w-4" />
									{localize('Άνοιγμα', 'Open')}
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item
									class={menuItem}
									onclick={() => {
										selectedItemId = item.id;
										copyItem(true);
									}}
								>
									<Scissors class="mr-2 h-4 w-4" />
									{localize('Αποκοπή', 'Cut')}
								</ContextMenu.Item>
								<ContextMenu.Item
									class={menuItem}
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
									class={menuItem}
									onclick={() => {
										selectedItemId = item.id;
										startRename();
									}}
								>
									<Edit class="mr-2 h-4 w-4" />
									{localize('Μετονομασία', 'Rename')}
								</ContextMenu.Item>
								<ContextMenu.Item
									class={[menuItem, 'text-red-700']}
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
							class="col-span-full flex flex-col items-center justify-center py-12 text-base text-slate-600"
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
					class={menuItem}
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
				<ContextMenu.Item class={menuItem} onclick={pasteItem} disabled={!clipboard}>
					<ClipboardPaste class="mr-2 h-4 w-4" />
					{localize('Επικόλληση', 'Paste')}
				</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	</div>

	<!-- Status Bar -->
	<div
		class="flex shrink-0 flex-wrap items-center gap-x-3 border-t bg-slate-50 pl-3 text-sm text-slate-700"
	>
		<span>
			{localize(
				`${currentItems.length} ${currentItems.length === 1 ? 'στοιχείο' : 'στοιχεία'}`,
				`${currentItems.length} ${currentItems.length === 1 ? 'item' : 'items'}`
			)}
		</span>
		{#if selectedItem}
			<span class="min-w-0 border-l border-slate-300 pl-3 [overflow-wrap:anywhere]"
				>{localize(`Επιλεγμένο: ${selectedItem.name}`, `Selected: ${selectedItem.name}`)}</span
			>
		{/if}
		{#if paneNotice}
			<span role="status">{paneNotice}</span>
		{/if}
		<div class="ml-auto flex">
			<button
				type="button"
				class={[toolButton, view === 'details' && 'bg-[#cce8ff]']}
				aria-pressed={view === 'details'}
				title={localize('Προβολή σε λίστα', 'List view')}
				aria-label={localize('Προβολή σε λίστα', 'List view')}
				onclick={() => (view = 'details')}
			>
				<Rows3 class="h-5 w-5" />
			</button>
			<button
				type="button"
				class={[toolButton, view === 'icons' && 'bg-[#cce8ff]']}
				aria-pressed={view === 'icons'}
				title={localize('Προβολή με μεγάλα εικονίδια', 'Large icons view')}
				aria-label={localize('Προβολή με μεγάλα εικονίδια', 'Large icons view')}
				onclick={() => (view = 'icons')}
			>
				<LayoutGrid class="h-5 w-5" />
			</button>
		</div>
	</div>

	<!-- Dialogs -->
	<Dialog.Root bind:open={isCreatingFolder}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Δημιουργία Φακέλου', 'Create Folder')}</Dialog.Title>
			</Dialog.Header>
			<Input
				data-coach={goal === 'create-folder' && !newItemName.trim()
					? localize('Γράψτε ένα όνομα, π.χ. «Εκδρομή».', 'Enter a name, such as “Trip”.')
					: undefined}
				data-coach-action="type"
				bind:value={newItemName}
				class="h-12 text-base"
				aria-label={localize('Όνομα φακέλου', 'Folder name')}
				placeholder={localize('Όνομα φακέλου...', 'Folder name...')}
				onkeydown={(e) => e.key === 'Enter' && createFolder()}
			/>
			<Dialog.Footer>
				<Button
					variant="outline"
					class="h-11 text-base"
					data-coach={goal && goal !== 'create-folder'
						? localize('Πατήστε «Άκυρο».', 'Press Cancel.')
						: undefined}
					onclick={() => (isCreatingFolder = false)}>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button
					class="h-11 text-base"
					data-coach={goal === 'create-folder' && newItemName.trim()
						? localize('Πατήστε «Δημιουργία».', 'Press Create.')
						: undefined}
					onclick={createFolder}
					disabled={!newItemName.trim()}>{localize('Δημιουργία', 'Create')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={isRenaming}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title>{localize('Μετονομασία', 'Rename')}</Dialog.Title>
				{#if goal === 'rename-file'}<Dialog.Description class="text-base text-slate-800"
						>{localize(
							`Νέο όνομα · ${config.newName}. Διατηρήστε την κατάληξη .txt μία φορά.`,
							`New name · ${config.newName}. Keep the .txt ending once.`
						)}</Dialog.Description
					>{/if}
			</Dialog.Header>
			<Input
				bind:value={newItemName}
				class="h-12 text-base"
				data-coach={goal === 'rename-file' && !nameMatches
					? localize(`Αλλάξτε το όνομα σε «${config.newName}».`, `Rename to “${config.newName}”.`)
					: undefined}
				data-coach-action="type"
				aria-label={localize('Νέο όνομα', 'New name')}
				placeholder={localize('Νέο όνομα...', 'New name...')}
				onfocus={(e) => selectName(e.currentTarget)}
				onkeydown={(e) => e.key === 'Enter' && renameItem()}
			/>
			<Dialog.Footer>
				<Button
					variant="outline"
					class="h-11 text-base"
					data-coach={goal && goal !== 'rename-file'
						? localize('Πατήστε «Άκυρο».', 'Press Cancel.')
						: undefined}
					onclick={() => (isRenaming = false)}>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button
					class="h-11 text-base"
					data-coach={goal === 'rename-file' && nameMatches
						? localize('Πατήστε «Αποθήκευση».', 'Press Save.')
						: undefined}
					onclick={renameItem}
					disabled={!newItemName.trim() || !nameMatches}>{localize('Αποθήκευση', 'Save')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<!-- An open file -->
	<Dialog.Root bind:open={() => !!openFile, (open) => !open && (openFileId = null)}>
		<Dialog.Content portalProps={{ to: portalTarget }}>
			<Dialog.Header>
				<Dialog.Title class="pr-8 text-left [overflow-wrap:anywhere]">{openFile?.name}</Dialog.Title
				>
			</Dialog.Header>
			{#if openFile?.type === 'image'}
				<svg
					viewBox="0 0 320 200"
					class="w-full rounded-md"
					role="img"
					aria-label={localize('Φωτογραφία της εξάσκησης', 'Practice photo')}
				>
					{#if openFile.id === '6'}
						<rect width="320" height="200" fill="#d9c7ae" />
						<path d="M0 150h320v50H0z" fill="#a47c56" />
						<path
							d="M104 172c0-44 20-66 56-66s56 22 56 66zM120 72l-4-42 28 20h32l28-20-4 42c0 26-16 42-40 42s-40-16-40-42z"
							fill="#4b5563"
						/>
						<path d="M140 74h10m20 0h10" stroke="#fde68a" stroke-width="9" stroke-linecap="round" />
						<path d="M154 88h12l-6 6z" fill="#f9a8b4" />
						<path
							d="M132 92l-24-4m24 12-24 4m80-12 24-4m-24 12 24 4"
							stroke="#e5e7eb"
							stroke-width="2"
						/>
					{:else}
						<rect width="320" height="200" fill="#9bd3f2" />
						<circle cx="248" cy="46" r="20" fill="#fde68a" />
						<path d="M0 104 54 74l52 24 46-18 60 24z" fill="#7d9a78" />
						<path d="M0 102h320v54H0z" fill="#2b86b8" />
						<path d="M0 152c70-14 150 12 320-8v56H0z" fill="#ecd6a4" />
						<path d="M196 120h54l-10 14h-34zm24-4V76l26 40z" fill="#fff" />
					{/if}
				</svg>
			{:else if openFile}
				<div
					class="min-h-40 rounded-md border border-slate-300 bg-white p-4 text-base whitespace-pre-line text-slate-900"
				>
					{FILE_TEXT[openFile.id] ??
						localize(
							'Αυτό είναι ένα δοκιμαστικό αρχείο για την εξάσκησή σας.',
							'This is a sample file for your practice.'
						)}
				</div>
			{/if}
			<Dialog.Footer>
				<Button
					class="h-11 text-base"
					data-coach={goal
						? localize('Κλείστε την προεπισκόπηση.', 'Close the preview.')
						: undefined}
					onclick={() => (openFileId = null)}>{localize('Κλείσιμο αρχείου', 'Close file')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
