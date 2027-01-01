<script lang="ts">
	import {
		Search,
		Power,
		User,
		ChevronRight,
		ChevronLeft,
		Moon,
		RotateCcw,
		Lock
	} from 'lucide-svelte';
	import type { Icon as LucideIcon } from 'lucide-svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import AppIcon from './AppIcon.svelte';

	/**
	 * The Windows 11 Start menu: search on top, the pinned apps grid, a
	 * «Προτεινόμενα» list of recent documents, and the user / power row at the
	 * bottom. «Όλες οι εφαρμογές» switches to the alphabetical list and back.
	 * Power options are shown as on a real PC, but choosing one explains that
	 * the practice computer does not switch off — nothing is ever lost.
	 */
	let {
		coachApp,
		isOpen,
		apps = [],
		onAppClick,
		onClose
	} = $props<{
		coachApp?: string;
		isOpen: boolean;
		apps: { id: string; name: string; shortName?: string; icon: typeof LucideIcon }[];
		onAppClick: (appId: string) => void;
		onClose: () => void;
	}>();

	let searchQuery = $state('');
	let view = $state<'pinned' | 'all'>('pinned');
	let powerOpen = $state(false);
	// Inline explanation for controls that exist on a real PC but do nothing here.
	let notice = $state('');

	/** Lower-case and strip accents, so «Ρυθμίσεις» matches «ρυθμισεις». */
	const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

	// Display-only filter: app ids, labels and onAppClick payloads stay unchanged.
	const searching = $derived(searchQuery.trim() !== '');
	const filteredApps = $derived(
		!searching
			? apps
			: apps.filter(
					(app: { id: string; name: string; shortName?: string; icon: typeof LucideIcon }) =>
						fold(app.name).includes(fold(searchQuery.trim()))
				)
	);
	const sortedApps = $derived(
		[...filteredApps].sort((a, b) => a.name.localeCompare(b.name, localize('el', 'en')))
	);

	const RECENT = [
		{
			name: localize('Συνταγή Κέικ.txt', 'Cake Recipe.txt'),
			icon: 'file-text',
			when: localize('Πριν από 2 ώρες', '2 hours ago')
		},
		{
			name: localize('Λίστα Ψώνια.txt', 'Shopping List.txt'),
			icon: 'file-text',
			when: localize('Χθες', 'Yesterday')
		},
		{
			name: localize('Διακοπές.jpg', 'Holidays.jpg'),
			icon: 'file-image',
			when: localize('Την περασμένη εβδομάδα', 'Last week')
		}
	];

	function power(action: string) {
		powerOpen = false;
		notice = localize(
			`«${action}»: στην εξάσκηση ο υπολογιστής δεν σβήνει, για να συνεχίσεις το μάθημα.`,
			`"${action}": in this practice session the computer will not shut down, so you can continue the lesson.`
		);
	}

	function launch(appId: string) {
		onAppClick(appId);
		onClose();
	}

	/** Start opens clean and ready to type, as on a real PC. */
	function onOpened(menu: HTMLElement) {
		searchQuery = '';
		view = 'pinned';
		powerOpen = false;
		notice = '';
		menu.querySelector('input')?.focus({ preventScroll: true });
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isOpen) onClose();
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if isOpen}
	<!-- stops click from reaching the backdrop -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		class="absolute bottom-14 left-1/2 z-50 flex h-[min(37rem,calc(100%-4.5rem))] w-[38rem] max-w-[calc(100%-1rem)] -translate-x-1/2 animate-in flex-col overflow-hidden rounded-xl border border-(--win-line) bg-(--win-flyout) [font-family:Segoe_UI,system-ui,sans-serif] text-(--win-text) shadow-2xl backdrop-blur-xl duration-200 slide-in-from-bottom-5 fade-in"
		onclick={(e) => e.stopPropagation()}
		role="dialog"
		aria-label={localize('Μενού Έναρξη', 'Start menu')}
		tabindex="-1"
		data-testid="start-menu"
		data-guide="start-menu"
		{@attach onOpened}
	>
		<!-- Search Bar -->
		<div class="px-5 pt-6 pb-4 sm:px-8">
			<div class="relative">
				<Search class="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-(--win-text-2)" />
				<input
					type="text"
					placeholder={localize('Αναζήτηση εφαρμογών', 'Search apps')}
					aria-label={localize('Αναζήτηση', 'Search')}
					data-coach={coachApp && !filteredApps.some((app: { id: string }) => app.id === coachApp)
						? localize('Σβήστε την αναζήτηση.', 'Clear the search.')
						: undefined}
					data-coach-action="type"
					bind:value={searchQuery}
					onkeydown={(e) => {
						if (e.key === 'Enter' && searching && filteredApps.length) launch(filteredApps[0].id);
					}}
					class="w-full rounded-full border border-(--win-line) border-b-(--win-accent) bg-(--win-field) py-2.5 pr-4 pl-11 text-base text-ellipsis text-(--win-text) placeholder-(--win-text-2) outline-none focus:ring-2 focus:ring-(--win-accent)"
				/>
			</div>
		</div>

		<div class="flex-1 overflow-y-auto px-5 pb-3 sm:px-8">
			{#if view === 'pinned'}
				<div class="mb-3 flex items-center justify-between">
					<h3 class="text-[0.9375rem] font-semibold">
						{searching ? localize('Αποτελέσματα', 'Results') : localize('Καρφιτσωμένα', 'Pinned')}
					</h3>
					<button
						type="button"
						class="flex min-h-11 items-center gap-1 rounded-md border border-(--win-line) bg-(--win-field) px-3 text-sm text-(--win-text) hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
						onclick={() => (view = 'all')}
					>
						{localize('Όλες οι εφαρμογές', 'All apps')}
						<ChevronRight class="h-4 w-4" />
					</button>
				</div>

				<div class="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-1">
					{#each filteredApps as app, i (app.id)}
						<button
							type="button"
							class={cn(
								'flex min-h-[5.5rem] flex-col items-center justify-start gap-1.5 rounded-md px-0.5 py-2 transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none active:bg-(--win-press)',
								// Enter opens the first result: show which one that is.
								searching && i === 0 && 'bg-(--win-hover) ring-1 ring-(--win-accent)'
							)}
							data-coach={coachApp === app.id
								? localize(
										`Πατήστε «${app.shortName ?? app.name}».`,
										`Press ${app.shortName ?? app.name}.`
									)
								: undefined}
							onclick={() => launch(app.id)}
							title={app.name}
							aria-label={app.name}
						>
							<AppIcon id={app.id} fallback={app.icon} class="h-10 w-10" />
							<span class="line-clamp-2 text-center text-[0.8125rem] leading-tight">
								{app.shortName ?? app.name}
							</span>
						</button>
					{:else}
						<p class="col-span-full py-4 text-center text-sm text-(--win-text-2)">
							{localize(
								`Δεν βρέθηκαν εφαρμογές για «${searchQuery}».`,
								`No apps found for "${searchQuery}".`
							)}
						</p>
					{/each}
				</div>

				{#if !searching}
					<div class="mt-4 mb-2 flex items-center justify-between">
						<h3 class="text-[0.9375rem] font-semibold">
							{localize('Προτεινόμενα', 'Recommended')}
						</h3>
						<span class="text-[0.8125rem] text-(--win-text-2)"
							>{localize('Πρόσφατα αρχεία', 'Recent files')}</span
						>
					</div>
					<div class="grid gap-1 sm:grid-cols-2">
						{#each RECENT as item (item.name)}
							<button
								type="button"
								class="flex items-center gap-3 rounded-md p-2 text-left hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
								onclick={() => launch('explorer')}
								title={localize('Ανοίγει την Εξερεύνηση αρχείων', 'Opens File Explorer')}
							>
								<AppIcon id={item.icon} class="h-9 w-9 shrink-0" />
								<span class="flex min-w-0 flex-col">
									<span class="truncate text-[0.9375rem]">{item.name}</span>
									<span class="text-[0.8125rem] text-(--win-text-2)">{item.when}</span>
								</span>
							</button>
						{/each}
					</div>
				{/if}
			{:else}
				<div class="mb-3 flex items-center justify-between">
					<h3 class="text-[0.9375rem] font-semibold">
						{localize('Όλες οι εφαρμογές', 'All apps')}
					</h3>
					<button
						type="button"
						class="flex min-h-11 items-center gap-1 rounded-md border border-(--win-line) bg-(--win-field) px-3 text-sm text-(--win-text) hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
						onclick={() => (view = 'pinned')}
					>
						<ChevronLeft class="h-4 w-4" />
						{localize('Πίσω', 'Back')}
					</button>
				</div>
				<ul class="space-y-0.5">
					{#each sortedApps as app (app.id)}
						<li>
							<button
								type="button"
								class="flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-[0.9375rem] hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
								data-coach={coachApp === app.id
									? localize(
											`Πατήστε «${app.shortName ?? app.name}».`,
											`Press ${app.shortName ?? app.name}.`
										)
									: undefined}
								onclick={() => launch(app.id)}
							>
								<AppIcon id={app.id} fallback={app.icon} class="h-7 w-7" />
								{app.name}
							</button>
						</li>
					{:else}
						<li class="py-4 text-center text-sm text-(--win-text-2)">
							{localize('Δεν βρέθηκαν εφαρμογές.', 'No apps found.')}
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		{#if notice}
			<p
				class="mx-5 mb-2 rounded-md bg-(--win-hover) px-3 py-2 text-[0.9375rem] sm:mx-8"
				role="status"
				aria-live="polite"
			>
				{notice}
			</p>
		{/if}

		<!-- Footer: user + power -->
		<div
			class="relative flex items-center justify-between border-t border-(--win-line) bg-(--win-hover) px-3 py-2 sm:px-6"
		>
			<button
				type="button"
				class="flex min-h-11 items-center gap-2 rounded-md px-2 py-1 hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
				onclick={() =>
					(notice = localize(
						'Λογαριασμός χρήστη: εδώ αλλάζεις χρήστη ή κλειδώνεις τον υπολογιστή. Δεν χρειάζεται στο μάθημα.',
						'User account: here you switch users or lock the computer. Not needed for the lesson.'
					))}
			>
				<span
					class="flex h-8 w-8 items-center justify-center rounded-full bg-(--win-accent) text-(--win-on-accent)"
				>
					<User class="h-4 w-4" />
				</span>
				<span class="text-[0.9375rem] font-medium">{localize('Μαθητής', 'Student')}</span>
			</button>

			<button
				type="button"
				class={cn(
					'flex h-11 w-11 items-center justify-center rounded-md hover:bg-(--win-press) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
					powerOpen && 'bg-(--win-press)'
				)}
				onclick={() => (powerOpen = !powerOpen)}
				aria-label={localize('Τροφοδοσία', 'Power')}
				aria-haspopup="menu"
				aria-expanded={powerOpen}
				title={localize('Τροφοδοσία', 'Power')}
			>
				<Power class="h-5 w-5" />
			</button>

			{#if powerOpen}
				<div
					class="absolute right-4 bottom-14 w-64 rounded-lg border border-(--win-line) bg-(--win-field) p-1 text-[0.9375rem] shadow-xl"
					role="menu"
					aria-label={localize('Επιλογές τροφοδοσίας', 'Power options')}
				>
					{#each [{ label: localize('Κλείδωμα', 'Lock'), icon: Lock }, { label: localize('Αναστολή λειτουργίας', 'Sleep'), icon: Moon }, { label: localize('Τερματισμός λειτουργίας', 'Shut down'), icon: Power }, { label: localize('Επανεκκίνηση', 'Restart'), icon: RotateCcw }] as item (item.label)}
						<button
							type="button"
							role="menuitem"
							class="flex min-h-11 w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
							onclick={() => power(item.label)}
						>
							<item.icon class="h-5 w-5 text-(--win-text-2)" />
							{item.label}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>
{/if}
