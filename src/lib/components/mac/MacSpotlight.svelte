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
		coaching,
		coachApp,
		apps,
		seed = '',
		onLaunch,
		onClose
	} = $props<{
		coaching?: boolean;
		coachApp?: MacSimApp | null;
		apps: MacSimApp[];
		seed?: string;
		onLaunch: (appId: string) => void;
		onClose: () => void;
	}>();

	let query = $state(seed);

	/** «αριθμομηχανη» finds «Αριθμομηχανή»: accents and capitals do not count. */
	const fold = (t: string) =>
		t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
	const results: MacSimApp[] = $derived(
		query.trim() ? apps.filter((a: MacSimApp) => fold(a.label).includes(fold(query.trim()))) : apps
	);
	/** Moved with the arrow keys; typing goes back to the top result. */
	const needsQuery = $derived(
		coachApp && (!query.trim() || !results.some((app) => app.id === coachApp?.id))
	);
	let picked = $state(0);
	// An empty search has no top result: the list is then just everything there is.
	const topId = $derived(query.trim() ? (results[picked]?.id ?? null) : null);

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
		data-coach={coaching && !coachApp
			? localize('Πατήστε έξω από το Spotlight.', 'Click outside Spotlight.')
			: undefined}
		onclick={onClose}
	></button>

	<div
		class="relative z-10 flex max-h-[70%] w-[92%] max-w-lg flex-col self-start overflow-hidden rounded-[14px] bg-[#f4f4f6]/95 shadow-[0_0_0_0.5px_rgba(0,0,0,0.35),0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
	>
		<div class="flex items-center gap-3 border-b border-black/10 px-4 py-2">
			<Search class="h-6 w-6 shrink-0 text-neutral-500" aria-hidden="true" />
			<!-- svelte-ignore a11y_autofocus -->
			<input
				type="text"
				data-coach={coaching && coachApp && needsQuery
					? localize(`Γράψτε «${coachApp.label}».`, `Type “${coachApp.label}”.`)
					: undefined}
				data-coach-action="type"
				bind:value={query}
				placeholder={localize('Αναζήτηση Spotlight', 'Spotlight Search')}
				aria-label={localize('Πεδίο αναζήτησης Spotlight', 'Spotlight search field')}
				autofocus
				oninput={() => (picked = 0)}
				onkeydown={(e) => {
					const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
					if (step && results.length) {
						e.preventDefault();
						picked = (picked + step + results.length) % results.length;
					}
					if (e.key === 'Enter' && !e.isComposing && topId) {
						e.preventDefault();
						onLaunch(topId);
					}
				}}
				class="w-full border-0 bg-transparent p-0 text-2xl font-light text-neutral-900 outline-none placeholder:text-neutral-600 focus:ring-0"
			/>
		</div>
		<div class="overflow-auto p-1.5">
			{#if results.length > 0}
				<p class="px-2.5 py-1 text-[13px] font-semibold text-neutral-600">
					{localize('Εφαρμογές', 'Applications')}
				</p>
			{/if}
			{#if results.length === 0}
				<p class="px-3 py-3 text-base text-neutral-600">
					{localize(
						'Κανένα αποτέλεσμα. Σβήσε μερικά γράμματα και δοκίμασε ξανά.',
						'No results. Delete some letters and try again.'
					)}
				</p>
			{:else}
				{#each results as app (app.id)}
					<button
						type="button"
						class={cn(
							'flex min-h-11 w-full items-center gap-3 rounded-[8px] px-2.5 py-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							app.id === topId ? 'bg-[#0a60ff] text-white' : 'text-neutral-900 hover:bg-black/10'
						)}
						data-coach={coaching && !needsQuery && coachApp?.id === app.id
							? localize(`Ανοίξτε «${app.label}».`, `Open ${app.label}.`)
							: undefined}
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
