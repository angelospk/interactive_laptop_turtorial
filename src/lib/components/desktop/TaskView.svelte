<script lang="ts">
	import { X } from 'lucide-svelte';
	import type { Icon as LucideIcon } from 'lucide-svelte';
	import { getContext } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import AppIcon from './AppIcon.svelte';
	import Wallpaper from './Wallpaper.svelte';
	import WindowSketch from './WindowSketch.svelte';

	/**
	 * Windows 11 Task View: every open window as a thumbnail card (title bar with
	 * the app icon and name, a sketch of its content) over the wallpaper.
	 * Clicking a card brings that window forward; the small × on a card closes
	 * that window — exactly what the real Task View does. The strip at the bottom
	 * shows the one desktop there is; «Νέα επιφάνεια» is left out, because a
	 * button that does nothing teaches nothing.
	 */
	let {
		coachClose,
		isOpen = false,
		openApps = [],
		availableApps = [],
		onClose,
		onAppClick,
		onCloseApp
	} = $props<{
		coachClose?: boolean;
		isOpen: boolean;
		openApps: { id: string; appId: string; minimized: boolean; maximized: boolean }[];
		availableApps: { id: string; name: string; icon: typeof LucideIcon }[];
		onClose: () => void;
		onAppClick: (instanceId: string) => void;
		/** Optional: close a window straight from its thumbnail. */
		onCloseApp?: (instanceId: string) => void;
	}>();

	const desktopTheme = getContext<(() => 'bloom' | 'dark' | 'sunset') | undefined>('desktop-theme');
	const theme = $derived(desktopTheme?.() ?? 'bloom');

	function handleAppClick(instanceId: string) {
		onAppClick(instanceId);
		onClose();
	}

	function handleBackdropClick(e: MouseEvent) {
		if (e.target === e.currentTarget) {
			onClose();
		}
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isOpen) onClose();
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if isOpen}
	<!-- click-outside backdrop; the named close button is the keyboard path -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		class="absolute inset-0 isolate z-40 flex flex-col [font-family:Segoe_UI,system-ui,sans-serif]"
		onclick={handleBackdropClick}
		data-testid="task-view"
	>
		<!-- The open windows step aside: only the darkened wallpaper stays behind -->
		<div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
			<Wallpaper {theme} />
			<div class="absolute inset-0 bg-slate-950/55"></div>
		</div>

		<!-- Header -->
		<div class="flex shrink-0 items-center justify-between px-4 pt-4 sm:px-8">
			<h2 class="text-xl font-semibold text-white drop-shadow">
				{localize('Προβολή Εργασιών', 'Task View')}
			</h2>
			<button
				type="button"
				class="flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
				aria-label={localize('Κλείσιμο', 'Close')}
				data-coach={coachClose
					? localize('Κλείστε την Προβολή Εργασιών.', 'Close Task View.')
					: undefined}
				onclick={onClose}
			>
				<X class="h-5 w-5" />
			</button>
		</div>

		<!-- Windows Grid -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div
			class="flex min-h-0 flex-1 justify-center overflow-y-auto px-4 py-3 sm:px-8"
			onclick={handleBackdropClick}
		>
			{#if openApps.length === 0}
				<p class="m-auto rounded-lg bg-black/40 px-5 py-3 text-lg text-white">
					{localize('Δεν υπάρχουν ανοιχτά παράθυρα', 'No open windows')}
				</p>
			{:else}
				<div class="m-auto flex w-full max-w-5xl flex-wrap justify-center gap-5">
					{#each openApps as app (app.id)}
						{@const appDef = availableApps.find(
							(a: { id: string; name: string; icon: typeof LucideIcon }) => a.id === app.appId
						)}
						{#if appDef}
							<div class="w-80 max-w-full">
								<!-- Caption above the thumbnail, like Windows -->
								<div
									class="mb-1 flex min-h-11 items-center gap-2 pl-1 text-[0.9375rem] text-white drop-shadow"
								>
									<AppIcon id={appDef.id} fallback={appDef.icon} class="h-5 w-5 shrink-0" />
									<span class="truncate">{appDef.name}</span>
									{#if app.minimized}
										<span class="shrink-0 text-[0.8125rem] text-slate-200"
											>{localize('(ελαχιστοποιημένο)', '(minimized)')}</span
										>
									{/if}
									{#if onCloseApp}
										<button
											type="button"
											class="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded text-white transition-colors hover:bg-[#c42b1c] focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
											aria-label={localize(`Κλείσιμο ${appDef.name}`, `Close ${appDef.name}`)}
											onclick={() => onCloseApp?.(app.id)}
										>
											<X class="h-5 w-5" />
										</button>
									{/if}
								</div>
								<button
									type="button"
									class={cn(
										'flex aspect-[16/10] w-full flex-col overflow-hidden rounded-lg border-2 border-white/20 bg-white text-left shadow-xl transition-colors hover:border-sky-300 focus-visible:border-sky-300 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none',
										app.minimized && 'opacity-80'
									)}
									onclick={() => handleAppClick(app.id)}
									aria-label={localize(
										`Μετάβαση στο παράθυρο ${appDef.name}`,
										`Switch to ${appDef.name} window`
									)}
								>
									<!-- Thumbnail: a sketch of the window -->
									<span
										class="flex h-6 shrink-0 items-center gap-1.5 border-b border-black/5 bg-[#f3f3f3] px-2"
									>
										<AppIcon id={appDef.id} fallback={appDef.icon} class="h-3.5 w-3.5" />
										<span class="truncate text-[0.6875rem] text-neutral-700">{appDef.name}</span>
										<svg viewBox="0 0 44 10" class="ml-auto h-2.5 w-11 shrink-0" aria-hidden="true">
											<path
												d="M2 5h7M19 2h6v6h-6zM36 2l6 6M42 2l-6 6"
												fill="none"
												stroke="#5c6570"
												stroke-width="1.2"
											/>
										</svg>
									</span>
									<span class="block min-h-0 flex-1"><WindowSketch id={appDef.id} /></span>
								</button>
							</div>
						{/if}
					{/each}
				</div>
			{/if}
		</div>

		<!-- Virtual desktops strip -->
		<div class="flex shrink-0 items-end justify-center px-8 pt-2 pb-16">
			<div class="flex flex-col items-center gap-1">
				<span
					class="relative h-16 w-28 overflow-hidden rounded-md border-2 border-sky-300 shadow"
					aria-hidden="true"
				>
					<Wallpaper {theme} />
				</span>
				<span class="text-[0.8125rem] text-white drop-shadow"
					>{localize('Επιφάνεια εργασίας 1', 'Desktop 1')}</span
				>
			</div>
		</div>
	</div>
{/if}
