<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import type { MacSimApp } from '$lib/lessons/macSim';
	import { AppIcon } from '$lib/components/ui/app-icon';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Spotlight search overlay. Typing filters the apps; the goal completes only
	 * when the learner ACTIVATES a result (opens it), which the parent turns into a
	 * `mac-app-opened{source:'spotlight'}` event (codex plan review). Enter opens the
	 * highlighted top result, as on a Mac.
	 */
	let {
		apps,
		seed = '',
		onLaunch,
		onClose
	} = $props<{
		apps: MacSimApp[];
		seed?: string;
		onLaunch: (appId: string) => void;
		onClose: () => void;
	}>();

	let query = $state(seed);

	const results = $derived(
		query.trim()
			? apps.filter((a: MacSimApp) => a.label.toLowerCase().includes(query.trim().toLowerCase()))
			: apps
	);
	// An empty search has no top result: the list is then just everything there is.
	const topId = $derived(query.trim() ? (results[0]?.id ?? null) : null);

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div
	class="absolute inset-0 z-30 flex justify-center bg-black/15 pt-16"
	role="dialog"
	aria-modal="true"
	aria-label="Spotlight"
>
	<!-- Backdrop click closes -->
	<button
		type="button"
		class="absolute inset-0 cursor-default"
		aria-label={localize('Κλείσιμο', 'Close')}
		onclick={onClose}
	></button>

	<div
		class="relative z-10 flex max-h-[70%] w-[80%] max-w-lg flex-col self-start overflow-hidden rounded-[14px] bg-[#f4f4f6]/95 shadow-[0_0_0_0.5px_rgba(0,0,0,0.35),0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
	>
		<div class="flex items-center gap-3 border-b border-black/10 px-4 py-2">
			<Search class="h-6 w-6 shrink-0 text-neutral-500" aria-hidden="true" />
			<!-- svelte-ignore a11y_autofocus -->
			<input
				type="text"
				bind:value={query}
				placeholder={localize('Αναζήτηση Spotlight', 'Spotlight Search')}
				aria-label={localize('Πεδίο αναζήτησης Spotlight', 'Spotlight search field')}
				autofocus
				onkeydown={(e) => {
					if (e.key === 'Enter' && !e.isComposing && topId) {
						e.preventDefault();
						onLaunch(topId);
					}
				}}
				class="w-full border-0 bg-transparent p-0 text-2xl font-light text-neutral-900 outline-none placeholder:text-neutral-500 focus:ring-0"
			/>
		</div>
		<div class="overflow-auto p-1.5">
			{#if results.length > 0}
				<p class="px-2.5 py-1 text-[11px] font-semibold text-neutral-500">
					{localize('Εφαρμογές', 'Applications')}
				</p>
			{/if}
			{#if results.length === 0}
				<p class="px-3 py-3 text-sm text-neutral-500">
					{localize('Κανένα αποτέλεσμα.', 'No results.')}
				</p>
			{:else}
				{#each results as app (app.id)}
					<button
						type="button"
						class={cn(
							'flex w-full items-center gap-3 rounded-[8px] px-2.5 py-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							app.id === topId ? 'bg-[#0a60ff] text-white' : 'text-neutral-900 hover:bg-black/10'
						)}
						onclick={() => onLaunch(app.id)}
					>
						<AppIcon
							id={app.id}
							kind={app.kind}
							emoji={app.icon}
							platform="mac"
							class="h-8 w-8 rounded-[8px] text-lg"
						/>
						<span class="text-base font-medium">{app.label}</span>
					</button>
				{/each}
			{/if}
		</div>
	</div>
</div>
