<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import type { Lesson } from '$lib/db/schema';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardDescription } from '$lib/components/ui/card';
	import {
		Minus,
		Square,
		X,
		GripHorizontal,
		Wifi,
		Bluetooth,
		Volume2,
		Sun,
		Battery
	} from '@lucide/svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import { localize } from '$lib/i18n/ui';

	let { lesson, onComplete, onBack } = $props<{
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	const config = untrack(() => lesson.config) as { action?: string } | null;
	const action = config?.action || 'open';

	// Window state
	let windowState = $state({
		isOpen: ['minimize', 'maximize', 'close', 'restore'].includes(action),
		isMinimized: action === 'restore',
		isMaximized: false,
		x: 100,
		y: 50
	});

	let quickSettingsOpen = $state(false);
	let settings = $state({
		wifi: true,
		bluetooth: false,
		volume: 80,
		brightness: 100
	});

	let completed = $state(false);
	let isDragging = false;
	let dragOffset = { x: 0, y: 0 };

	// Actions
	function openWindow() {
		if (action !== 'open' || completed) return;
		windowState.isOpen = true;
		windowState.isMinimized = false;
		completeLesson();
	}

	function minimize() {
		if (action !== 'minimize' || completed) return;
		if (windowState.isOpen && !windowState.isMinimized) {
			windowState.isMinimized = true;
			completeLesson();
		}
	}

	function restoreFromTaskbar() {
		if (action !== 'restore' || completed) return;
		if (windowState.isMinimized) {
			windowState.isMinimized = false;
			completeLesson();
		}
	}

	function toggleMaximize() {
		if (action !== 'maximize' || completed) return;
		if (windowState.isOpen && !windowState.isMinimized) {
			windowState.isMaximized = !windowState.isMaximized;
			completeLesson();
		}
	}

	function closeWindow() {
		if (action !== 'close' || completed) return;
		if (windowState.isOpen) {
			windowState.isOpen = false;
			completeLesson();
		}
	}

	function toggleQuickSettings() {
		quickSettingsOpen = !quickSettingsOpen;
	}

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => {
		clearTimeout(completeTimer);
		stopDrag();
	});

	function completeLesson() {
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

	// Dragging
	function startDrag(e: MouseEvent) {
		if (windowState.isMaximized) return;
		isDragging = true;
		dragOffset.x = e.clientX - windowState.x;
		dragOffset.y = e.clientY - windowState.y;
		window.addEventListener('mousemove', onDrag);
		window.addEventListener('mouseup', stopDrag);
	}

	function onDrag(e: MouseEvent) {
		if (!isDragging) return;
		windowState.x = e.clientX - dragOffset.x;
		windowState.y = e.clientY - dragOffset.y;
	}

	function stopDrag() {
		isDragging = false;
		window.removeEventListener('mousemove', onDrag);
		window.removeEventListener('mouseup', stopDrag);
	}

	// Get instruction text based on action
	const instructions = {
		open: localize(
			'Κάντε κλικ στο κουμπί «📝 Σημειωματάριο» στη γραμμή εργασιών για να ανοίξετε την εφαρμογή.',
			'Click the "📝 Notepad" button on the taskbar to open the app.'
		),
		minimize: localize(
			'Κάντε κλικ στο κουμπί (-) στην πάνω δεξιά γωνία για να ελαχιστοποιήσετε το παράθυρο.',
			'Click the (-) button in the top-right corner to minimize the window.'
		),
		restore: localize(
			'Κάντε κλικ ξανά στο «📝 Σημειωματάριο» στη γραμμή εργασιών για να επαναφέρετε το παράθυρο.',
			'Click "📝 Notepad" on the taskbar again to restore the window.'
		),
		maximize: localize(
			'Κάντε κλικ στο κουμπί (☐) για να μεγιστοποιήσετε το παράθυρο.',
			'Click the (☐) button to maximize the window.'
		),
		close: localize(
			'Κάντε κλικ στο κουμπί (X) για να κλείσετε το παράθυρο.',
			'Click the (X) button to close the window.'
		),
		'quick-settings': localize(
			'Ανοίξτε τις Γρήγορες Ρυθμίσεις (κάτω δεξιά) και βάλτε την ένταση στο 50%.',
			'Open Quick Settings (bottom right) and set the volume to 50%.'
		)
	};
</script>

<LessonTemplate {lesson} {onBack}>
	<Card>
		<CardHeader>
			<CardDescription>
				{instructions[action as keyof typeof instructions]}
			</CardDescription>
		</CardHeader>
		<CardContent>
			<!-- Desktop Simulation -->
			<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div
				class="relative h-[500px] w-full overflow-hidden rounded-lg border-4 border-slate-800 bg-[url('https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center shadow-2xl"
				onclick={() => {
					if (quickSettingsOpen) quickSettingsOpen = false;
				}}
			>
				<!-- The Window -->
				{#if windowState.isOpen && !windowState.isMinimized}
					<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<div
						class="absolute flex max-w-full flex-col overflow-hidden rounded-lg bg-white shadow-xl transition-all duration-100"
						style="left: clamp(0px, {windowState.isMaximized
							? 0
							: windowState.x}px, max(0px, 100% - 400px)); top: clamp(0px, {windowState.isMaximized
							? 0
							: windowState.y}px, 50%); width: {windowState.isMaximized
							? '100%'
							: '400px'}; height: {windowState.isMaximized ? '100%' : '300px'};"
						onclick={(e) => e.stopPropagation()}
					>
						<!-- Title Bar -->
						<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<div
							class="flex min-h-12 cursor-move flex-wrap items-center justify-between border-b bg-slate-100 px-2 select-none"
							onmousedown={startDrag}
							role="group"
						>
							<div class="flex items-center text-sm text-slate-600">
								<GripHorizontal class="mr-2 h-4 w-4" />
								{localize('Σημειωματάριο', 'Notepad')}
							</div>
							<div class="flex gap-1">
								<Button
									variant="ghost"
									size="icon"
									class="h-11 w-11 hover:bg-slate-200"
									onclick={minimize}
									aria-label={localize('Ελαχιστοποίηση', 'Minimize')}
									data-coach={action === 'minimize' && !completed && !quickSettingsOpen
										? localize('Ελαχιστοποιήστε το παράθυρο.', 'Minimize the window.')
										: undefined}
								>
									<Minus class="h-4 w-4" />
								</Button>
								<Button
									variant="ghost"
									size="icon"
									class="h-11 w-11 hover:bg-slate-200"
									onclick={toggleMaximize}
									aria-label={localize('Μεγιστοποίηση', 'Maximize')}
									data-coach={action === 'maximize' && !completed && !quickSettingsOpen
										? localize('Μεγιστοποιήστε το παράθυρο.', 'Maximize the window.')
										: undefined}
								>
									<Square class="h-4 w-4" />
								</Button>
								<Button
									variant="destructive"
									size="icon"
									class="h-11 w-11"
									onclick={closeWindow}
									aria-label={localize('Κλείσιμο', 'Close')}
									data-coach={action === 'close' && !completed && !quickSettingsOpen
										? localize('Κλείστε το παράθυρο.', 'Close the window.')
										: undefined}
								>
									<X class="h-4 w-4" />
								</Button>
							</div>
						</div>
						<!-- Content -->
						<div class="flex-1 p-4">
							<textarea
								class="h-full w-full resize-none border-none font-mono text-sm outline-none"
								placeholder={localize('Γράψε εδώ τις σημειώσεις σου...', 'Type your notes here...')}
							></textarea>
						</div>
					</div>
				{/if}

				<!-- Quick Settings Panel -->
				{#if quickSettingsOpen}
					<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<div
						class="absolute right-0 bottom-16 w-80 max-w-full animate-in rounded-xl border border-slate-700 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur duration-200 slide-in-from-bottom-5 fade-in"
						onclick={(e) => e.stopPropagation()}
					>
						<div class="mb-6 grid grid-cols-2 gap-4">
							<button
								class="flex h-20 flex-col items-start justify-between rounded-lg p-3 transition-colors {settings.wifi
									? 'bg-blue-600 text-white'
									: 'bg-slate-700 text-slate-300'}"
								onclick={() => (settings.wifi = !settings.wifi)}
							>
								<Wifi class="h-6 w-6" />
								<span class="text-sm font-medium">Wi-Fi</span>
							</button>
							<button
								class="flex h-20 flex-col items-start justify-between rounded-lg p-3 transition-colors {settings.bluetooth
									? 'bg-blue-600 text-white'
									: 'bg-slate-700 text-slate-300'}"
								onclick={() => (settings.bluetooth = !settings.bluetooth)}
							>
								<Bluetooth class="h-6 w-6" />
								<span class="text-sm font-medium">Bluetooth</span>
							</button>
						</div>

						<div class="space-y-6">
							<div class="flex items-center gap-4">
								<Sun class="h-5 w-5 text-slate-400" />
								<input
									type="range"
									bind:value={settings.brightness}
									max={100}
									step={1}
									class="h-11 min-w-0 flex-1"
									aria-label={localize('Φωτεινότητα', 'Brightness')}
								/>
							</div>
							<div class="flex items-center gap-4">
								<Volume2 class="h-5 w-5 text-slate-400" />
								<input
									type="range"
									value={settings.volume}
									oninput={(event) => {
										settings.volume = event.currentTarget.valueAsNumber;
										if (action === 'quick-settings' && settings.volume === 50) completeLesson();
									}}
									max={100}
									step={1}
									class="h-11 min-w-0 flex-1"
									data-coach-action="drag"
									aria-label={localize('Ένταση ήχου', 'Volume')}
									data-coach={!completed && action === 'quick-settings' && settings.volume !== 50
										? localize('Ρυθμίστε την ένταση στο 50%.', 'Set volume to 50%.')
										: undefined}
								/>
								<span class="w-8 text-right text-sm text-slate-400">{settings.volume}%</span>
							</div>
						</div>

						<div
							class="mt-6 flex items-center justify-between border-t border-slate-700 pt-4 text-xs text-slate-400"
						>
							<div class="flex items-center gap-2">
								<Battery class="h-4 w-4" />
								<span>85%</span>
							</div>
							<button class="hover:text-white"
								>{localize('Όλες οι ρυθμίσεις', 'All settings')}</button
							>
						</div>
					</div>
				{/if}

				<!-- Taskbar -->
				<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<div
					class="absolute right-0 bottom-0 left-0 flex min-h-12 flex-wrap items-center justify-between bg-slate-900/90 px-1 backdrop-blur"
					onclick={(e) => e.stopPropagation()}
				>
					<!-- Start & Apps -->
					<div class="flex items-center gap-2">
						<Button
							variant="secondary"
							aria-label={localize('Έναρξη', 'Start')}
							class="size-11 rounded-sm bg-blue-600 text-white hover:bg-blue-500"
							onclick={() => toast.info(localize('Μενού Έναρξη', 'Start Menu'))}
						>
							<div class="grid grid-cols-2 gap-[2px]">
								<div class="h-1.5 w-1.5 bg-white"></div>
								<div class="h-1.5 w-1.5 bg-white"></div>
								<div class="h-1.5 w-1.5 bg-white"></div>
								<div class="h-1.5 w-1.5 bg-white"></div>
							</div>
						</Button>

						<!-- Taskbar Item -->
						<div class="group relative">
							<Button
								variant="ghost"
								class="min-h-11 bg-slate-700 px-2 text-white hover:bg-slate-600"
								onclick={windowState.isMinimized ? restoreFromTaskbar : openWindow}
								aria-label={windowState.isMinimized
									? localize('Επαναφορά Σημειωματάριου', 'Restore Notepad')
									: localize('Άνοιγμα Σημειωματάριου', 'Open Notepad')}
								data-coach={!completed && action === 'open' && !windowState.isOpen
									? localize('Ανοίξτε το Σημειωματάριο.', 'Open Notepad.')
									: !completed && action === 'restore' && windowState.isMinimized
										? localize('Επαναφέρετε το Σημειωματάριο.', 'Restore Notepad.')
										: undefined}
							>
								📝 {localize('Σημειωματάριο', 'Notepad')}
							</Button>
							{#if windowState.isOpen}
								<div class="absolute bottom-0 h-1 w-full rounded-full bg-blue-400"></div>
							{/if}
						</div>
					</div>

					<!-- System Tray -->
					<div class="flex h-full items-center gap-2">
						<button
							class="flex h-11 items-center gap-2 rounded px-2 py-1 transition-colors hover:bg-slate-700"
							aria-expanded={quickSettingsOpen}
							onclick={toggleQuickSettings}
							aria-label={localize('Γρήγορες Ρυθμίσεις', 'Quick Settings')}
							data-coach={!completed &&
							quickSettingsOpen &&
							action !== 'quick-settings' &&
							windowState.isOpen &&
							!windowState.isMinimized
								? localize('Κλείστε τις Γρήγορες Ρυθμίσεις.', 'Close Quick Settings.')
								: !completed && !quickSettingsOpen && action === 'quick-settings'
									? localize('Ανοίξτε τις Γρήγορες Ρυθμίσεις.', 'Open Quick Settings.')
									: undefined}
						>
							<Wifi class="h-4 w-4 text-white" />
							<Volume2 class="h-4 w-4 text-white" />
							<Battery class="h-4 w-4 text-white" />
						</button>
						<div
							class="hidden h-full cursor-default flex-col items-end justify-center rounded px-2 text-xs text-white hover:bg-slate-700 lg:flex"
						>
							<span
								>{new Date().toLocaleTimeString(localize('el-GR', 'en-GB'), {
									hour: '2-digit',
									minute: '2-digit'
								})}</span
							>
							<span
								>{new Date().toLocaleDateString(localize('el-GR', 'en-GB'), {
									day: '2-digit',
									month: '2-digit',
									year: 'numeric'
								})}</span
							>
						</div>
					</div>
				</div>
			</div>
		</CardContent>
	</Card>
</LessonTemplate>
