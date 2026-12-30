<script lang="ts">
	import { appState } from '$lib/appState.svelte';
	import { Button } from '$lib/components/ui/button';
	import { toast } from 'svelte-sonner';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import * as ContextMenu from '$lib/components/ui/context-menu';
	import { localize } from '$lib/i18n/ui';

	// --- 1. Sniper Exercise (Hover) ---
	let bubbles = $state(
		Array(5)
			.fill(0)
			.map(() => ({
				id: crypto.randomUUID(),
				x: Math.random() * 90,
				y: Math.random() * 80,
				hovered: false
			}))
	);

	function handleBubbleHover(id: string) {
		const bubble = bubbles.find((b) => b.id === id);
		if (bubble && !bubble.hovered) {
			bubble.hovered = true;
			checkSniperCompletion();
		}
	}

	function checkSniperCompletion() {
		if (bubbles.every((b) => b.hovered)) {
			toast.success(localize('Άσκηση 1: Τέλειος σκοπευτής!', 'Exercise 1: Perfect aim!'));
			appState.updateProgress('module1', 15);
		}
	}

	// --- 2. Click Exercise ---
	let clickTargets = $state([true, true, true]);
	function handleClickTarget(index: number) {
		clickTargets[index] = false;
		if (clickTargets.every((t) => !t)) {
			toast.success(
				localize('Άσκηση 2: Εξαφάνισες τα κουμπιά!', 'Exercise 2: You made the buttons disappear!')
			);
			appState.updateProgress('module1', 30);
		}
	}

	// --- 3. Double Click Exercise ---
	let folderOpen = $state(false);
	function handleDoubleClick() {
		if (!folderOpen) {
			folderOpen = true;
			toast.success(localize('Άσκηση 3: Ο φάκελος άνοιξε!', 'Exercise 3: The folder opened!'));
			appState.updateProgress('module1', 45);
		}
	}

	// --- 4. Drag & Drop Puzzle ---
	let puzzlePieces = $state([
		{ id: 'square', color: 'bg-red-500', name: localize('Τετράγωνο', 'Square'), dropped: false },
		{ id: 'circle', color: 'bg-blue-500', name: localize('Κύκλος', 'Circle'), dropped: false },
		{ id: 'triangle', color: 'bg-green-500', name: localize('Τρίγωνο', 'Triangle'), dropped: false }
	]);
	let draggingItem: string | null = null;

	function handleDragStart(e: DragEvent, pieceId: string) {
		draggingItem = pieceId;
		e.dataTransfer?.setData('text/plain', pieceId);
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
	}

	function handleDrop(e: DragEvent, targetId: string) {
		e.preventDefault();
		const droppedPieceId = draggingItem;
		draggingItem = null;

		if (droppedPieceId === targetId) {
			const piece = puzzlePieces.find((p) => p.id === droppedPieceId);
			if (piece) {
				piece.dropped = true;
				if (puzzlePieces.every((p) => p.dropped)) {
					toast.success(
						localize('Άσκηση 4: Το παζλ ολοκληρώθηκε!', 'Exercise 4: The puzzle is complete!')
					);
					appState.updateProgress('module1', 65);
				}
			}
		} else {
			toast.error(localize('Λάθος σχήμα! Προσπάθησε ξανά.', 'Wrong shape! Try again.'));
		}
	}

	// --- 5. Right Click Exercise ---
	function handleRightClick() {
		toast.success(
			localize('Άσκηση 5: Βρήκες το κρυμμένο μενού!', 'Exercise 5: You found the hidden menu!')
		);
		appState.updateProgress('module1', 80);
	}

	// --- 6. Scroll Exercise ---
	function handleScroll(e: Event) {
		const target = e.currentTarget as HTMLElement;
		// Check if scrolled to the bottom
		if (target.scrollHeight - target.scrollTop === target.clientHeight) {
			toast.success(localize('Άσκηση 6: Έφτασες στο τέλος!', 'Exercise 6: You reached the end!'));
			appState.updateProgress('module1', 100);
		}
	}
</script>

