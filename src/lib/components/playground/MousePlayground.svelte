<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Check,
		Copy,
		Folder,
		FolderOpen,
		Move,
		RotateCcw,
		Scroll,
		X,
		ZoomIn
	} from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { localize } from '$lib/i18n/ui';
	import LessonWizard from '../lessons/LessonWizard.svelte';
	import type { WizardStep } from '$lib/wizard/types';
	import { scrollProgress } from './helpers';

	const clickLabels = [
		localize('Πάτησέ με', 'Click me'),
		localize('Κι εδώ', 'Here too'),
		localize('Και εδώ', 'And here')
	];
	const clickTones = ['amber', 'emerald', 'sky'] as const;

	let clickCounts = $state([0, 0, 0]);
	let lastClicked = $state<number | null>(null);
	let totalClicks = $derived(clickCounts.reduce((sum, count) => sum + count, 0));
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);
	const touchScreen =
		typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
	const rightStep: WizardStep = {
		id: 'right',
		target: 'pg-right-click',
		action: 'rightPress',
		task: { type: 'pg-right-click' }
	};
	const mouseSteps: WizardStep[] = [
		{ id: 'click', target: 'pg-click', action: 'press', task: { type: 'pg-click' } },
		{
			id: 'double',
			target: 'pg-double-click',
			action: 'doublePress',
			task: { type: 'pg-double-click' }
		},
		...(touchScreen ? [] : [rightStep])
	];

	function handleSimpleClick(index: number) {
		clickCounts[index] += 1;
		lastClicked = index;
		wizard?.report({ type: 'pg-click' });
	}

	// Διπλό κλικ
	let folderOpen = $state(false);
	let folderHint = $state('');
	let folderClickTimer: ReturnType<typeof setTimeout> | undefined;

	function handleFolderClick() {
		if (folderOpen) return;
		clearTimeout(folderClickTimer);
		folderClickTimer = setTimeout(() => {
			if (!folderOpen) {
				folderHint = localize('Κάντε δύο γρήγορα κλικ συνεχόμενα', 'Click twice quickly in a row');
			}
		}, 300);
	}

	function openFolder() {
		clearTimeout(folderClickTimer);
		folderOpen = true;
		folderHint = '';
		wizard?.report({ type: 'pg-double-click' });
	}

	function resetFolder() {
		clearTimeout(folderClickTimer);
		folderOpen = false;
		folderHint = '';
	}

	function handleFolderKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		openFolder();
	}

	// Δεξί κλικ
	let menuOpen = $state(false);
	let zoomed = $state(false);
	let rightClickMessage = $state('');
	let contextBox = $state<HTMLElement | null>(null);

	function openContextMenu(event: MouseEvent) {
		event.preventDefault();
		menuOpen = true;
		rightClickMessage = '';
		wizard?.report({ type: 'pg-right-click' });
	}

	function chooseMenuItem(item: 'copy' | 'zoom' | 'close') {
		if (item === 'copy') {
			if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
				navigator.clipboard.writeText(localize('Καλημέρα!', 'Good morning!')).catch(() => {});
			}
			menuOpen = false;
			rightClickMessage = localize(
				'Αντιγράψαμε την πρόταση: «Καλημέρα!»',
				'Copied the phrase: “Καλημέρα!”'
			);
		} else if (item === 'zoom') {
			zoomed = !zoomed;
			menuOpen = false;
			rightClickMessage = zoomed
				? localize('Η πρόταση μεγάλωσε!', 'The phrase got bigger!')
				: localize('Η πρόταση ξαναγύρισε στο κανονικό.', 'The phrase is back to normal.');
		} else {
			menuOpen = false;
			rightClickMessage = localize('Το μενού έκλεισε.', 'The menu closed.');
		}
	}

	function handleContextCardClick() {
		menuOpen = false;
		if (!rightClickMessage) {
			rightClickMessage = localize(
				'Το δεξί κλικ ανοίγει το μενού. Δοκιμάστε δεξί κλικ πάνω στην κάρτα.',
				'Right-click opens the menu. Try right-clicking the card.'
			);
		}
	}

	function handleWindowClick(event: MouseEvent) {
		if (!menuOpen) return;
		if (contextBox && event.target instanceof Node && contextBox.contains(event.target)) return;
		menuOpen = false;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') menuOpen = false;
	}

	// Σύρσιμο
	let badgeInBasket = $state(false);
	let drag = $state<{ dx: number; dy: number; x0: number; y0: number; moved: boolean } | null>(
		null
	);
	let overBasket = $state(false);
	let basket = $state<HTMLElement | null>(null);
	let suppressClick = false;
	let suppressTimer: ReturnType<typeof setTimeout> | undefined;
	let dragMessage = $state('');

	function inBasket(event: { clientX: number; clientY: number }) {
		const rect = basket?.getBoundingClientRect();
		if (!rect) return false;
		return (
			event.clientX >= rect.left &&
			event.clientX <= rect.right &&
			event.clientY >= rect.top &&
			event.clientY <= rect.bottom
		);
	}

	function startDrag(event: PointerEvent) {
		if (badgeInBasket) return;
		(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
		drag = { dx: 0, dy: 0, x0: event.clientX, y0: event.clientY, moved: false };
		overBasket = false;
	}

	function moveDrag(event: PointerEvent) {
		if (!drag) return;
		const dx = event.clientX - drag.x0;
		const dy = event.clientY - drag.y0;
		const moved = drag.moved || Math.hypot(dx, dy) > 6;
		drag = { ...drag, dx, dy, moved };
		overBasket = moved && inBasket(event);
	}

	function endDrag(event: PointerEvent) {
		if (!drag) return;
		const moved = drag.moved;
		const hit = moved && inBasket(event);
		drag = null;
		overBasket = false;
		if (!moved) return;

		// A click follows pointerup on the same element; swallow that one so a
		// drag that missed the basket does not also toggle the badge.
		suppressClick = true;
		clearTimeout(suppressTimer);
		suppressTimer = setTimeout(() => (suppressClick = false), 60);

		if (hit) {
			badgeInBasket = true;
			dragMessage = localize(
				'Μπράβο! Το μεταφέρατε στο καλάθι!',
				'Well done! You moved it to the basket!'
			);
		} else {
			dragMessage = localize('Δεν πειράζει, δοκιμάστε ξανά!', 'No problem, try again!');
		}
	}

	function cancelDrag() {
		drag = null;
		overBasket = false;
	}

	function moveBadgeByClick() {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		badgeInBasket = !badgeInBasket;
		dragMessage = badgeInBasket
			? localize('Μπράβο! Το βάλατε στο καλάθι!', 'Well done! You put it in the basket!')
			: localize('Το πήρατε πίσω. Δοκιμάστε ξανά!', 'You took it back. Try again!');
	}

	// Ροδέλα
	const scrollItems = [
		'Αυγά',
		'Γάλα',
		'Ψωμί',
		'Τυρί',
		'Ντομάτες',
		'Πατάτες',
		'Ελαιόλαδο',
		'Μήλα',
		'Μπανάνες',
		'Μέλι'
	];
	let scrollPercent = $state(0);
	let scrollList = $state<HTMLUListElement | null>(null);

	function handleScroll() {
		if (!scrollList) return;
		scrollPercent = scrollProgress(
			scrollList.scrollTop,
			scrollList.scrollHeight,
			scrollList.clientHeight
		);
	}

	const scrollStatus = $derived(
		scrollPercent >= 100
			? localize('Φτάσατε στο τέλος!', 'You reached the end!')
			: scrollPercent === 0
				? localize('Κυλήστε τη ροδέλα πάνω στη λίστα', 'Scroll the wheel over the list')
				: localize(`Κυλήσατε στο ${scrollPercent}%`, `Scrolled to ${scrollPercent}%`)
	);

	onDestroy(() => {
		clearTimeout(folderClickTimer);
		clearTimeout(suppressTimer);
	});
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<div class="relative grid gap-5 lg:grid-cols-2" bind:this={area}>
	<div class="flex justify-end lg:col-span-2">
		<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
			{localize('Δείξτε μου πώς', 'Show me how')}
		</Button>
	</div>
	<!-- 1. Απλό Κλικ -->
	<section
		class="station shadow-soft flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
		aria-labelledby="station-click"
		data-testid="station-click"
	>
		<div class="flex items-center gap-3">
			<span
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-lg font-bold text-brand"
				aria-hidden="true">1</span
			>
			<h2 id="station-click" class="text-xl font-bold text-foreground sm:text-2xl">
				{localize('Απλό Κλικ', 'Single Click')}
			</h2>
		</div>
		<p class="text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Δοκιμάστε να πατήσετε ένα κουμπί. Κάθε κλικ το ανάβει και αλλάζει χρώμα!',
				'Try pressing a button. Each click lights it up and changes its color!'
			)}
		</p>

		<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			{#each clickLabels as label, i (clickTones[i])}
				<button
					type="button"
					class="click-btn"
					class:lit={clickCounts[i] % 2 === 1}
					class:last-clicked={lastClicked === i}
					data-tone={clickTones[i]}
					data-testid="simple-click-{i + 1}"
					data-wizard-target={i === 0 ? 'pg-click' : undefined}
					onclick={() => handleSimpleClick(i)}
				>
					<span class="click-btn-label">{label}</span>
					<span class="click-btn-count"
						>{localize(`${clickCounts[i]} κλικ`, `${clickCounts[i]} clicks`)}</span
					>
				</button>
			{/each}
		</div>

		<div
			class="flex min-h-12 items-center"
			role="status"
			aria-live="polite"
			data-testid="click-feedback"
		>
			{#if totalClicks > 0 && lastClicked !== null}
				<p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold text-success">
					<Check class="h-5 w-5 shrink-0" strokeWidth={2.5} />
					<span>{localize('Ωραίο κλικ!', 'Nice click!')}</span>
					<span class="text-base font-medium text-foreground">
						{localize(
							`Σύνολο: ${totalClicks} κλικ`,
							`Total: ${totalClicks} ${totalClicks === 1 ? 'click' : 'clicks'}`
						)}
					</span>
				</p>
			{:else}
				<p class="text-base text-muted-foreground">
					{localize(
						'Ένα κλικ είναι αρκετό. Δοκιμάστε όποιο κουμπί θέλετε.',
						'One click is enough. Try any button you like.'
					)}
				</p>
			{/if}
		</div>
	</section>

	<!-- 2. Διπλό Κλικ -->
	<section
		class="station shadow-soft flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
		aria-labelledby="station-double"
		data-testid="station-double"
	>
		<div class="flex items-center gap-3">
			<span
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-lg font-bold text-brand"
				aria-hidden="true">2</span
			>
			<h2 id="station-double" class="text-xl font-bold text-foreground sm:text-2xl">
				{localize('Διπλό Κλικ', 'Double Click')}
			</h2>
		</div>
		<p class="text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Δύο γρήγορα κλικ ανοίγουν τον φάκελο. Δοκιμάστε!',
				'Two quick clicks open the folder. Try it!'
			)}
		</p>

		<div class="flex flex-col items-center gap-3">
			<button
				type="button"
				class="folder-btn"
				class:open={folderOpen}
				aria-pressed={folderOpen}
				data-testid="folder-button"
				data-wizard-target="pg-double-click"
				onclick={handleFolderClick}
				ondblclick={openFolder}
				onkeydown={handleFolderKeydown}
			>
				{#if folderOpen}
					<FolderOpen class="h-20 w-20" strokeWidth={1.5} />
				{:else}
					<Folder class="h-20 w-20" strokeWidth={1.5} />
				{/if}
				<span>
					{folderOpen ? localize('Άνοιξε!', 'It opened!') : localize('Φάκελος', 'Folder')}
				</span>
			</button>

			<div
				class="flex min-h-14 flex-col items-center justify-center text-center"
				role="status"
				aria-live="polite"
				data-testid="folder-feedback"
			>
				{#if folderOpen}
					<p class="flex items-center gap-2 text-lg font-semibold text-success">
						<Check class="h-5 w-5 shrink-0" strokeWidth={2.5} />
						{localize('Μπράβο! Άνοιξε ο φάκελος!', 'Well done! The folder opened!')}
					</p>
					<button type="button" class="retry-btn mt-1" onclick={resetFolder}>
						<RotateCcw class="h-4 w-4" strokeWidth={2} />
						{localize('Δοκιμάστε ξανά', 'Try again')}
					</button>
				{:else if folderHint}
					<p
						class="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-2 text-lg font-semibold text-amber-900"
					>
						{folderHint}
					</p>
				{:else}
					<p class="text-base text-muted-foreground">
						{localize(
							'Κάντε δύο γρήγορα κλικ πάνω στον φάκελο.',
							'Double-click the folder (two quick clicks).'
						)}
					</p>
				{/if}
			</div>
		</div>
	</section>

	<!-- 3. Δεξί Κλικ -->
	<section
		class="station shadow-soft flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
		aria-labelledby="station-right"
		data-testid="station-right"
	>
		<div class="flex items-center gap-3">
			<span
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-lg font-bold text-brand"
				aria-hidden="true">3</span
			>
			<h2 id="station-right" class="text-xl font-bold text-foreground sm:text-2xl">
				{localize('Δεξί Κλικ', 'Right Click')}
			</h2>
		</div>
		<p class="text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Το δεξί κλικ ανοίγει ένα μικρό μενού. Δεν χαλάει τίποτα — δοκιμάστε το!',
				'Right-click opens a small menu. Nothing breaks — try it!'
			)}
		</p>

		<div bind:this={contextBox} class="relative">
			<button
				type="button"
				class="context-card"
				aria-haspopup="menu"
				aria-expanded={menuOpen}
				data-testid="right-click-card"
				data-wizard-target="pg-right-click"
				oncontextmenu={openContextMenu}
				onclick={handleContextCardClick}
			>
				<span class="text-lg font-bold text-brand">
					{localize('Κάντε δεξί κλικ εδώ', 'Right-click here')}
				</span>
				<span
					class={zoomed
						? 'text-3xl font-bold text-foreground'
						: 'text-xl font-bold text-foreground'}
				>
					{localize('Καλημέρα!', 'Good morning!')}
				</span>
				<span class="text-base text-muted-foreground">
					{localize('Δεξί κλικ → μενού', 'Right click → menu')}
				</span>
			</button>

			{#if menuOpen}
				<div
					class="context-menu"
					role="menu"
					aria-label={localize('Μενού δεξιού κλικ', 'Right-click menu')}
					data-testid="context-menu"
				>
					<button
						type="button"
						role="menuitem"
						class="menu-item"
						onclick={() => chooseMenuItem('copy')}
					>
						<Copy class="h-5 w-5 shrink-0" strokeWidth={1.75} />
						{localize('Αντιγραφή', 'Copy')}
					</button>
					<button
						type="button"
						role="menuitem"
						class="menu-item"
						onclick={() => chooseMenuItem('zoom')}
					>
						<ZoomIn class="h-5 w-5 shrink-0" strokeWidth={1.75} />
						{localize('Μεγέθυνση', 'Zoom')}
					</button>
					<button
						type="button"
						role="menuitem"
						class="menu-item"
						onclick={() => chooseMenuItem('close')}
					>
						<X class="h-5 w-5 shrink-0" strokeWidth={1.75} />
						{localize('Κλείσιμο', 'Close')}
					</button>
				</div>
			{/if}
		</div>

		<div
			class="flex min-h-12 items-center"
			role="status"
			aria-live="polite"
			data-testid="right-click-feedback"
		>
			{#if rightClickMessage}
				<p class="text-lg font-medium text-foreground">{rightClickMessage}</p>
			{:else}
				<p class="text-base text-muted-foreground">
					{localize(
						'Ένα δεξί κλικ πάνω στην κάρτα ανοίγει τις επιλογές.',
						'One right-click on the card opens the options.'
					)}
				</p>
			{/if}
		</div>
	</section>

	<!-- 4. Σύρσιμο & Ροδέλα -->
	<section
		class="station shadow-soft flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6 lg:col-span-2"
		aria-labelledby="station-drag-scroll"
		data-testid="station-drag-scroll"
	>
		<div class="flex items-center gap-3">
			<span
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-lg font-bold text-brand"
				aria-hidden="true">4</span
			>
			<h2 id="station-drag-scroll" class="text-xl font-bold text-foreground sm:text-2xl">
				{localize('Σύρσιμο & Ροδέλα', 'Drag & Scroll')}
			</h2>
		</div>

		<div class="grid gap-6 md:grid-cols-2">
			<div class="flex flex-col gap-3">
				<h3 class="flex items-center gap-2 text-lg font-bold text-foreground">
					<Move class="h-5 w-5 shrink-0 text-brand" strokeWidth={1.75} />
					{localize('Σύρσιμο (Drag & Drop)', 'Drag & Drop')}
				</h3>
				<p class="text-lg leading-relaxed text-muted-foreground">
					{localize(
						'Σύρετε την κάρτα μέσα στο καλάθι. Ή πατήστε την μία φορά για να μετακινηθεί.',
						'Drag the card into the basket. Or click it once to move it.'
					)}
				</p>

				<div class="flex flex-wrap items-center justify-center gap-3 py-1">
					<div class="flex min-h-[4.5rem] min-w-8 items-center justify-center pb-4 sm:pb-0">
						{#if !badgeInBasket}
							<button
								type="button"
								class="drag-badge"
								class:dragging={!!drag}
								data-testid="drag-badge"
								style={drag ? `transform: translate(${drag.dx}px, ${drag.dy}px)` : ''}
								onpointerdown={startDrag}
								onpointermove={moveDrag}
								onpointerup={endDrag}
								onpointercancel={cancelDrag}
								onclick={moveBadgeByClick}
							>
								<Move class="h-5 w-5 shrink-0" strokeWidth={2} />
								{localize('Σύρε με', 'Drag me')}
							</button>
						{:else}
							<span class="text-base font-semibold text-success">
								✓ {localize('Έτοιμο!', 'Done!')}
							</span>
						{/if}
					</div>

					<span class="hidden text-3xl text-muted-foreground sm:block" aria-hidden="true">→</span>

					<div
						bind:this={basket}
						class="drag-basket"
						class:over={overBasket}
						class:filled={badgeInBasket}
						data-testid="drag-basket"
					>
						{#if badgeInBasket}
							<button
								type="button"
								class="drag-badge in-basket"
								data-testid="drag-badge-in-basket"
								aria-label={localize(
									'Πάρτε το πίσω από το καλάθι',
									'Take it back out of the basket'
								)}
								onclick={moveBadgeByClick}
							>
								<Move class="h-4 w-4 shrink-0" strokeWidth={2} />
								{localize('Μέσα στο καλάθι!', 'In the basket!')}
							</button>
						{:else}
							<span class="text-lg font-bold text-muted-foreground">
								🧺 {localize('Καλάθι', 'Basket')}
							</span>
						{/if}
					</div>
				</div>

				<div
					class="flex min-h-10 items-center"
					role="status"
					aria-live="polite"
					data-testid="drag-feedback"
				>
					{#if dragMessage}
						<p class="text-lg font-medium text-foreground">{dragMessage}</p>
					{:else}
						<p class="text-base text-muted-foreground">
							{localize(
								'Δοκιμάστε να το σύρετε με το ποντίκι ή με το δάχτυλό σας.',
								'Try dragging it with the mouse or your finger.'
							)}
						</p>
					{/if}
				</div>
			</div>

			<div class="flex flex-col gap-3">
				<h3 class="flex items-center gap-2 text-lg font-bold text-foreground">
					<Scroll class="h-5 w-5 shrink-0 text-brand" strokeWidth={1.75} />
					{localize('Ροδέλα (Scroll)', 'Scroll Wheel')}
				</h3>
				<p class="text-lg leading-relaxed text-muted-foreground">
					{localize(
						'Κυλήστε τη ροδέλα πάνω στη λίστα για να δείτε όλα τα είδη.',
						'Scroll the wheel over the list to see all the items.'
					)}
				</p>

				<ul
					bind:this={scrollList}
					class="scroll-box"
					aria-label={localize('Λίστα με δέκα είδη για κύλιση', 'List of ten items to scroll')}
					data-testid="scroll-list"
					onscroll={handleScroll}
				>
					{#each scrollItems as item, i (item)}
						<li class="scroll-item">
							<span class="mr-1 text-muted-foreground tabular-nums" aria-hidden="true"
								>{i + 1}.</span
							>
							{item}
						</li>
					{/each}
				</ul>

				<div
					class="h-3.5 w-full overflow-hidden rounded-full bg-secondary"
					role="progressbar"
					aria-label={localize('Πρόοδος κύλισης', 'Scroll progress')}
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={scrollPercent}
				>
					<div class="h-full rounded-full bg-brand" style="width: {scrollPercent}%"></div>
				</div>

				<p
					class="text-base font-semibold text-foreground"
					role="status"
					aria-live="polite"
					data-testid="scroll-status"
				>
					{scrollStatus}
				</p>
			</div>
		</div>
	</section>
	<LessonWizard bind:this={wizard} bind:open={wizardOpen} container={area} steps={mouseSteps} />
</div>

<style>
	button:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: 2px;
	}

	.click-btn {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
		min-height: 4.75rem;
		padding: 0.65rem 0.5rem;
		border: 2px solid transparent;
		border-bottom-width: 5px;
		border-radius: 1rem;
		font-family: inherit;
		font-weight: 700;
		line-height: 1.2;
		cursor: pointer;
		transition:
			background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
			color 160ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1),
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.click-btn:active {
		transform: translateY(2px);
		border-bottom-width: 2px;
	}
	.click-btn.last-clicked {
		box-shadow: 0 0 0 3px oklch(0.47 0.165 259 / 0.28);
	}
	.click-btn[data-tone='amber'] {
		background-color: #fef3c7;
		color: #78350f;
		border-color: #d97706;
		border-bottom-color: #b45309;
	}
	.click-btn[data-tone='amber'].lit {
		background-color: #92400e;
		color: #ffffff;
		border-color: #78350f;
		border-bottom-color: #451a03;
	}
	.click-btn[data-tone='emerald'] {
		background-color: #d1fae5;
		color: #064e3b;
		border-color: #059669;
		border-bottom-color: #047857;
	}
	.click-btn[data-tone='emerald'].lit {
		background-color: #065f46;
		color: #ffffff;
		border-color: #064e3b;
		border-bottom-color: #022c22;
	}
	.click-btn[data-tone='sky'] {
		background-color: #e0f2fe;
		color: #0c4a6e;
		border-color: #0284c7;
		border-bottom-color: #0369a1;
	}
	.click-btn[data-tone='sky'].lit {
		background-color: #075985;
		color: #ffffff;
		border-color: #0c4a6e;
		border-bottom-color: #082f49;
	}
	.click-btn-label {
		font-size: 1.1rem;
	}
	.click-btn-count {
		font-size: 0.9rem;
		font-weight: 600;
		opacity: 0.88;
	}

	.folder-btn {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		width: 100%;
		max-width: 18rem;
		min-height: 10rem;
		padding: 1rem;
		border: 2px solid #d97706;
		border-bottom-width: 5px;
		border-radius: 1.25rem;
		background-color: #fffbeb;
		color: #78350f;
		font-family: inherit;
		font-size: 1.25rem;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
			color 180ms cubic-bezier(0.22, 1, 0.36, 1),
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.folder-btn:hover {
		background-color: #fef3c7;
	}
	.folder-btn:active {
		transform: translateY(2px);
	}
	.folder-btn.open {
		border-color: #059669;
		background-color: #ecfdf5;
		color: #064e3b;
	}
	.folder-btn.open:hover {
		background-color: #d1fae5;
	}

	.retry-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.75rem;
		padding: 0.35rem 1rem;
		border: 1px solid oklch(0.25 0.03 260 / 0.2);
		border-radius: 999px;
		background: var(--card);
		color: var(--foreground);
		font-family: inherit;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
	}
	.retry-btn:hover {
		background: var(--secondary);
	}

	.context-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		width: 100%;
		min-height: 9rem;
		padding: 1rem 1.25rem;
		border: 2px dashed oklch(0.47 0.03 257 / 0.55);
		border-radius: 1.25rem;
		background-color: #f8fafc;
		color: var(--foreground);
		font-family: inherit;
		text-align: center;
		cursor: context-menu;
		transition:
			border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.context-card:hover {
		border-color: var(--brand);
		background-color: oklch(0.97 0.015 259);
	}
	.context-menu {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		width: 13rem;
		max-width: calc(100% - 1rem);
		padding: 0.35rem;
		transform: translate(-50%, -50%);
		border: 1px solid oklch(0.25 0.03 260 / 0.18);
		border-radius: 0.9rem;
		background: var(--card);
		box-shadow:
			0 1px 2px oklch(0.25 0.02 260 / 0.08),
			0 10px 28px oklch(0.25 0.02 260 / 0.18);
	}
	.menu-item {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0.45rem 0.75rem;
		border: 0;
		border-radius: 0.65rem;
		background: transparent;
		color: var(--foreground);
		font-family: inherit;
		font-size: 1.05rem;
		font-weight: 600;
		text-align: left;
		cursor: pointer;
	}
	.menu-item:hover {
		background: var(--secondary);
	}

	.drag-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 3.5rem;
		padding: 0.5rem 1.25rem;
		border: 2px solid var(--brand-edge);
		border-bottom-width: 4px;
		border-radius: 1rem;
		background-color: var(--brand);
		color: var(--brand-foreground);
		font-family: inherit;
		font-size: 1.05rem;
		font-weight: 700;
		cursor: grab;
		touch-action: none;
		user-select: none;
		transition:
			background-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.drag-badge.dragging {
		position: relative;
		z-index: 10;
		cursor: grabbing;
		transition: none;
	}
	.drag-badge.in-basket {
		min-height: 3rem;
		padding: 0.35rem 0.9rem;
		border-color: oklch(0.38 0.1 155);
		border-bottom-width: 3px;
		background-color: var(--success);
		font-size: 0.95rem;
		cursor: pointer;
	}
	.drag-basket {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 9rem;
		min-height: 4.5rem;
		padding: 0.75rem;
		border: 3px dashed oklch(0.47 0.03 257 / 0.6);
		border-radius: 1rem;
		background-color: var(--card);
		text-align: center;
		transition:
			border-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.drag-basket.over {
		border-color: var(--brand);
		background-color: oklch(0.94 0.03 259);
	}
	.drag-basket.filled {
		border-style: solid;
		border-color: var(--success);
		background-color: oklch(0.96 0.03 155);
	}

	.scroll-box {
		box-sizing: border-box;
		max-height: 11rem;
		min-height: 11rem;
		margin: 0;
		padding: 0.5rem;
		list-style: none;
		overflow-y: auto;
		border: 2px solid oklch(0.47 0.03 257 / 0.55);
		border-radius: 1rem;
		background-color: var(--card);
	}
	.scroll-item {
		padding: 0.55rem 0.75rem;
		border-radius: 0.5rem;
		font-size: 1.05rem;
		line-height: 1.5;
	}
	.scroll-item:nth-child(odd) {
		background-color: var(--secondary);
	}
</style>