<div class="grid grid-cols-1 gap-6 p-4 md:grid-cols-2 lg:grid-cols-3">
	<!-- 1. Sniper -->
	<Card>
		<CardHeader>
			<CardTitle>{localize('1. Ο Σκοπευτής (Hover)', '1. The Sniper (Hover)')}</CardTitle>
		</CardHeader>
		<CardContent>
			<p class="mb-4 text-sm text-slate-600">
				{localize('Πέρνα τον κέρσορα πάνω από τις φούσκες.', 'Move the cursor over the bubbles.')}
			</p>
			<div class="relative h-48 w-full rounded-md bg-slate-100">
				{#each bubbles as bubble (bubble.id)}
					<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class="absolute h-8 w-8 rounded-full transition-colors"
						class:bg-blue-500={!bubble.hovered}
						class:bg-green-500={bubble.hovered}
						style="left: {bubble.x}%; top: {bubble.y}%"
						onmouseenter={() => handleBubbleHover(bubble.id)}
					></div>
				{/each}
			</div>
		</CardContent>
	</Card>

	<!-- 2. Click -->
	<Card>
		<CardHeader>
			<CardTitle>{localize('2. Το Μοναδικό Κλικ', '2. The Single Click')}</CardTitle>
		</CardHeader>
		<CardContent>
			<p class="mb-4 text-sm text-slate-600">
				{localize(
					'Κάνε κλικ για να εξαφανίσεις τα κουμπιά.',
					'Click to make the buttons disappear.'
				)}
			</p>
			<div class="flex h-48 items-center justify-center gap-2">
				{#each clickTargets as target, i (i)}
					{#if target}
						<Button onclick={() => handleClickTarget(i)}>{localize('Πάτησέ με', 'Click me')}</Button
						>
					{/if}
				{/each}
			</div>
		</CardContent>
	</Card>

	<!-- 3. Double Click -->
	<Card>
		<CardHeader>
			<CardTitle>{localize('3. Ο Διπλός Πράκτορας', '3. The Double Agent')}</CardTitle>
		</CardHeader>
		<CardContent>
			<p class="mb-4 text-sm text-slate-600">
				{localize(
					'Κάνε διπλό κλικ για να ανοίξεις τον φάκελο.',
					'Double-click to open the folder.'
				)}
			</p>
			<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="flex h-48 items-center justify-center"
				ondblclick={handleDoubleClick}
				title={localize('Κάνε διπλό κλικ εδώ', 'Double-click here')}
			>
				<span class="text-6xl transition-transform" class:scale-110={folderOpen}>
					{folderOpen ? '📂' : '📁'}
				</span>
			</div>
		</CardContent>
	</Card>

	<!-- 4. Drag & Drop -->
	<Card class="lg:col-span-2">
		<CardHeader>
			<CardTitle>{localize('4. Το Παζλ (Drag & Drop)', '4. The Puzzle (Drag & Drop)')}</CardTitle>
		</CardHeader>
		<CardContent>
			<p class="mb-4 text-sm text-slate-600">
				{localize('Σύρε κάθε σχήμα στη σωστή του θέση.', 'Drag each shape to its right place.')}
			</p>
			<div class="flex h-48 items-center justify-around">
				<!-- Pieces -->
				<div class="flex flex-col gap-4">
					{#each puzzlePieces as piece (piece.id)}
						{#if !piece.dropped}
							<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
							<!-- svelte-ignore a11y_no_static_element_interactions -->
							<div
								draggable="true"
								ondragstart={(e) => handleDragStart(e, piece.id)}
								class="h-16 w-16 {piece.color} flex cursor-grab items-center justify-center font-bold text-white"
								class:rounded-md={piece.id === 'square'}
								class:rounded-full={piece.id === 'circle'}
								style={piece.id === 'triangle'
									? 'width: 0; height: 0; background-color: transparent; border-left: 32px solid transparent; border-right: 32px solid transparent; border-bottom: 64px solid #10B981;'
									: ''}
							>
								{piece.id !== 'triangle' ? piece.name : ''}
							</div>
						{:else}
							<div class="h-16 w-16"></div>
						{/if}
					{/each}
				</div>
				<!-- Targets -->
				<div class="flex flex-col gap-4">
					{#each puzzlePieces as piece (piece.id)}
						<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div
							ondragover={handleDragOver}
							ondrop={(e) => handleDrop(e, piece.id)}
							class="flex h-16 w-16 items-center justify-center border-2 border-dashed text-slate-400"
							class:rounded-md={piece.id === 'square'}
							class:rounded-full={piece.id === 'circle'}
							class:bg-green-100={piece.dropped}
						>
							{piece.dropped ? '✅' : piece.name}
						</div>
					{/each}
				</div>
			</div>
		</CardContent>
	</Card>

	<!-- 5. Right Click -->
	<Card>
		<ContextMenu.Root>
			<ContextMenu.Trigger>
				<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="flex h-full flex-col items-center justify-center rounded-lg bg-amber-100 p-4 text-center"
					oncontextmenu={(e) => {
						e.preventDefault();
						handleRightClick();
					}}
				>
					<span class="mb-2 text-4xl">🍎</span>
					<p class="font-bold">{localize('Κάνε δεξί κλικ στο μήλο!', 'Right-click the apple!')}</p>
				</div>
			</ContextMenu.Trigger>
			<ContextMenu.Content>
				<ContextMenu.Item>{localize('Φάε με', 'Eat me')}</ContextMenu.Item>
				<ContextMenu.Item>{localize('Ιδιότητες', 'Properties')}</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	</Card>

	<!-- 6. Scroll -->
	<Card class="lg:col-span-3">
		<CardHeader>
			<CardTitle>{localize('6. Ο Τροχός (Scrolling)', '6. The Wheel (Scrolling)')}</CardTitle>
		</CardHeader>
		<CardContent>
			<p class="mb-4 text-sm text-slate-600">
				{localize(
					'Χρησιμοποίησε τη ροδέλα για να βρεις τον κωδικό.',
					'Use the scroll wheel to find the code.'
				)}
			</p>
			<div class="h-64 overflow-y-scroll rounded-md border bg-gray-100 p-4" onscroll={handleScroll}>
				<p>{localize('Συνέχισε να σκρολάρεις...', 'Keep scrolling...')}</p>
				<div class="h-32"></div>
				<p>{localize('Ακόμα λίγο...', 'A little more...')}</p>
				<div class="h-64"></div>
				<p>{localize('Έχεις δυνατά δάχτυλα!', 'You have strong fingers!')}</p>
				<div class="h-96"></div>
				<p>{localize('Είσαι κοντά!', "You're close!")}</p>
				<div class="h-32"></div>
				<p class="text-center text-lg font-bold">
					{localize('Κωδικός: SVELTE-2025', 'Code: SVELTE-2025')}
				</p>
			</div>
		</CardContent>
	</Card>
</div>
